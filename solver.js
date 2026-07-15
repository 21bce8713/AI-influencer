// Influencer Recommendation & Budget Optimization Engine

export function runRecommendationEngine(campaignId, state) {
  const campaign = state.campaigns.find(c => c.Campaign_ID === campaignId);
  if (!campaign) {
    return { success: false, error: 'Campaign not found' };
  }

  // Find constraints
  const constraint = state.constraints.find(con => con.Campaign_ID === campaignId) || {
    Campaign_ID: campaignId,
    Minimum_Influencers: 1,
    Maximum_Influencers: 5,
    Budget_Limit: campaign.Budget || 100000,
    Preferred_Platform: campaign.Platform || 'Instagram',
    Preferred_Category: campaign.Industry || 'Automobile',
    Minimum_Engagement_Rate: 2.0,
    Maximum_Cost_Per_Post: campaign.Budget || 50000
  };

  const minInf = Number(constraint.Minimum_Influencers) || 1;
  const maxInf = Number(constraint.Maximum_Influencers) || 5;
  const budgetLimit = Number(constraint.Budget_Limit) || Number(campaign.Budget) || 100000;
  const preferredPlatform = String(constraint.Preferred_Platform || campaign.Platform || '').trim().toLowerCase();
  const preferredCategory = String(constraint.Preferred_Category || campaign.Industry || '').trim().toLowerCase();
  const minEngRate = Number(constraint.Minimum_Engagement_Rate) || 0;
  const maxCost = Number(constraint.Maximum_Cost_Per_Post) || budgetLimit;

  // Track violations
  const violations = [];

  // Filter influencers based on hard filters
  let eligible = state.influencers.filter(inf => {
    // Availability
    if (String(inf.Availability).trim().toLowerCase() !== 'available') return false;

    // Platform validation
    if (preferredPlatform === 'instagram' && (!inf.Instagram_Handle || inf.Instagram_Handle === 'n/a')) return false;
    if (preferredPlatform === 'youtube' && (!inf.YouTube_Channel || inf.YouTube_Channel === 'n/a')) return false;

    // Category
    if (String(inf.Category).trim().toLowerCase() !== preferredCategory) return false;

    // Engagement
    if (Number(inf.Engagement_Rate) < minEngRate) return false;

    // Cost Per Post
    if (Number(inf.Cost_Per_Post) > maxCost) return false;

    return true;
  });

  // Calculate scoring metric for each eligible influencer
  // Priority order: 1) Historical ROI, 2) Historical Conversions/Cost, 3) Engagement Rate * Followers (Predictive)
  eligible = eligible.map(inf => {
    // Find history
    const historyEntries = state.history.filter(h => h.Influencer_ID === inf.Influencer_ID);
    let score = 0;
    let predictedROI = 100; // Base ROI prediction (100% means double cost)
    let predictedConversions = 0;
    let predictedReach = Number(inf.Followers) * 0.4; // Estimate reach at 40% followers
    let predictedImpressions = predictedReach * 1.5;
    let predictedEngagement = predictedImpressions * (Number(inf.Engagement_Rate) / 100);

    if (historyEntries.length > 0) {
      const avgROI = historyEntries.reduce((sum, h) => sum + (Number(h.ROI) || 0), 0) / historyEntries.length;
      const avgConversions = historyEntries.reduce((sum, h) => sum + (Number(h.Conversions) || 0), 0) / historyEntries.length;
      const avgReach = historyEntries.reduce((sum, h) => sum + (Number(h.Reach) || 0), 0) / historyEntries.length;
      const avgCost = historyEntries.reduce((sum, h) => sum + (Number(h.Campaign_Cost) || 0), 0) / historyEntries.length;
      
      predictedROI = avgROI;
      predictedReach = avgReach;
      predictedConversions = avgConversions;
      // Heuristic score
      score = avgROI * 10 + (avgConversions / (avgCost || 1)) * 1000;
    } else {
      // Predict values based on average rates
      predictedConversions = Math.round(predictedEngagement * 0.02); // 2% CTR to conversion estimate
      // Heuristic score based on efficiency: (engagement / cost)
      score = (predictedEngagement / (Number(inf.Cost_Per_Post) || 1)) * 10000;
      predictedROI = (predictedConversions * 350 - Number(inf.Cost_Per_Post)) / Number(inf.Cost_Per_Post) * 100; // Assume ₹350 revenue per conversion
      if (predictedROI < 0) predictedROI = 10 + (Number(inf.Engagement_Rate) * 15);
    }

    return {
      ...inf,
      score,
      predictedROI: Math.round(predictedROI),
      predictedReach: Math.round(predictedReach),
      predictedImpressions: Math.round(predictedImpressions),
      predictedEngagement: Math.round(predictedEngagement),
      predictedConversions: Math.round(predictedConversions)
    };
  });

  // Sort by score descending
  eligible.sort((a, b) => b.score - a.score);

  // Heuristic Knapsack selector
  let selected = [];
  let currentCost = 0;

  for (const inf of eligible) {
    if (selected.length >= maxInf) break;
    if (currentCost + Number(inf.Cost_Per_Post) <= budgetLimit) {
      selected.push(inf);
      currentCost += Number(inf.Cost_Per_Post);
    }
  }

  // Validate constraint satisfaction
  let feasible = true;

  if (selected.length < minInf) {
    feasible = false;
    violations.push({
      constraint: 'Minimum_Influencers',
      expected: minInf,
      actual: selected.length,
      explanation: `Could only allocate ${selected.length} eligible influencers out of the requested minimum of ${minInf} due to category/platform constraints or budget limit.`,
      remedy: 'Consider lowering the minimum influencer count, relaxing the engagement rate threshold, or expanding category options.'
    });
  }

  if (currentCost > budgetLimit) {
    feasible = false;
    violations.push({
      constraint: 'Budget_Limit',
      expected: budgetLimit,
      actual: currentCost,
      explanation: `Allocated campaign cost of ₹${currentCost} exceeds the budget limit of ₹${budgetLimit}.`,
      remedy: 'Increase campaign budget or replace high-cost influencers with micro-influencers.'
    });
  }

  // If no feasible solution exists, generate fallback recommendation with relaxed constraints
  if (!feasible && selected.length < minInf) {
    // Try to include influencers ignoring cost limit or engagement limit to satisfy count
    const backupList = state.influencers
      .filter(inf => String(inf.Availability).trim().toLowerCase() === 'available')
      .map(inf => {
        // Calculate basic scores
        return {
          ...inf,
          score: (Number(inf.Engagement_Rate) * Number(inf.Followers)) / (Number(inf.Cost_Per_Post) || 1),
          predictedROI: 80,
          predictedReach: Math.round(Number(inf.Followers) * 0.3),
          predictedImpressions: Math.round(Number(inf.Followers) * 0.5),
          predictedEngagement: Math.round(Number(inf.Followers) * 0.5 * (Number(inf.Engagement_Rate) / 100)),
          predictedConversions: Math.round(Number(inf.Followers) * 0.5 * (Number(inf.Engagement_Rate) / 100) * 0.01)
        };
      })
      .sort((a, b) => b.score - a.score);

    for (const inf of backupList) {
      if (selected.length >= minInf) break;
      if (!selected.some(s => s.Influencer_ID === inf.Influencer_ID)) {
        selected.push(inf);
        currentCost += Number(inf.Cost_Per_Post);
      }
    }
  }

  // Calculate predicted totals
  const totalReach = selected.reduce((sum, s) => sum + s.predictedReach, 0);
  const totalImpressions = selected.reduce((sum, s) => sum + s.predictedImpressions, 0);
  const totalEngagement = selected.reduce((sum, s) => sum + s.predictedEngagement, 0);
  const totalConversions = selected.reduce((sum, s) => sum + s.predictedConversions, 0);
  const totalCost = selected.reduce((sum, s) => sum + Number(s.Cost_Per_Post), 0);
  const averageROI = selected.length ? Math.round(selected.reduce((sum, s) => sum + s.predictedROI, 0) / selected.length) : 0;

  return {
    success: true,
    feasible,
    violations,
    influencers: selected,
    predictions: {
      reach: totalReach,
      impressions: totalImpressions,
      engagement: totalEngagement,
      conversions: totalConversions,
      cost: totalCost,
      roi: averageROI
    }
  };
}
