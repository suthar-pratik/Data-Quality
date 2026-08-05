/* ================================================================
   Dashboard Page — Renders KPI cards and charts
   ================================================================ */

class DashboardPage {
  constructor(app) {
    this.app = app;
  }

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <h1>Dashboard</h1>
        <p>Overview of Close Notes Quality metrics</p>
      </div>
      <div id="dashboard-loading" class="loading-overlay">
        <div class="spinner"></div>
        <div class="loading-text">Loading dashboard data...</div>
      </div>
      <div id="dashboard-content" style="display:none;">
        <div class="kpi-grid" id="kpi-container"></div>
        <div class="charts-grid" style="grid-template-columns: 1fr; max-width: 800px; margin: 0 auto var(--space-xl) auto;">
          <div class="chart-card">
            <div class="chart-card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-md); flex-wrap: wrap; gap: var(--space-sm);">
              <div class="chart-card-title" style="margin-bottom: 0;">Zonal Distribution</div>
              <div style="display: flex; align-items: center; gap: var(--space-sm);">
                <label for="chart-zone-filter" class="fw-bold" style="font-size: 0.9rem;">Zone:</label>
                <select id="chart-zone-filter" class="dropdown-select" style="padding: 4px 8px; font-size: 0.9rem; min-width: 100px;">
                  <option value="All">All</option>
                  <option value="APAC">APAC</option>
                  <option value="AMER">AMER</option>
                  <option value="EMEA">EMEA</option>
                </select>
              </div>
            </div>
            <div class="chart-canvas-wrapper" style="height: 350px;"><canvas id="pieChart"></canvas></div>
          </div>
        </div>
      </div>
    `;

    try {
      const data = await this.app.api.get('/api/results');
      document.getElementById('dashboard-loading').style.display = 'none';
      document.getElementById('dashboard-content').style.display = 'block';
      this.renderKPIs(data.data);
      this.renderCharts(data.data);
    } catch (e) {
      document.getElementById('dashboard-loading').innerHTML = `<div class="text-danger">Failed to load dashboard data.</div>`;
    }
  }

  renderKPIs(data) {
    if (!data || data.length === 0) {
      document.getElementById('kpi-container').innerHTML = `
        <div class="empty-state">No data available. Please upload a dataset.</div>
      `;
      return;
    }

    const total = data.length;
    let good = 0, bad = 0, needs_improvement = 0, not_filled = 0;
    let totalScore = 0;

    data.forEach(inc => {
      if (inc.final_category === 'Good') good++;
      else if (inc.final_category === 'Bad') bad++;
      else if (inc.final_category === 'Needs Improvement') needs_improvement++;
      else if (inc.final_category === 'Not Filled') not_filled++;
      totalScore += inc.quality_score;
    });

    const avgScore = total > 0 ? Math.round(totalScore / total) : 0;

    const html = `
      <div class="kpi-card kpi-card--total" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Total Incidents</span>
          <div class="kpi-card-icon">📋</div>
        </div>
        <div class="kpi-card-value">${total}</div>
        <div class="kpi-card-sub">Processed records</div>
      </div>
      <div class="kpi-card kpi-card--good" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Good Quality</span>
          <div class="kpi-card-icon">✅</div>
        </div>
        <div class="kpi-card-value">${good}</div>
        <div class="kpi-card-sub">${total > 0 ? Math.round((good / total) * 100) : 0}% of total</div>
      </div>
      <div class="kpi-card kpi-card--needs-improvement" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Needs Improvement</span>
          <div class="kpi-card-icon">⚠️</div>
        </div>
        <div class="kpi-card-value">${needs_improvement}</div>
        <div class="kpi-card-sub">${total > 0 ? Math.round((needs_improvement / total) * 100) : 0}% of total</div>
      </div>
      <div class="kpi-card kpi-card--bad" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Bad Quality</span>
          <div class="kpi-card-icon">❌</div>
        </div>
        <div class="kpi-card-value">${bad}</div>
        <div class="kpi-card-sub">${total > 0 ? Math.round((bad / total) * 100) : 0}% of total</div>
      </div>
      <div class="kpi-card kpi-card--not-filled" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Not Filled</span>
          <div class="kpi-card-icon">📭</div>
        </div>
        <div class="kpi-card-value">${not_filled}</div>
        <div class="kpi-card-sub">${total > 0 ? Math.round((not_filled / total) * 100) : 0}% of total</div>
      </div>
      <div class="kpi-card kpi-card--score">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Avg Quality Score</span>
          <div class="kpi-card-icon">🎯</div>
        </div>
        <div class="kpi-card-value">${avgScore}%</div>
        <div class="kpi-card-sub">Across all records</div>
      </div>
    `;
    document.getElementById('kpi-container').innerHTML = html;
  }

  renderCharts(data) {
    if (!data || data.length === 0) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#CBD5E1' : '#475569';

    Chart.defaults.color = textColor;
    Chart.defaults.font.family = "'Inter', sans-serif";

    // Destroy previous chart if page reloads
    if (this.pieChartInstance) {
      this.pieChartInstance.destroy();
    }

    const pieCanvas = document.getElementById('pieChart');
    const zoneFilter = document.getElementById('chart-zone-filter');

    const updateChart = () => {
      const selectedZone = zoneFilter.value;
      
      // Filter data by zone
      const filteredData = selectedZone === 'All' 
        ? data 
        : data.filter(inc => inc.zone === selectedZone);

      let good = 0;
      let bad = 0;
      let needs_improvement = 0;
      let not_filled = 0;

      filteredData.forEach(inc => {
        if (inc.final_category === 'Good') good++;
        else if (inc.final_category === 'Bad') bad++;
        else if (inc.final_category === 'Needs Improvement') needs_improvement++;
        else if (inc.final_category === 'Not Filled') not_filled++;
      });

      const currentTotal = filteredData.length;

      if (this.pieChartInstance) {
        this.pieChartInstance.destroy();
      }

      this.pieChartInstance = new Chart(pieCanvas, {
        type: 'doughnut',
        data: {
          labels: [
            'Good Quality',
            'Needs Improvement',
            'Bad Quality',
            'Not Filled'
          ],
          datasets: [{
            data: [good, needs_improvement, bad, not_filled],
            backgroundColor: [
              '#22C55E',
              '#F97316',
              '#EF4444',
              '#94A3B8'
            ],
            hoverBackgroundColor: [
              '#16A34A',
              '#EA580C',
              '#DC2626',
              '#64748B'
            ],
            borderWidth: 0,
            spacing: 6,
            borderRadius: 10
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '72%',
          animation: {
            animateRotate: true,
            duration: 1000
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 20,
                usePointStyle: true
              }
            },
            tooltip: {
              callbacks: {
                label: function (context) {
                  const value = context.raw;
                  const percentage = currentTotal > 0 
                    ? ((value / currentTotal) * 100).toFixed(1)
                    : 0;
                  return `${value} incidents (${percentage}%)`;
                }
              }
            }
          }
        },
        plugins: [{
          id: 'centerText',
          beforeDraw(chart) {
            const { width, height, ctx } = chart;
            ctx.restore();
            ctx.font = "bold 28px Inter";
            ctx.fillStyle = textColor;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(currentTotal, width / 2, height / 2 - 8);

            ctx.font = "14px Inter";
            ctx.fillStyle = "#64748B";
            ctx.fillText("Incidents", width / 2, height / 2 + 22);
            ctx.save();
          }
        }]
      });
    };

    // Initial draw
    updateChart();

    // Redraw on filter change
    zoneFilter.addEventListener('change', updateChart);
  }

}