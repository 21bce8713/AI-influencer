// AI Engine: Sentiment Classifier, Fraud Detector, and Executive Report Generator

// Sentiment Lexicons
const POSITIVE_WORDS = new Set([
  'love', 'loved', 'great', 'awesome', 'amazing', 'perfect', 'good', 'nice', 
  'cool', 'excellent', 'fast', 'smooth', 'specs', 'impressed', 'best', 
  'buying', 'bought', 'affordable', 'value', 'happy', 'yes', 'superb'
]);

const NEGATIVE_WORDS = new Set([
  'expensive', 'bad', 'pricey', 'overpriced', 'worst', 'underperform', 'slow', 
  'hate', 'disappointed', 'waste', 'broken', 'cheap', 'poor', 'refund', 
  'avoid', 'no', 'ugly', 'scam', 'useless', 'dislike'
]);

/**
 * Perform lexicon-based Sentiment Analysis
 * @param {Array} comments 
 * @returns {Object} { positive, neutral, negative, netScore }
 */
export function analyzeSentiment(comments) {
  let positive = 0;
  let negative = 0;
  let neutral = 0;

  comments.forEach(c => {
    const text = String(c.Comment || '').toLowerCase();
    const tokens = text.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").split(/\s+/);
    
    let score = 0;
    tokens.forEach(token => {
      if (POSITIVE_WORDS.has(token)) score++;
      if (NEGATIVE_WORDS.has(token)) score--;
    });

    if (score > 0) positive++;
    else if (score < 0) negative++;
    else neutral++;
  });

  const total = comments.length || 1;
  const netScore = Math.round(((positive - negative) / total) * 100);

  return {
    positive,
    neutral,
    negative,
    netScore,
    total: comments.length
  };
}

/**
 * Scans influencer database for abnormal/suspicious patterns
 * @param {Array} influencers 
 * @returns {Array} List of suspect influencer objects with reasons
 */
export function detectSuspiciousInfluencers(influencers) {
  const suspicious = [];

  influencers.forEach(inf => {
    const followers = Number(inf.Followers) || 0;
    const engagement = Number(inf.Engagement_Rate) || 0;
    const cost = Number(inf.Cost_Per_Post) || 0;
    const avgViews = Number(inf.Average_Views) || 0;
    const avgLikes = Number(inf.Average_Likes) || 0;
    const avgComments = Number(inf.Average_Comments) || 0;
    
    const reasons = [];

    // Rule 1: High followers, extremely low engagement (Dead followers/purchased accounts)
    if (followers > 100000 && engagement < 1.0) {
      reasons.push(`High follower count (${followers.toLocaleString()}) but critically low engagement rate (${engagement}%). Indicates potential inactive or purchased followers.`);
    }

    // Rule 2: Unnaturally high engagement rate for medium-large accounts (Bot comment pods)
    if (followers > 50000 && engagement > 18.0) {
      reasons.push(`Suspiciously high engagement rate (${engagement}%) for account size. Standard benchmark for this tier is 2-4%. Possible comment pod or engagement manipulation.`);
    }

    // Rule 3: Mismatched Views to Followers ratio (View-botting)
    if (avgViews > followers * 4 && followers > 10000) {
      reasons.push(`Average views (${avgViews.toLocaleString()}) exceed follower count by more than 4x. Potential automated view-botting activity.`);
    }

    // Rule 4: Comments to Likes ratio is unnaturally high
    const commentToLikeRatio = avgComments / (avgLikes || 1);
    if (avgLikes > 1000 && commentToLikeRatio > 0.3) {
      reasons.push(`Comment-to-like ratio is ${Math.round(commentToLikeRatio * 100)}% (standard is 1-3%). Points to potential spam bots or automated comment tools.`);
    }

    if (reasons.length > 0) {
      suspicious.push({
        ...inf,
        reasons
      });
    }
  });

  return suspicious;
}

/**
 * Generate Structured AI Campaign Executive Report
 * @param {string} campaignId 
 * @param {Object} state 
 * @param {Object} recommendation 
 * @returns {string} HTML Content
 */
export function generateExecutiveReport(campaignId, state, recommendation) {
  const campaign = state.campaigns.find(c => c.Campaign_ID === campaignId);
  if (!campaign) return '<p>Campaign not found</p>';

  // Get comments and run sentiment
  const campaignComments = state.comments.filter(c => c.Campaign_ID === campaignId);
  const sentiment = analyzeSentiment(campaignComments);

  // Get suspicious influencers in this campaign recommendation
  const suspiciousList = detectSuspiciousInfluencers(recommendation.influencers);

  // Generate recommendations explanations
  const explanations = recommendation.influencers.map(inf => {
    const hist = state.history.filter(h => h.Influencer_ID === inf.Influencer_ID && h.Campaign_ID === campaignId);
    let reasonText = '';
    if (hist.length > 0) {
      reasonText = `Selected due to positive historical ROI of ${hist[0].ROI}% in similar campaign sectors.`;
    } else {
      reasonText = `Recommended based on strong category alignment (${inf.Category}) and efficient cost-to-engagement ratio (est. ROI: ${inf.predictedROI}%).`;
    }
    return `<li><strong>${inf.Influencer_Name}</strong> (${inf.Instagram_Handle !== 'n/a' ? inf.Instagram_Handle : inf.YouTube_Channel}): ${reasonText}</li>`;
  }).join('');

  const reportHTML = `
    <div style="font-family: system-ui, sans-serif; line-height: 1.6; padding: 1rem;">
      <h2 style="color: #4f46e5; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.5rem;">Campaign Performance & Allocation Report</h2>
      
      <table style="width: 100%; border-collapse: collapse; margin: 1.5rem 0;">
        <tr>
          <td style="padding: 0.5rem; font-weight: bold;">Campaign ID:</td>
          <td style="padding: 0.5rem;">${campaign.Campaign_ID}</td>
          <td style="padding: 0.5rem; font-weight: bold;">Budget Allocation:</td>
          <td style="padding: 0.5rem;">₹${Number(campaign.Budget).toLocaleString('en-IN')}</td>
        </tr>
        <tr>
          <td style="padding: 0.5rem; font-weight: bold;">Campaign Name:</td>
          <td style="padding: 0.5rem;">${campaign.Campaign_Name}</td>
          <td style="padding: 0.5rem; font-weight: bold;">Target Platform:</td>
          <td style="padding: 0.5rem;">${campaign.Platform}</td>
        </tr>
        <tr>
          <td style="padding: 0.5rem; font-weight: bold;">Industry:</td>
          <td style="padding: 0.5rem;">${campaign.Industry}</td>
          <td style="padding: 0.5rem; font-weight: bold;">Status:</td>
          <td style="padding: 0.5rem;"><span style="background: #ecfdf5; color: #10b981; padding: 0.25rem 0.5rem; border-radius: 9999px; font-size: 0.75rem;">${campaign.Status}</span></td>
        </tr>
      </table>

      <h3 style="color: #1f2937; margin-top: 1.5rem;">1. AI Selection Justification</h3>
      <p>The recommendation engine selected ${recommendation.influencers.length} influencers maximizing the allocated budget limits:</p>
      <ul style="padding-left: 1.5rem; margin-bottom: 1.5rem;">
        ${explanations}
      </ul>

      <h3 style="color: #1f2937;">2. Social Sentiment Audit</h3>
      <p>Customer comment sentiment score breakdown for this campaign (Total comments: ${sentiment.total}):</p>
      <div style="display: flex; gap: 1rem; margin: 1rem 0; text-align: center;">
        <div style="flex: 1; padding: 1rem; background: #ecfdf5; border-radius: 8px; color: #10b981;">
          <h4 style="margin: 0;">Positive</h4>
          <span style="font-size: 1.5rem; font-weight: bold;">${sentiment.positive}</span>
        </div>
        <div style="flex: 1; padding: 1rem; background: #fef3c7; border-radius: 8px; color: #f59e0b;">
          <h4 style="margin: 0;">Neutral</h4>
          <span style="font-size: 1.5rem; font-weight: bold;">${sentiment.neutral}</span>
        </div>
        <div style="flex: 1; padding: 1rem; background: #fef2f2; border-radius: 8px; color: #ef4444;">
          <h4 style="margin: 0;">Negative</h4>
          <span style="font-size: 1.5rem; font-weight: bold;">${sentiment.negative}</span>
        </div>
      </div>
      <p>Net Sentiment Score: <strong>${sentiment.netScore}%</strong>. (Overall reception is ${sentiment.netScore > 10 ? 'Positive' : sentiment.netScore < -10 ? 'Critically Negative' : 'Neutral'}).</p>

      <h3 style="color: #1f2937; margin-top: 1.5rem;">3. Integrity & Fraud Verification</h3>
      ${suspiciousList.length === 0 
        ? '<p style="color: #10b981;">✅ No suspicious engagement patterns or anomalies detected in the selected influencer pool.</p>' 
        : `<div style="border: 1px solid #ef4444; background: #fef2f2; border-radius: 8px; padding: 1rem; color: #b91c1c;">
             <p><strong>⚠️ Warning:</strong> Suspicious activity flagged in the selected pool:</p>
             <ul style="padding-left: 1.5rem; margin: 0;">
               ${suspiciousList.map(inf => `<li><strong>${inf.Influencer_Name}</strong>: ${inf.reasons.join(' ')}</li>`).join('')}
             </ul>
           </div>`
      }

      <h3 style="color: #1f2937; margin-top: 1.5rem;">4. Predictive Marketing Recommendations</h3>
      <ol style="padding-left: 1.5rem; margin-top: 0.5rem;">
        <li><strong>Optimize Budget Allocation:</strong> ${sentiment.netScore < 0 ? 'Increase engagement spacing and run a dedicated Q&A video to address negative sentiment themes.' : 'Double down on current platform content parameters to sustain high engagement trajectory.'}</li>
        <li><strong>Risk Mitigation:</strong> ${suspiciousList.length > 0 ? 'Remove flagged profiles immediately and reallocate their posts to micro-influencers with higher organic interaction densities.' : 'Selected influencers are safe for campaign deployment.'}</li>
      </ol>
    </div>
  `;

  return reportHTML;
}
