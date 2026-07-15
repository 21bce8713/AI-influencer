// Central State Store for Influencer Campaign Intelligence Platform

export class CampaignState {
  constructor() {
    this.storageKey = 'influencer_campaign_platform_data';
    this.reset();
    this.loadFromStorage();
  }

  reset() {
    this.campaigns = [];
    this.influencers = [];
    this.constraints = [];
    this.history = [];
    this.comments = [];
    this.payments = [];
  }

  loadFromStorage() {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        const parsed = JSON.parse(data);
        this.campaigns = parsed.campaigns || [];
        this.influencers = parsed.influencers || [];
        this.constraints = parsed.constraints || [];
        this.history = parsed.history || [];
        this.comments = parsed.comments || [];
        this.payments = parsed.payments || [];
      }
    } catch (e) {
      console.error('Failed to load state from localStorage', e);
    }
  }

  saveToStorage() {
    try {
      const data = {
        campaigns: this.campaigns,
        influencers: this.influencers,
        constraints: this.constraints,
        history: this.history,
        comments: this.comments,
        payments: this.payments
      };
      localStorage.setItem(this.storageKey, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save state to localStorage', e);
    }
  }

  clearAll() {
    this.reset();
    localStorage.removeItem(this.storageKey);
  }

  // Sample data seeder
  loadSampleData() {
    this.campaigns = [
      {
        Campaign_ID: 'C001',
        Campaign_Name: 'Rorr EV Launch',
        Brand: 'Oben Electric',
        Industry: 'Automobile',
        Objective: 'Product Launch',
        Start_Date: '2026-08-01',
        End_Date: '2026-08-30',
        Budget: 500000,
        Target_Audience: 'Age 18–35',
        Platform: 'Instagram',
        Status: 'Active'
      },
      {
        Campaign_ID: 'C002',
        Campaign_Name: 'FitLife Summer Pro',
        Brand: 'FitLife Nutrition',
        Industry: 'Health & Wellness',
        Objective: 'Brand Awareness',
        Start_Date: '2026-06-01',
        End_Date: '2026-07-15',
        Budget: 300000,
        Target_Audience: 'Age 20-40',
        Platform: 'Instagram',
        Status: 'Active'
      }
    ];

    this.influencers = [
      {
        Influencer_ID: 'INF001',
        Influencer_Name: 'Auto Rider',
        Instagram_Handle: '@autorider',
        YouTube_Channel: 'Auto Rider Official',
        Category: 'Automobile',
        Followers: 250000,
        Engagement_Rate: 6.2,
        Average_Views: 180000,
        Average_Likes: 12000,
        Average_Comments: 540,
        Cost_Per_Post: 50000,
        Audience_Age: '18–35',
        Audience_Gender: 'Male',
        Audience_Location: 'India',
        Languages: 'English, Hindi',
        Previous_Brands: 'BrandA, BrandB',
        Availability: 'Available'
      },
      {
        Influencer_ID: 'INF002',
        Influencer_Name: 'EV Tech Reviews',
        Instagram_Handle: '@evtechreviews',
        YouTube_Channel: 'EV Tech Reviews',
        Category: 'Automobile',
        Followers: 120000,
        Engagement_Rate: 8.5,
        Average_Views: 95000,
        Average_Likes: 8000,
        Average_Comments: 400,
        Cost_Per_Post: 35000,
        Audience_Age: '18–35',
        Audience_Gender: 'Male',
        Audience_Location: 'India',
        Languages: 'English',
        Previous_Brands: 'BrandB, BrandC',
        Availability: 'Available'
      },
      {
        Influencer_ID: 'INF003',
        Influencer_Name: 'Fit Gym Guru',
        Instagram_Handle: '@fitgymguru',
        YouTube_Channel: 'Fit Gym Guru',
        Category: 'Fitness',
        Followers: 400000,
        Engagement_Rate: 5.1,
        Average_Views: 220000,
        Average_Likes: 15000,
        Average_Comments: 680,
        Cost_Per_Post: 80000,
        Audience_Age: '18–35',
        Audience_Gender: 'All',
        Audience_Location: 'India',
        Languages: 'English, Hindi',
        Previous_Brands: 'BrandC, BrandD',
        Availability: 'Available'
      }
    ];

    this.constraints = [
      {
        Campaign_ID: 'C001',
        Minimum_Influencers: 5,
        Maximum_Influencers: 12,
        Budget_Limit: 500000,
        Preferred_Platform: 'Instagram',
        Preferred_Category: 'Automobile',
        Minimum_Engagement_Rate: 5,
        Maximum_Cost_Per_Post: 60000
      }
    ];

    this.history = [
      {
        Campaign_ID: 'C001',
        Influencer_ID: 'INF001',
        Reach: 250000,
        Impressions: 500000,
        Engagement: 18000,
        Clicks: 5200,
        Conversions: 420,
        Campaign_Cost: 50000,
        Revenue: 150000,
        ROI: 200
      },
      {
        Campaign_ID: 'C001',
        Influencer_ID: 'INF002',
        Reach: 110000,
        Impressions: 220000,
        Engagement: 9500,
        Clicks: 3100,
        Conversions: 240,
        Campaign_Cost: 35000,
        Revenue: 98000,
        ROI: 180
      }
    ];

    this.comments = [
      { Comment_ID: 'COM001', Campaign_ID: 'C001', Platform: 'Instagram', Comment: 'Loved the new bike design!' },
      { Comment_ID: 'COM002', Campaign_ID: 'C001', Platform: 'Instagram', Comment: 'Too expensive, but specs are nice.' },
      { Comment_ID: 'COM003', Campaign_ID: 'C001', Platform: 'YouTube', Comment: 'Great acceleration test video!' }
    ];

    this.payments = [
      { Invoice_ID: 'INV001', Campaign_ID: 'C001', Influencer_ID: 'INF001', Amount: 50000, Due_Date: '2026-08-10', Payment_Status: 'Pending' },
      { Invoice_ID: 'INV002', Campaign_ID: 'C001', Influencer_ID: 'INF002', Amount: 35000, Due_Date: '2026-08-12', Payment_Status: 'Paid' }
    ];

    this.saveToStorage();
  }

  // Analytics Helpers
  getSummaryStats() {
    const totalCampaigns = this.campaigns.length;
    const activeCampaigns = this.campaigns.filter(c => c.Status.toLowerCase() === 'active').length;
    
    // Budgets
    const totalBudget = this.campaigns.reduce((sum, c) => sum + (Number(c.Budget) || 0), 0);
    const budgetUtilization = this.payments.reduce((sum, p) => sum + (Number(p.Amount) || 0), 0);
    
    // Performance metrics
    let totalReach = 0;
    let totalImpressions = 0;
    let totalEngagement = 0;
    let totalClicks = 0;
    let totalConversions = 0;
    let totalCost = 0;
    let totalRevenue = 0;

    this.history.forEach(h => {
      totalReach += Number(h.Reach) || 0;
      totalImpressions += Number(h.Impressions) || 0;
      totalEngagement += Number(h.Engagement) || 0;
      totalClicks += Number(h.Clicks) || 0;
      totalConversions += Number(h.Conversions) || 0;
      totalCost += Number(h.Campaign_Cost) || 0;
      totalRevenue += Number(h.Revenue) || 0;
    });

    const engagementRate = totalImpressions ? ((totalEngagement / totalImpressions) * 100) : 0;
    const ctr = totalImpressions ? ((totalClicks / totalImpressions) * 100) : 0;
    const conversionRate = totalClicks ? ((totalConversions / totalClicks) * 100) : 0;
    const costPerEngagement = totalEngagement ? (totalCost / totalEngagement) : 0;
    const roi = totalCost ? (((totalRevenue - totalCost) / totalCost) * 100) : 0;

    return {
      totalCampaigns,
      activeCampaigns,
      totalBudget,
      budgetUtilization,
      totalReach,
      totalImpressions,
      engagementRate,
      ctr,
      conversionRate,
      costPerEngagement,
      roi,
      revenueGenerated: totalRevenue
    };
  }

  // Platform Performance Distribution
  getPlatformBreakdown() {
    const platforms = {};
    this.history.forEach(h => {
      const campaign = this.campaigns.find(c => c.Campaign_ID === h.Campaign_ID);
      const plat = campaign ? campaign.Platform : 'Unknown';
      if (!platforms[plat]) {
        platforms[plat] = { reach: 0, revenue: 0, cost: 0, count: 0 };
      }
      platforms[plat].reach += Number(h.Reach) || 0;
      platforms[plat].revenue += Number(h.Revenue) || 0;
      platforms[plat].cost += Number(h.Campaign_Cost) || 0;
      platforms[plat].count += 1;
    });
    return platforms;
  }

  // Influencer Leaderboard
  getInfluencerRankings() {
    const rankings = {};
    this.history.forEach(h => {
      const inf = this.influencers.find(i => i.Influencer_ID === h.Influencer_ID);
      const name = inf ? inf.Influencer_Name : h.Influencer_ID;
      if (!rankings[h.Influencer_ID]) {
        rankings[h.Influencer_ID] = {
          id: h.Influencer_ID,
          name: name,
          conversions: 0,
          revenue: 0,
          cost: 0,
          roi: 0
        };
      }
      rankings[h.Influencer_ID].conversions += Number(h.Conversions) || 0;
      rankings[h.Influencer_ID].revenue += Number(h.Revenue) || 0;
      rankings[h.Influencer_ID].cost += Number(h.Campaign_Cost) || 0;
    });

    return Object.values(rankings)
      .map(r => {
        r.roi = r.cost ? (((r.revenue - r.cost) / r.cost) * 100) : 0;
        return r;
      })
      .sort((a, b) => b.roi - a.roi);
  }
}
