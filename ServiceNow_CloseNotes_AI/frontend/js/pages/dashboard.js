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
        <div class="charts-grid">
          <div class="chart-card">
            <div class="chart-card-title">Close Notes Distribution</div>
            <div class="chart-canvas-wrapper"><canvas id="pieChart"></canvas></div>
          </div>
          <div class="chart-card">
            <div class="chart-card-title">Quality by Assignment Group</div>
            <div class="chart-canvas-wrapper"><canvas id="barChart"></canvas></div>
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
    let good = 0, bad = 0, partial = 0;
    let totalScore = 0;

    data.forEach(inc => {
      if (inc.final_category === 'Good') good++;
      else if (inc.final_category === 'Bad') bad++;
      else partial++;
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
        <div class="kpi-card-sub">${Math.round((good/total)*100)}% of total</div>
      </div>
      <div class="kpi-card kpi-card--bad" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Bad Quality</span>
          <div class="kpi-card-icon">❌</div>
        </div>
        <div class="kpi-card-value">${bad}</div>
        <div class="kpi-card-sub">${Math.round((bad/total)*100)}% of total</div>
      </div>
      <div class="kpi-card kpi-card--partial" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Partially Good</span>
          <div class="kpi-card-icon">⚠️</div>
        </div>
        <div class="kpi-card-value">${partial}</div>
        <div class="kpi-card-sub">${Math.round((partial/total)*100)}% of total</div>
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
    const textColor = isDark ? '#94A3B8' : '#475569';
    Chart.defaults.color = textColor;
    Chart.defaults.font.family = "'Inter', sans-serif";

    // Pie Chart
    let good = 0, bad = 0, partial = 0;
    data.forEach(inc => {
      if (inc.final_category === 'Good') good++;
      else if (inc.final_category === 'Bad') bad++;
      else partial++;
    });

    new Chart(document.getElementById('pieChart'), {
      type: 'doughnut',
      data: {
        labels: ['Good', 'Bad', 'Partially Good'],
        datasets: [{
          data: [good, bad, partial],
          backgroundColor: ['#16A34A', '#DC2626', '#F97316'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' }
        },
        cutout: '70%'
      }
    });

    // Bar Chart
    const groups = {};
    data.forEach(inc => {
      const g = inc.assignment_group;
      if (!groups[g]) groups[g] = { good: 0, bad: 0, partial: 0 };
      if (inc.final_category === 'Good') groups[g].good++;
      else if (inc.final_category === 'Bad') groups[g].bad++;
      else groups[g].partial++;
    });

    const labels = Object.keys(groups);
    const goodData = labels.map(l => groups[l].good);
    const badData = labels.map(l => groups[l].bad);
    const partialData = labels.map(l => groups[l].partial);

    new Chart(document.getElementById('barChart'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          { label: 'Good', data: goodData, backgroundColor: '#16A34A' },
          { label: 'Bad', data: badData, backgroundColor: '#DC2626' },
          { label: 'Partially Good', data: partialData, backgroundColor: '#F97316' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true, grid: { color: isDark ? '#334155' : '#E2E8F0' } }
        },
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }
}
