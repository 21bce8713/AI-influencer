// Schema Definitions & File Validation Engine

export const SCHEMAS = {
  campaigns: {
    name: 'Campaigns',
    columns: [
      'Campaign_ID', 'Campaign_Name', 'Brand', 'Industry', 'Objective',
      'Start_Date', 'End_Date', 'Budget', 'Target_Audience', 'Platform', 'Status'
    ],
    optional: [],
    numeric: ['Budget'],
    dates: ['Start_Date', 'End_Date']
  },
  influencers: {
    name: 'Influencers',
    columns: [
      'Influencer_ID', 'Influencer_Name', 'Instagram_Handle', 'YouTube_Channel',
      'Category', 'Followers', 'Engagement_Rate', 'Average_Views', 'Average_Likes',
      'Average_Comments', 'Cost_Per_Post', 'Audience_Age', 'Audience_Gender',
      'Audience_Location', 'Languages', 'Previous_Brands', 'Availability'
    ],
    optional: ['Engagement_Rate'],
    numeric: [
      'Followers', 'Engagement_Rate', 'Average_Views', 'Average_Likes',
      'Average_Comments', 'Cost_Per_Post'
    ],
    dates: []
  },
  constraints: {
    name: 'CampaignConstraints',
    columns: [
      'Campaign_ID', 'Minimum_Influencers', 'Maximum_Influencers', 'Budget_Limit',
      'Preferred_Platform', 'Preferred_Category', 'Minimum_Engagement_Rate', 'Maximum_Cost_Per_Post'
    ],
    optional: [],
    numeric: [
      'Minimum_Influencers', 'Maximum_Influencers', 'Budget_Limit',
      'Minimum_Engagement_Rate', 'Maximum_Cost_Per_Post'
    ],
    dates: []
  },
  history: {
    name: 'HistoricalPerformance',
    columns: [
      'Campaign_ID', 'Influencer_ID', 'Reach', 'Impressions', 'Engagement',
      'Clicks', 'Conversions', 'Campaign_Cost', 'Revenue', 'ROI'
    ],
    optional: ['ROI'],
    numeric: [
      'Reach', 'Impressions', 'Engagement', 'Clicks', 'Conversions',
      'Campaign_Cost', 'Revenue', 'ROI'
    ],
    dates: []
  },
  comments: {
    name: 'SocialMediaComments',
    columns: ['Comment_ID', 'Campaign_ID', 'Platform', 'Comment'],
    optional: [],
    numeric: [],
    dates: []
  },
  payments: {
    name: 'Payments',
    columns: ['Invoice_ID', 'Campaign_ID', 'Influencer_ID', 'Amount', 'Due_Date', 'Payment_Status'],
    optional: [],
    numeric: ['Amount'],
    dates: ['Due_Date']
  }
};

// Validate tabular rows against target schema
export function validateSheetData(schemaKey, rows, existingState = null) {
  const schema = SCHEMAS[schemaKey];
  if (!schema) {
    return { valid: false, errors: [`Unknown schema key: ${schemaKey}`] };
  }

  const errors = [];
  if (!rows || rows.length === 0) {
    return { valid: false, errors: ['File is empty or contains no records.'] };
  }

  // 1. Verify headers (excluding optional fields)
  const headers = Object.keys(rows[0]);
  const missingHeaders = schema.columns.filter(col => !headers.includes(col) && !(schema.optional && schema.optional.includes(col)));
  if (missingHeaders.length > 0) {
    return {
      valid: false,
      errors: [`Missing required columns: ${missingHeaders.join(', ')}. Expected headers: [${schema.columns.join(', ')}]`]
    };
  }

  // 2. Verify rows and cell values
  rows.forEach((row, index) => {
    const rowNum = index + 2; // 1-indexed, account for header row
    
    schema.columns.forEach(col => {
      const val = row[col];

      // Missing values check
      if (val === undefined || val === null || val === '') {
        if (schema.optional && schema.optional.includes(col)) {
          // Optional column is allowed to be empty or missing entirely
          return;
        }
        errors.push(`Row ${rowNum}: Column "${col}" is empty. This field is mandatory.`);
        return;
      }

      // Numeric format check
      if (schema.numeric.includes(col)) {
        const numVal = Number(val);
        if (isNaN(numVal)) {
          errors.push(`Row ${rowNum}: Column "${col}" must be a number (got "${val}").`);
        }
      }

      // Date format check
      if (schema.dates.includes(col)) {
        let isValidDate = false;
        if (val instanceof Date) {
          isValidDate = !isNaN(val.getTime());
        } else {
          const dateStr = String(val);
          const parsedTimestamp = Date.parse(dateStr);
          isValidDate = !isNaN(parsedTimestamp);
        }
        if (!isValidDate) {
          errors.push(`Row ${rowNum}: Column "${col}" must be a valid date (got "${val}"). Recommended format: YYYY-MM-DD.`);
        }
      }
    });

    // Referential integrity check
    if (existingState) {
      if (schemaKey === 'constraints' || schemaKey === 'history' || schemaKey === 'comments' || schemaKey === 'payments') {
        const campId = row['Campaign_ID'];
        const matchesCampaign = existingState.campaigns.some(c => c.Campaign_ID === campId) || 
                              rows.some((r, idx) => schemaKey === 'campaigns' && r.Campaign_ID === campId);
        if (campId && !matchesCampaign) {
          errors.push(`Row ${rowNum}: Campaign_ID "${campId}" does not exist in campaigns database. Violates referential integrity.`);
        }
      }

      if (schemaKey === 'history' || schemaKey === 'payments') {
        const infId = row['Influencer_ID'];
        const matchesInfluencer = existingState.influencers.some(i => i.Influencer_ID === infId);
        if (infId && !matchesInfluencer) {
          errors.push(`Row ${rowNum}: Influencer_ID "${infId}" does not exist in influencers database. Violates referential integrity.`);
        }
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors
  };
}
