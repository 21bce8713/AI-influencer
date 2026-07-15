// Main Application Controller for Influencer Campaign Intelligence Platform
import { CampaignState } from './state.js';
import { validateSheetData, SCHEMAS } from './schema.js';
import { runRecommendationEngine } from './solver.js';
import { analyzeSentiment, detectSuspiciousInfluencers, generateExecutiveReport } from './ai.js';

document.addEventListener('DOMContentLoaded', () => {
  const state = new CampaignState();
  let selectedCampaignId = null;
  let selectedCompareIds = [];
  let charts = {};

  // Initialize UI Shell Navigation
  const navButtons = document.querySelectorAll('.nav-item button');
  const panels = document.querySelectorAll('.tab-panel');

  function switchTab(targetTabId) {
    navButtons.forEach(btn => {
      const parent = btn.parentElement;
      if (btn.getAttribute('data-tab') === targetTabId) {
        parent.classList.add('active');
      } else {
        parent.classList.remove('active');
      }
    });

    panels.forEach(panel => {
      if (panel.id === targetTabId) {
        panel.classList.add('active');
      } else {
        panel.classList.remove('active');
      }
    });

    // Refresh views if necessary
    if (targetTabId === 'dashboard') {
      renderDashboard();
    } else if (targetTabId === 'campaigns') {
      renderCampaigns();
    } else if (targetTabId === 'influencers') {
      renderInfluencers();
    } else if (targetTabId === 'invoices') {
      renderInvoices();
    }

    // Refresh icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      switchTab(tabId);
    });
  });

  // Modal Dialog Handlers
  const modals = document.querySelectorAll('.modal-overlay');
  
  window.openModal = function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');

      // Populate dynamic dropdown options if opening target forms
      if (modalId === 'modal-create-invoice') {
        populateInvoiceDropdowns();
      }
    }
  };

  window.closeModal = function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
    }
  };

  document.querySelectorAll('.modal-close, .btn-close-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.target.closest('.modal-overlay');
      if (modal) {
        modal.classList.remove('active');
      }
    });
  });

  // "How to Use" Guide Trigger
  const guideBtn = document.getElementById('btn-how-to-use');
  if (guideBtn) {
    guideBtn.addEventListener('click', () => openModal('modal-guide'));
  }

  // Load Seed Sample Data
  const seedBtn = document.getElementById('btn-load-sample');
  if (seedBtn) {
    seedBtn.addEventListener('click', () => {
      state.loadSampleData();
      alert('Sample data has been loaded successfully! Refreshing dashboard.');
      renderDashboard();
      switchTab('dashboard');
    });
  }

  // Wipe LocalStorage / Reset Data
  const wipeBtn = document.getElementById('btn-reset-data');
  if (wipeBtn) {
    wipeBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all platform data? This action cannot be undone.')) {
        state.clearAll();
        alert('Data cleared successfully.');
        renderDashboard();
        switchTab('dashboard');
      }
    });
  }

  // Format Helper functions
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const formatNumber = (val) => {
    return new Intl.NumberFormat('en-IN').format(val);
  };

  // Populate dynamic dropdown lists
  function updateCommentCampaignDropdown() {
    const dropdown = document.getElementById('comment-camp-id');
    if (!dropdown) return;
    dropdown.innerHTML = state.campaigns.map(c => `
      <option value="${c.Campaign_ID}">${c.Campaign_ID} - ${c.Campaign_Name}</option>
    `).join('') || '<option value="">No campaigns available</option>';
  }

  function populateInvoiceDropdowns() {
    const campSelect = document.getElementById('invoice-camp-id');
    const infSelect = document.getElementById('invoice-inf-id');
    
    if (campSelect) {
      campSelect.innerHTML = state.campaigns.map(c => `
        <option value="${c.Campaign_ID}">${c.Campaign_ID} - ${c.Campaign_Name}</option>
      `).join('') || '<option value="">No campaigns</option>';
    }

    if (infSelect) {
      infSelect.innerHTML = state.influencers.map(i => `
        <option value="${i.Influencer_ID}">${i.Influencer_ID} - ${i.Influencer_Name}</option>
      `).join('') || '<option value="">No influencers</option>';
    }
  }

  // Excel Template Generator & Exporter
  const downloadTemplateBtn = document.getElementById('btn-download-templates');
  if (downloadTemplateBtn) {
    downloadTemplateBtn.addEventListener('click', () => {
      try {
        const wb = XLSX.utils.book_new();

        // 1. Campaigns Sheet
        const campData = [
          SCHEMAS.campaigns.columns,
          ['C001', 'Rorr EV Launch', 'Oben Electric', 'Automobile', 'Product Launch', '2026-08-01', '2026-08-30', 500000, 'Age 18–35', 'Instagram', 'Active']
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(campData), 'Campaigns');

        // 2. Influencers Sheet
        const infData = [
          SCHEMAS.influencers.columns,
          ['INF001', 'Auto Rider', '@autorider', 'Auto Rider Official', 'Automobile', 250000, 6.2, 180000, 12000, 540, 50000, '18–35', 'Male', 'India', 'English, Hindi', 'BrandA, BrandB', 'Available']
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(infData), 'Influencers');

        // 3. CampaignConstraints Sheet
        const conData = [
          SCHEMAS.constraints.columns,
          ['C001', 5, 12, 500000, 'Instagram', 'Automobile', 5, 60000]
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(conData), 'CampaignConstraints');

        // 4. HistoricalPerformance Sheet
        const histData = [
          SCHEMAS.history.columns,
          ['C001', 'INF001', 250000, 500000, 18000, 5200, 420, 50000, 150000, 200]
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(histData), 'HistoricalPerformance');

        // 5. SocialMediaComments Sheet
        const commData = [
          SCHEMAS.comments.columns,
          ['COM001', 'C001', 'Instagram', 'Loved the new bike design!']
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(commData), 'SocialMediaComments');

        // 6. Payments Sheet
        const payData = [
          SCHEMAS.payments.columns,
          ['INV001', 'C001', 'INF001', 50000, '2026-08-10', 'Pending']
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(payData), 'Payments');

        XLSX.writeFile(wb, 'Campaign_Intelligence_Template.xlsx');
      } catch (err) {
        alert('Error generating template file: ' + err.message);
      }
    });
  }

  // File Upload Handling
  const dropZones = {
    campaigns: document.getElementById('dropzone-campaigns'),
    influencers: document.getElementById('dropzone-influencers'),
    constraints: document.getElementById('dropzone-constraints'),
    history: document.getElementById('dropzone-history'),
    comments: document.getElementById('dropzone-comments'),
    payments: document.getElementById('dropzone-payments')
  };

  const fileInputs = {
    campaigns: document.getElementById('file-campaigns'),
    influencers: document.getElementById('file-influencers'),
    constraints: document.getElementById('file-constraints'),
    history: document.getElementById('file-history'),
    comments: document.getElementById('file-comments'),
    payments: document.getElementById('file-payments')
  };

  // Add listeners to drop zones
  Object.keys(dropZones).forEach(key => {
    const zone = dropZones[key];
    const input = fileInputs[key];
    const logContainer = document.getElementById(`log-${key}`);

    if (!zone || !input) return;

    zone.addEventListener('click', () => input.click());

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('dragover');
    });

    zone.addEventListener('dragleave', () => {
      zone.classList.remove('dragover');
    });

    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('dragover');
      if (e.dataTransfer.files.length > 0) {
        handleFileSelect(key, e.dataTransfer.files[0], logContainer);
      }
    });

    input.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        handleFileSelect(key, e.target.files[0], logContainer);
      }
    });
  });

  function handleFileSelect(key, file, logEl) {
    if (!logEl) return;
    logEl.innerHTML = '<div class="validation-item">Parsing file...</div>';
    logEl.className = 'validation-log-container';

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Target the first sheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to JSON row-objects
        const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        // Run validator
        const validation = validateSheetData(key, jsonRows, state);

        if (validation.valid) {
          // Update State
          if (key === 'campaigns') state.campaigns = jsonRows;
          if (key === 'influencers') state.influencers = jsonRows;
          if (key === 'constraints') state.constraints = jsonRows;
          if (key === 'history') state.history = jsonRows;
          if (key === 'comments') state.comments = jsonRows;
          if (key === 'payments') state.payments = jsonRows;
          
          state.saveToStorage();

          logEl.className = 'validation-log-container validation-success';
          logEl.innerHTML = `<div class="validation-item"><strong>Success:</strong> parsed ${jsonRows.length} rows. Data matches required schema and has been loaded.</div>`;
        } else {
          logEl.className = 'validation-log-container validation-error';
          logEl.innerHTML = validation.errors.map(err => `<div class="validation-item">❌ ${err}</div>`).join('');
        }
      } catch (err) {
        logEl.className = 'validation-log-container validation-error';
        logEl.innerHTML = `<div class="validation-item">❌ Parse Error: Failed to parse spreadsheet structure. Ensure valid Excel/CSV. details: ${err.message}</div>`;
      }
    };
    reader.readAsArrayBuffer(file);
  }

  // --- RENDERING VIEWS ---

  // 1. Dashboard Tab
  function renderDashboard() {
    const stats = state.getSummaryStats();
    
    // KPI Updates
    document.getElementById('dash-total-campaigns').textContent = stats.totalCampaigns;
    document.getElementById('dash-active-campaigns').textContent = stats.activeCampaigns;
    document.getElementById('dash-total-budget').textContent = formatCurrency(stats.totalBudget);
    document.getElementById('dash-budget-util').textContent = formatCurrency(stats.budgetUtilization);
    document.getElementById('dash-total-reach').textContent = formatNumber(stats.totalReach);
    document.getElementById('dash-total-impressions').textContent = formatNumber(stats.totalImpressions);
    document.getElementById('dash-engagement-rate').textContent = stats.engagementRate.toFixed(1) + '%';
    document.getElementById('dash-ctr').textContent = stats.ctr.toFixed(1) + '%';
    document.getElementById('dash-conv-rate').textContent = stats.conversionRate.toFixed(1) + '%';
    document.getElementById('dash-roi').textContent = stats.roi.toFixed(0) + '%';
    document.getElementById('dash-revenue').textContent = formatCurrency(stats.revenueGenerated);

    // AI summary generation
    const summaryTextEl = document.getElementById('ai-dash-summary');
    if (summaryTextEl) {
      if (state.campaigns.length === 0) {
        summaryTextEl.innerHTML = `<p>No data loaded yet. Please use the <strong>Data Operations</strong> tab to load templates, or click <strong>Load Sample Data</strong> in the footer to begin.</p>`;
      } else {
        const platformData = state.getPlatformBreakdown();
        const bestPlatform = Object.keys(platformData).sort((a,b) => platformData[b].revenue - platformData[a].revenue)[0] || 'N/A';
        const bestInfluencer = state.getInfluencerRankings()[0];
        
        // Sentiment summary
        const globalSentiment = analyzeSentiment(state.comments);
        const flaggedCount = detectSuspiciousInfluencers(state.influencers).length;

        summaryTextEl.innerHTML = `
          <p style="margin-bottom: 0.5rem;">🤖 <strong>AI Campaign Intelligence & Integrity Insights:</strong></p>
          <ul style="padding-left: 1.2rem; font-size: 0.9rem; line-height: 1.5; color: var(--text-secondary);">
            <li>Active campaign spend is currently tracking at <strong>${((stats.budgetUtilization / (stats.totalBudget || 1)) * 100).toFixed(1)}%</strong> utilization.</li>
            <li>Platform analytics indicate that <strong>${bestPlatform}</strong> generated the highest proportion of absolute conversions and revenue.</li>
            ${bestInfluencer ? `<li>Top-performing influencer by ROI contribution is <strong>${bestInfluencer.name}</strong>, delivering a calculated ROI of <strong>${bestInfluencer.roi.toFixed(0)}%</strong>.</li>` : ''}
            <li>Overall Net Audience Sentiment settled at <strong>${globalSentiment.netScore}% Positive</strong> based on ${globalSentiment.total} feedback records.</li>
            ${flaggedCount > 0 ? `<li style="color: var(--danger); font-weight: 500;">⚠️ Anomaly Alert: <strong>${flaggedCount}</strong> influencer profiles exhibit suspicious bot-like or fake engagement metrics. Review flags in directory.</li>` : '<li>✅ Fraud Guard: No anomalous engagement patterns detected in active listings.</li>'}
          </ul>
        `;
      }
    }

    // Refresh dynamic select fields on dashboard
    updateCommentCampaignDropdown();

    // Render Charts
    renderDashboardCharts(stats);
  }

  function renderDashboardCharts(stats) {
    // Platform breakdown chart
    const platBreakdown = state.getPlatformBreakdown();
    const platLabels = Object.keys(platBreakdown);
    const platReach = Object.values(platBreakdown).map(p => p.reach);

    const platformChartContainer = document.getElementById('chart-platform-share');
    if (platformChartContainer) {
      platformChartContainer.innerHTML = '';
      if (platLabels.length > 0) {
        if (charts.platform) charts.platform.destroy();
        charts.platform = new ApexCharts(platformChartContainer, {
          chart: { type: 'donut', height: 260 },
          labels: platLabels,
          series: platReach,
          responsive: [{ breakpoint: 480, options: { chart: { width: 200 } } }],
          colors: ['#5850ec', '#10b981', '#f59e0b', '#ef4444']
        });
        charts.platform.render();
      } else {
        platformChartContainer.innerHTML = '<div style="text-align:center; padding: 2rem; color: var(--text-muted);">No platform statistics available.</div>';
      }
    }

    // ROI comparisons chart
    const rankings = state.getInfluencerRankings();
    const roiChartContainer = document.getElementById('chart-roi-comparison');
    if (roiChartContainer) {
      roiChartContainer.innerHTML = '';
      if (rankings.length > 0) {
        if (charts.roi) charts.roi.destroy();
        charts.roi = new ApexCharts(roiChartContainer, {
          chart: { type: 'bar', height: 260 },
          plotOptions: { bar: { borderRadius: 4, horizontal: true } },
          dataLabels: { enabled: false },
          series: [{
            name: 'ROI %',
            data: rankings.map(r => r.roi)
          }],
          xaxis: {
            categories: rankings.map(r => r.name)
          },
          colors: ['#5850ec']
        });
        charts.roi.render();
      } else {
        roiChartContainer.innerHTML = '<div style="text-align:center; padding: 2rem; color: var(--text-muted);">No ROI performance statistics available.</div>';
      }
    }

    // Sentiment Chart Integration
    const sentiment = analyzeSentiment(state.comments);
    const sentimentChartContainer = document.getElementById('chart-sentiment-distribution');
    if (sentimentChartContainer) {
      sentimentChartContainer.innerHTML = '';
      if (sentiment.total > 0) {
        if (charts.sentiment) charts.sentiment.destroy();
        charts.sentiment = new ApexCharts(sentimentChartContainer, {
          chart: { type: 'pie', height: 260 },
          labels: ['Positive', 'Neutral', 'Negative'],
          series: [sentiment.positive, sentiment.neutral, sentiment.negative],
          colors: ['#10b981', '#f59e0b', '#ef4444']
        });
        charts.sentiment.render();
      } else {
        sentimentChartContainer.innerHTML = '<div style="text-align:center; padding: 2rem; color: var(--text-muted);">No sentiment data available.</div>';
      }
    }
  }

  // 2. Campaigns Tab
  function renderCampaigns() {
    const listBody = document.getElementById('campaigns-list-body');
    if (!listBody) return;

    listBody.innerHTML = '';

    if (state.campaigns.length === 0) {
      listBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No campaigns loaded. Create one or load sample data.</td></tr>';
      return;
    }

    state.campaigns.forEach(c => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${c.Campaign_ID}</strong></td>
        <td>${c.Campaign_Name}</td>
        <td>${c.Brand}</td>
        <td>${c.Platform}</td>
        <td>${formatCurrency(c.Budget)}</td>
        <td><span class="badge ${c.Status.toLowerCase() === 'active' ? 'badge-success' : 'badge-primary'}">${c.Status}</span></td>
        <td style="display: flex; gap: 0.5rem;">
          <button class="btn btn-secondary btn-sm btn-view-constraints" data-id="${c.Campaign_ID}">
            <i data-lucide="settings"></i> Target Constraints
          </button>
          <button class="btn btn-primary btn-sm btn-run-recommendation" data-id="${c.Campaign_ID}">
            <i data-lucide="sparkles"></i> Recommendations
          </button>
        </td>
      `;
      listBody.appendChild(tr);
    });

    // Bind action listeners
    document.querySelectorAll('.btn-view-constraints').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-id');
        showCampaignConstraintsModal(id);
      });
    });

    document.querySelectorAll('.btn-run-recommendation').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-id');
        selectedCampaignId = id;
        triggerRecommendations(id);
      });
    });

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // Show constraints detail modal (Editable version)
  function showCampaignConstraintsModal(campaignId) {
    const campaign = state.campaigns.find(c => c.Campaign_ID === campaignId);
    let con = state.constraints.find(c => c.Campaign_ID === campaignId);

    if (!con) {
      con = {
        Campaign_ID: campaignId,
        Minimum_Influencers: 1,
        Maximum_Influencers: 5,
        Budget_Limit: campaign ? campaign.Budget : 100000,
        Preferred_Platform: campaign ? campaign.Platform : 'Instagram',
        Preferred_Category: campaign ? campaign.Industry : 'Automobile',
        Minimum_Engagement_Rate: 2,
        Maximum_Cost_Per_Post: campaign ? campaign.Budget : 50000
      };
    }

    document.getElementById('edit-con-camp-id').value = campaignId;

    const titleEl = document.getElementById('modal-constraints-title');
    const bodyEl = document.getElementById('modal-constraints-body');
    
    titleEl.textContent = `Configure Constraints: ${campaignId}`;
    bodyEl.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <div class="form-group">
          <label class="form-label" for="con-min-inf">Min Influencers</label>
          <input type="number" id="con-min-inf" class="form-input" value="${con.Minimum_Influencers}" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="con-max-inf">Max Influencers</label>
          <input type="number" id="con-max-inf" class="form-input" value="${con.Maximum_Influencers}" required>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <div class="form-group">
          <label class="form-label" for="con-budget-limit">Budget Limit (₹)</label>
          <input type="number" id="con-budget-limit" class="form-input" value="${con.Budget_Limit}" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="con-platform">Preferred Platform</label>
          <select id="con-platform" class="form-input">
            <option value="Instagram" ${con.Preferred_Platform === 'Instagram' ? 'selected' : ''}>Instagram</option>
            <option value="YouTube" ${con.Preferred_Platform === 'YouTube' ? 'selected' : ''}>YouTube</option>
          </select>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <div class="form-group">
          <label class="form-label" for="con-category">Preferred Category</label>
          <select id="con-category" class="form-input">
            <option value="Automobile" ${con.Preferred_Category === 'Automobile' ? 'selected' : ''}>Automobile</option>
            <option value="Fitness" ${con.Preferred_Category === 'Fitness' ? 'selected' : ''}>Fitness</option>
            <option value="Tech" ${con.Preferred_Category === 'Tech' ? 'selected' : ''}>Tech</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="con-min-eng">Min Engagement (%)</label>
          <input type="number" step="0.1" id="con-min-eng" class="form-input" value="${con.Minimum_Engagement_Rate}" required>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="con-max-cost">Max Cost per Post (₹)</label>
        <input type="number" id="con-max-cost" class="form-input" value="${con.Maximum_Cost_Per_Post}" required>
      </div>
    `;

    openModal('modal-constraints');
  }

  // Bind edit constraints submission
  const editConstraintsForm = document.getElementById('form-edit-constraints');
  if (editConstraintsForm) {
    editConstraintsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const campId = document.getElementById('edit-con-camp-id').value;
      const minInf = Number(document.getElementById('con-min-inf').value);
      const maxInf = Number(document.getElementById('con-max-inf').value);
      const budgetLimit = Number(document.getElementById('con-budget-limit').value);
      const platform = document.getElementById('con-platform').value;
      const category = document.getElementById('con-category').value;
      const minEng = Number(document.getElementById('con-min-eng').value);
      const maxCost = Number(document.getElementById('con-max-cost').value);

      const existingIdx = state.constraints.findIndex(con => con.Campaign_ID === campId);
      const constraintObj = {
        Campaign_ID: campId,
        Minimum_Influencers: minInf,
        Maximum_Influencers: maxInf,
        Budget_Limit: budgetLimit,
        Preferred_Platform: platform,
        Preferred_Category: category,
        Minimum_Engagement_Rate: minEng,
        Maximum_Cost_Per_Post: maxCost
      };

      if (existingIdx !== -1) {
        state.constraints[existingIdx] = constraintObj;
      } else {
        state.constraints.push(constraintObj);
      }

      state.saveToStorage();
      closeModal('modal-constraints');
      alert(`Constraints saved successfully for campaign ${campId}!`);
      renderCampaigns();
    });
  }

  // Trigger Recommendations Engine
  function triggerRecommendations(campaignId) {
    const res = runRecommendationEngine(campaignId, state);
    const campaign = state.campaigns.find(c => c.Campaign_ID === campaignId);

    const recPanel = document.getElementById('recommendations-section');
    const recResultsEl = document.getElementById('recommendations-results');
    
    if (!recPanel || !recResultsEl) return;

    recPanel.style.display = 'block';
    
    if (!res.success) {
      recResultsEl.innerHTML = `<div class="card" style="border-color: var(--danger);"><p style="color: var(--danger);">${res.error}</p></div>`;
      return;
    }

    // Compose Predictions Card
    const predictionsHTML = `
      <div class="card" style="margin-bottom: 1.5rem; background: linear-gradient(to right, var(--primary-light), #fff); border-left: 5px solid var(--primary);">
        <h3 style="margin-bottom: 0.5rem; color: var(--primary);">🤖 AI Predicted Outcomes</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 1rem;">
          <div><span style="font-size:0.75rem; color:var(--text-secondary)">Reach</span><h4 style="font-size:1.25rem">${formatNumber(res.predictions.reach)}</h4></div>
          <div><span style="font-size:0.75rem; color:var(--text-secondary)">Impressions</span><h4 style="font-size:1.25rem">${formatNumber(res.predictions.impressions)}</h4></div>
          <div><span style="font-size:0.75rem; color:var(--text-secondary)">Engagement</span><h4 style="font-size:1.25rem">${formatNumber(res.predictions.engagement)}</h4></div>
          <div><span style="font-size:0.75rem; color:var(--text-secondary)">Conversions</span><h4 style="font-size:1.25rem">${formatNumber(res.predictions.conversions)}</h4></div>
          <div><span style="font-size:0.75rem; color:var(--text-secondary)">ROI</span><h4 style="font-size:1.25rem; color:var(--success)">${res.predictions.roi}%</h4></div>
          <div><span style="font-size:0.75rem; color:var(--text-secondary)">Total Cost</span><h4 style="font-size:1.25rem">${formatCurrency(res.predictions.cost)}</h4></div>
        </div>
      </div>
    `;

    // Compose Violations Warning if not feasible
    let violationsHTML = '';
    if (!res.feasible) {
      violationsHTML = `
        <div class="card" style="border-color: var(--danger); background-color: var(--danger-light); margin-bottom: 1.5rem;">
          <h4 style="color: var(--danger); margin-bottom: 0.5rem;"><i data-lucide="alert-triangle"></i> Constraint Violations Detected</h4>
          <p style="font-size: 0.85rem; color: #7f1d1d; margin-bottom: 0.75rem;">The following parameters could not be fully satisfied. Showing best-effort combination:</p>
          <ul style="padding-left: 1.2rem; font-size: 0.8rem; line-height: 1.4; color: #7f1d1d;">
            ${res.violations.map(v => `
              <li style="margin-bottom: 0.5rem;">
                <strong>${v.constraint}</strong>: expected ${v.expected}, actual ${v.actual}. 
                <br><em>Explanation:</em> ${v.explanation}
                <br><em>Corrective Action:</em> <span style="text-decoration: underline;">${v.remedy}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      `;
    }

    // List proposed influencers
    let listHTML = `
      <div class="table-container" style="margin-bottom: 1rem;">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Followers</th>
              <th>Engagement</th>
              <th>Cost per Post</th>
              <th>Est. Conversions</th>
              <th>Est. ROI</th>
            </tr>
          </thead>
          <tbody>
            ${res.influencers.map(inf => {
              const isSuspect = detectSuspiciousInfluencers([inf]).length > 0;
              return `
                <tr style="${isSuspect ? 'background-color: var(--danger-light);' : ''}">
                  <td><strong>${inf.Influencer_ID}</strong></td>
                  <td>
                    ${inf.Influencer_Name} 
                    ${isSuspect ? '<span class="badge badge-danger" style="margin-left: 0.25rem;">⚠️ Flagged</span>' : ''}
                  </td>
                  <td>${formatNumber(inf.Followers)}</td>
                  <td>${inf.Engagement_Rate}%</td>
                  <td>${formatCurrency(inf.Cost_Per_Post)}</td>
                  <td>${formatNumber(inf.predictedConversions)}</td>
                  <td style="color: var(--success); font-weight:600;">${inf.predictedROI}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    // Button to generate PDF report
    const reportButtonHTML = `
      <div style="display: flex; justify-content: flex-end; margin-bottom: 2rem;">
        <button class="btn btn-success" id="btn-generate-ai-report">
          <i data-lucide="file-text"></i> Generate AI Executive Report
        </button>
      </div>
    `;

    recResultsEl.innerHTML = `
      <h3 style="margin-bottom: 1rem;">Optimal Mix for Campaign: ${campaign ? campaign.Campaign_Name : campaignId}</h3>
      ${predictionsHTML}
      ${violationsHTML}
      ${listHTML}
      ${reportButtonHTML}
    `;

    // Bind Executive Report Button
    const genReportBtn = document.getElementById('btn-generate-ai-report');
    if (genReportBtn) {
      genReportBtn.addEventListener('click', () => {
        const reportHTML = generateExecutiveReport(campaignId, state, res);
        const reportBody = document.getElementById('modal-report-body');
        if (reportBody) {
          reportBody.innerHTML = reportHTML;
          openModal('modal-report');
        }
      });
    }

    // Scroll to view
    recPanel.scrollIntoView({ behavior: 'smooth' });

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // Bind campaign create submission
  const createCampaignForm = document.getElementById('form-create-campaign');
  if (createCampaignForm) {
    createCampaignForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = 'C' + String(state.campaigns.length + 1).padStart(3, '0');
      const name = document.getElementById('camp-name').value;
      const brand = document.getElementById('camp-brand').value;
      const industry = document.getElementById('camp-industry').value;
      const objective = document.getElementById('camp-objective').value;
      const start = document.getElementById('camp-start').value;
      const end = document.getElementById('camp-end').value;
      const budget = Number(document.getElementById('camp-budget').value) || 0;
      const audience = document.getElementById('camp-audience').value;
      const platform = document.getElementById('camp-platform').value;

      const newCampaign = {
        Campaign_ID: id,
        Campaign_Name: name,
        Brand: brand,
        Industry: industry,
        Objective: objective,
        Start_Date: start,
        End_Date: end,
        Budget: budget,
        Target_Audience: audience,
        Platform: platform,
        Status: 'Active'
      };

      state.campaigns.push(newCampaign);
      state.saveToStorage();

      createCampaignForm.reset();
      closeModal('modal-create-campaign');
      alert(`Campaign ${id} created successfully!`);
      renderCampaigns();
    });
  }

  // Bind direct comment submission
  const directCommentForm = document.getElementById('form-direct-comment');
  if (directCommentForm) {
    directCommentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const campId = document.getElementById('comment-camp-id').value;
      const platform = document.getElementById('comment-platform').value;
      const commentText = document.getElementById('comment-text').value;
      const commentId = 'COM' + String(state.comments.length + 1).padStart(3, '0');

      const commentObj = {
        Comment_ID: commentId,
        Campaign_ID: campId,
        Platform: platform,
        Comment: commentText
      };

      state.comments.push(commentObj);
      state.saveToStorage();

      directCommentForm.reset();
      alert('Feedback feedback submitted successfully!');
      renderDashboard();
    });
  }

  // Bind influencer registration form
  const createInfluencerForm = document.getElementById('form-create-influencer');
  if (createInfluencerForm) {
    createInfluencerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('inf-name').value;
      const category = document.getElementById('inf-category').value;
      const instagram = document.getElementById('inf-instagram').value;
      const youtube = document.getElementById('inf-youtube').value;
      const followers = Number(document.getElementById('inf-followers').value);
      const engagement = Number(document.getElementById('inf-engagement').value);
      const cost = Number(document.getElementById('inf-cost').value);
      const views = Number(document.getElementById('inf-views').value);
      const likes = Number(document.getElementById('inf-likes').value);
      const comments = Number(document.getElementById('inf-comments').value);
      const age = document.getElementById('inf-age').value;
      const gender = document.getElementById('inf-gender').value;
      const location = document.getElementById('inf-location').value;
      const languages = document.getElementById('inf-languages').value;
      const brands = document.getElementById('inf-brands').value;
      const availability = document.getElementById('inf-availability').value;

      const id = 'INF' + String(state.influencers.length + 1).padStart(3, '0');

      const newInfluencer = {
        Influencer_ID: id,
        Influencer_Name: name,
        Instagram_Handle: instagram,
        YouTube_Channel: youtube,
        Category: category,
        Followers: followers,
        Engagement_Rate: engagement,
        Average_Views: views,
        Average_Likes: likes,
        Average_Comments: comments,
        Cost_Per_Post: cost,
        Audience_Age: age,
        Audience_Gender: gender,
        Audience_Location: location,
        Languages: languages,
        Previous_Brands: brands,
        Availability: availability
      };

      state.influencers.push(newInfluencer);
      state.saveToStorage();

      createInfluencerForm.reset();
      closeModal('modal-create-influencer');
      alert(`Influencer profile ${id} added successfully!`);
      renderInfluencers();
    });
  }

  // Bind invoice creation form
  const createInvoiceForm = document.getElementById('form-create-invoice');
  if (createInvoiceForm) {
    createInvoiceForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const campId = document.getElementById('invoice-camp-id').value;
      const infId = document.getElementById('invoice-inf-id').value;
      const amount = Number(document.getElementById('invoice-amount').value);
      const due = document.getElementById('invoice-due').value;
      const statusValue = document.getElementById('invoice-status').value;

      const id = 'INV' + String(state.payments.length + 1).padStart(3, '0');

      const newInvoice = {
        Invoice_ID: id,
        Campaign_ID: campId,
        Influencer_ID: infId,
        Amount: amount,
        Due_Date: due,
        Payment_Status: statusValue
      };

      state.payments.push(newInvoice);
      state.saveToStorage();

      createInvoiceForm.reset();
      closeModal('modal-create-invoice');
      alert(`Payment invoice ${id} added successfully!`);
      renderInvoices();
    });
  }

  // 3. Influencers Tab
  function renderInfluencers() {
    const listBody = document.getElementById('influencers-list-body');
    if (!listBody) return;

    listBody.innerHTML = '';

    // Filters
    const query = document.getElementById('search-inf-query').value.toLowerCase();
    const category = document.getElementById('filter-inf-category').value;
    const platform = document.getElementById('filter-inf-platform').value;

    let filtered = state.influencers.filter(inf => {
      // Search
      const matchesSearch = inf.Influencer_Name.toLowerCase().includes(query) || 
                            inf.Instagram_Handle.toLowerCase().includes(query) || 
                            inf.YouTube_Channel.toLowerCase().includes(query);
      
      // Category
      const matchesCategory = category === 'all' || inf.Category === category;
      
      // Platform
      let matchesPlatform = true;
      if (platform === 'instagram') matchesPlatform = inf.Instagram_Handle && inf.Instagram_Handle !== 'n/a';
      if (platform === 'youtube') matchesPlatform = inf.YouTube_Channel && inf.YouTube_Channel !== 'n/a';

      return matchesSearch && matchesCategory && matchesPlatform;
    });

    if (filtered.length === 0) {
      listBody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: var(--text-muted);">No influencers match search criteria.</td></tr>';
      return;
    }

    filtered.forEach(inf => {
      const tr = document.createElement('tr');
      const isComparing = selectedCompareIds.includes(inf.Influencer_ID);
      const isSuspect = detectSuspiciousInfluencers([inf]).length > 0;

      tr.innerHTML = `
        <td><strong>${inf.Influencer_ID}</strong></td>
        <td>
          ${inf.Influencer_Name}
          ${isSuspect ? `<span class="badge badge-danger" style="margin-left:0.25rem; font-size: 0.65rem;" title="${detectSuspiciousInfluencers([inf])[0].reasons.join(' ')}">⚠️ Flagged</span>` : ''}
        </td>
        <td>${inf.Instagram_Handle !== 'n/a' ? inf.Instagram_Handle : inf.YouTube_Channel}</td>
        <td>${inf.Category}</td>
        <td>${formatNumber(inf.Followers)}</td>
        <td>${inf.Engagement_Rate}%</td>
        <td>${formatCurrency(inf.Cost_Per_Post)}</td>
        <td>
          <button class="btn btn-secondary btn-sm btn-compare-toggle" data-id="${inf.Influencer_ID}" style="background-color: ${isComparing ? 'var(--primary-light)' : '#ffffff'}; border-color: ${isComparing ? 'var(--primary)' : 'var(--border-color)'}">
            <i data-lucide="${isComparing ? 'check-square' : 'square'}"></i> Compare
          </button>
        </td>
      `;
      listBody.appendChild(tr);
    });

    // Compare toggle click listeners
    document.querySelectorAll('.btn-compare-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        if (selectedCompareIds.includes(id)) {
          selectedCompareIds = selectedCompareIds.filter(cid => cid !== id);
        } else {
          selectedCompareIds.push(id);
        }
        renderInfluencers();
        updateCompareButton();
      });
    });

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  function updateCompareButton() {
    const btn = document.getElementById('btn-show-comparison');
    if (!btn) return;
    if (selectedCompareIds.length > 0) {
      btn.style.display = 'inline-flex';
      btn.textContent = `Compare Selected (${selectedCompareIds.length})`;
    } else {
      btn.style.display = 'none';
    }
  }

  // Bind compare modal click
  const showComparisonBtn = document.getElementById('btn-show-comparison');
  if (showComparisonBtn) {
    showComparisonBtn.addEventListener('click', () => {
      const body = document.getElementById('modal-compare-body');
      if (!body) return;

      body.innerHTML = '';
      
      const matched = state.influencers.filter(inf => selectedCompareIds.includes(inf.Influencer_ID));
      if (matched.length === 0) return;

      let colsHTML = matched.map(inf => {
        const suspectData = detectSuspiciousInfluencers([inf]);
        const isSuspect = suspectData.length > 0;
        return `
          <div class="compare-column" style="${isSuspect ? 'border-color: var(--danger); background-color: var(--danger-light);' : ''}">
            <h4 style="color: ${isSuspect ? 'var(--danger)' : 'var(--primary)'}; margin-bottom: 0.5rem;">
              ${inf.Influencer_Name}
              ${isSuspect ? '<br><span style="font-size: 0.75rem; color: var(--danger);">⚠️ Suspicious Account</span>' : ''}
            </h4>
            <div class="compare-row"><span>Handle/Channel</span> <strong>${inf.Instagram_Handle !== 'n/a' ? inf.Instagram_Handle : inf.YouTube_Channel}</strong></div>
            <div class="compare-row"><span>Followers</span> <strong>${formatNumber(inf.Followers)}</strong></div>
            <div class="compare-row"><span>Category</span> <strong>${inf.Category}</strong></div>
            <div class="compare-row"><span>Engagement</span> <strong>${inf.Engagement_Rate}%</strong></div>
            <div class="compare-row"><span>Cost per Post</span> <strong>${formatCurrency(inf.Cost_Per_Post)}</strong></div>
            <div class="compare-row"><span>Avg Views</span> <strong>${formatNumber(inf.Average_Views)}</strong></div>
            <div class="compare-row"><span>Location</span> <strong>${inf.Audience_Location}</strong></div>
            <div class="compare-row"><span>Language</span> <strong>${inf.Languages}</strong></div>
            ${isSuspect ? `<div style="text-align: left; font-size: 0.7rem; color: #b91c1c; margin-top: 0.5rem; line-height: 1.3;"><strong>Flag Reason:</strong> ${suspectData[0].reasons[0]}</div>` : ''}
          </div>
        `;
      }).join('');

      body.innerHTML = `<div class="compare-grid">${colsHTML}</div>`;
      openModal('modal-compare');
    });
  }

  // Search input and category filters
  const searchInput = document.getElementById('search-inf-query');
  if (searchInput) {
    searchInput.addEventListener('input', renderInfluencers);
  }
  const categoryFilter = document.getElementById('filter-inf-category');
  if (categoryFilter) {
    categoryFilter.addEventListener('change', renderInfluencers);
  }
  const platformFilter = document.getElementById('filter-inf-platform');
  if (platformFilter) {
    platformFilter.addEventListener('change', renderInfluencers);
  }

  // 4. Financials / Invoices view
  function renderInvoices() {
    const listBody = document.getElementById('invoices-list-body');
    if (!listBody) return;

    listBody.innerHTML = '';

    if (state.payments.length === 0) {
      listBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No invoices found. Please upload payment spreadsheets.</td></tr>';
      return;
    }

    state.payments.forEach(p => {
      const tr = document.createElement('tr');
      const isPaid = p.Payment_Status.toLowerCase() === 'paid';
      
      tr.innerHTML = `
        <td><strong>${p.Invoice_ID}</strong></td>
        <td>${p.Campaign_ID}</td>
        <td>${p.Influencer_ID}</td>
        <td>${formatCurrency(p.Amount)}</td>
        <td>${p.Due_Date}</td>
        <td>
          <span class="badge ${isPaid ? 'badge-success' : 'badge-warning'}">${p.Payment_Status}</span>
        </td>
      `;
      listBody.appendChild(tr);
    });
  }

  // --- AI MARKETING COPILOT INTERACTIVE CHAT ---
  const copilotForm = document.getElementById('copilot-form');
  const copilotInput = document.getElementById('copilot-query');
  const copilotMessages = document.getElementById('copilot-messages');

  if (copilotForm) {
    copilotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = copilotInput.value.trim();
      if (!text) return;

      appendCopilotMessage('user', text);
      copilotInput.value = '';

      // Run AI answer routine
      setTimeout(() => {
        const response = runCopilotQuery(text);
        appendCopilotMessage('assistant', response);
      }, 500);
    });
  }

  function appendCopilotMessage(sender, text) {
    if (!copilotMessages) return;
    const msg = document.createElement('div');
    msg.style.padding = '0.75rem 1rem';
    msg.style.borderRadius = '8px';
    msg.style.marginBottom = '0.75rem';
    msg.style.fontSize = '0.875rem';
    msg.style.lineHeight = '1.4';

    if (sender === 'user') {
      msg.style.backgroundColor = 'var(--primary-light)';
      msg.style.color = 'var(--text-primary)';
      msg.style.marginLeft = '2rem';
      msg.style.borderRight = '3px solid var(--primary)';
      msg.innerHTML = `<strong>You:</strong> ${text}`;
    } else {
      msg.style.backgroundColor = '#ffffff';
      msg.style.color = 'var(--text-primary)';
      msg.style.border = '1px solid var(--border-color)';
      msg.style.marginRight = '2rem';
      msg.style.borderLeft = '3px solid var(--success)';
      msg.innerHTML = `<strong>Marketing Copilot:</strong> ${text}`;
    }

    copilotMessages.appendChild(msg);
    copilotMessages.scrollTop = copilotMessages.scrollHeight;
  }

  function runCopilotQuery(query) {
    const q = query.toLowerCase();

    if (state.campaigns.length === 0) {
      return "It looks like the platform currently contains no active data profiles. Please use the <strong>Data Operations</strong> page to import files or click <strong>Load Sample Data</strong> in the footer to seed sample campaigns.";
    }

    // 1. Highest ROI
    if (q.includes('highest roi') || q.includes('best roi') || q.includes('most profitable')) {
      const rankings = state.getInfluencerRankings();
      if (rankings.length === 0) return "No performance history matches found in our historical database.";
      const best = rankings[0];
      return `The influencer generating the highest return on investment is <strong>${best.name} (ID: ${best.id})</strong>. Based on campaigns total, they generated an ROI of <strong>${best.roi.toFixed(0)}%</strong>, with ₹${formatNumber(best.revenue)} in revenue off a campaign spend of ₹${formatNumber(best.cost)}.`;
    }

    // 2. EV launch recommendation
    if (q.includes('ev launch') || q.includes('electric') || q.includes('5 lakh')) {
      const recommendation = runRecommendationEngine('C001', state);
      if (!recommendation.success || recommendation.influencers.length === 0) {
        return "I tried to locate campaigns tagged under EV or Automobile, but couldn't find matching available influencers. Ensure your Influencers list is populated with category 'Automobile' and status 'Available'.";
      }
      return `For the <strong>Rorr EV Launch (₹5 lakh budget)</strong>, I recommend selecting: ${recommendation.influencers.map(i => `<strong>${i.Influencer_Name}</strong> (${i.Instagram_Handle})`).join(', ')}. 
      <br><strong>Predicted reach:</strong> ${formatNumber(recommendation.predictions.reach)} 
      <br><strong>Predicted engagement:</strong> ${formatNumber(recommendation.predictions.engagement)} 
      <br><strong>Overall average expected ROI:</strong> ${recommendation.predictions.roi}%.`;
    }

    // 3. Suspicious / Fraud queries
    if (q.includes('suspicious') || q.includes('fake') || q.includes('bot') || q.includes('fraud')) {
      const suspect = detectSuspiciousInfluencers(state.influencers);
      if (suspect.length === 0) {
        return "I scanned our influencer database and found <strong>zero</strong> suspicious accounts. All active handles conform to expected reach-to-engagement metrics.";
      }
      const list = suspect.map(s => `- <strong>${s.Influencer_Name}</strong>: ${s.reasons[0]}`).join('<br>');
      return `I flagged <strong>${suspect.length}</strong> influencer profile(s) displaying abnormal engagement ratios: <br>${list}`;
    }

    // 4. Sentiment queries
    if (q.includes('sentiment') || q.includes('customer feedback') || q.includes('opinion')) {
      const sentiment = analyzeSentiment(state.comments);
      return `Audience feedback analysis indicates a Net Sentiment Score of <strong>${sentiment.netScore}% Positive</strong>. <br>Positive opinions: ${sentiment.positive}, Neutral: ${sentiment.neutral}, Negative: ${sentiment.negative}. The general customer sentiment suggests high product curiosity but slight caution regarding launch price points.`;
    }

    // 5. Campaign C001 performance & underperformance
    if (q.includes('c001 underperform') || q.includes('why did campaign c001')) {
      const c1Comments = state.comments.filter(c => c.Campaign_ID === 'C001');
      const c1Sentiment = analyzeSentiment(c1Comments);
      return `Campaign C001 settled slightly below optimal target parameters. Customer feedback audit reveals: <br>1. <strong>Sentiment:</strong> Net sentiment score was ${c1Sentiment.netScore}% Positive. Negative comments frequently highlighted high price perceptions. <br>2. <strong>Budget constraints:</strong> Capped our ability to secure additional high-reach channels. Recommendation: Shift budget towards high-engagement micro-influencers to offset view costs.`;
    }

    // 6. Benchmarks
    if (q.includes('exceed') || q.includes('benchmark') || q.includes('engagement benchmark')) {
      const bestEng = state.influencers
        .filter(inf => Number(inf.Engagement_Rate) > 6.0)
        .map(inf => `${inf.Influencer_Name} (${inf.Engagement_Rate}%)`);
      return `The following influencers consistently exceed the standard 6.0% campaign engagement rate benchmark: <br> - ${bestEng.join('<br> - ')}`;
    }

    // 7. Compare campaigns
    if (q.includes('compare two campaigns') || q.includes('compare campaigns')) {
      if (state.campaigns.length < 2) return "I need at least two campaigns stored in the database to run a comparative performance breakdown.";
      const c1 = state.campaigns[0];
      const c2 = state.campaigns[1];
      return `Comparing campaign allocations:<br>
      - <strong>${c1.Campaign_Name}</strong>: Budget ₹${formatNumber(c1.Budget)}, platform: ${c1.Platform}. Objective: ${c1.Objective}.<br>
      - <strong>${c2.Campaign_Name}</strong>: Budget ₹${formatNumber(c2.Budget)}, platform: ${c2.Platform}. Objective: ${c2.Objective}.<br>
      Our prediction model forecasts <strong>${c1.Campaign_Name}</strong> achieving superior absolute reach density because of higher local influencer concentrations.`;
    }

    // 8. Improvements for Campaign C001
    if (q.includes('improvements for campaign c001') || q.includes('suggest improvements')) {
      return "Suggested optimization items for C001:<br>1. Allocate 20% budget away from high Cost-Per-Post profiles and redirect it into secondary channels to increase reach by an estimated 15%.<br>2. Add YouTube reviews to improve average conversions by up to 2.3% based on historical category statistics.";
    }

    // Fallback general query response
    return "I am currently trained to answer questions on campaign performance, ROI rankings, EV launch budget plans, customer sentiment, suspicious profiles, and campaign improvements. Try asking: <em>'Which influencers are flagged as suspicious?'</em> or <em>'What is the customer sentiment?'</em>.";
  }

  // Pre-load default views
  renderDashboard();
});
