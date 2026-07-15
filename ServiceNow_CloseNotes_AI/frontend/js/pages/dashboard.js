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
        <div class="kpi-card-sub">${Math.round((good / total) * 100)}% of total</div>
      </div>
      <div class="kpi-card kpi-card--bad" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Bad Quality</span>
          <div class="kpi-card-icon">❌</div>
        </div>
        <div class="kpi-card-value">${bad}</div>
        <div class="kpi-card-sub">${Math.round((bad / total) * 100)}% of total</div>
      </div>
      <div class="kpi-card kpi-card--partial" onclick="window.location.hash='group-summary'">
        <div class="kpi-card-header">
          <span class="kpi-card-label">Partially Good</span>
          <div class="kpi-card-icon">⚠️</div>
        </div>
        <div class="kpi-card-value">${partial}</div>
        <div class="kpi-card-sub">${Math.round((partial / total) * 100)}% of total</div>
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


    const isDark =
      document.documentElement.getAttribute('data-theme') === 'dark';


    const textColor = isDark ? '#CBD5E1' : '#475569';
    const gridColor = isDark ? '#334155' : '#E2E8F0';


    Chart.defaults.color = textColor;
    Chart.defaults.font.family = "'Inter', sans-serif";


    // Destroy previous charts if page reloads
    if (this.pieChartInstance) {
      this.pieChartInstance.destroy();
    }

    if (this.barChartInstance) {
      this.barChartInstance.destroy();
    }



    /*
    =====================================================
        CLOSE NOTES DISTRIBUTION - DOUGHNUT CHART
    =====================================================
    */


    let good = 0;
    let bad = 0;
    let partial = 0;


    data.forEach(inc => {

      if (inc.final_category === 'Good') {
        good++;
      }
      else if (inc.final_category === 'Bad') {
        bad++;
      }
      else {
        partial++;
      }

    });


    const total = data.length;


    const pieCanvas =
      document.getElementById('pieChart');


    this.pieChartInstance = new Chart(
      pieCanvas,
      {

        type: 'doughnut',

        data: {

          labels: [
            'Good Quality',
            'Bad Quality',
            'Partially Good'
          ],

          datasets: [
            {

              data: [
                good,
                bad,
                partial
              ],


              backgroundColor: [
                '#22C55E',
                '#EF4444',
                '#F97316'
              ],


              hoverBackgroundColor: [
                '#16A34A',
                '#DC2626',
                '#EA580C'
              ],


              borderWidth: 0,

              spacing: 6,

              borderRadius: 10

            }
          ]

        },


        options: {

          responsive: true,

          maintainAspectRatio: false,


          cutout: '72%',


          animation: {
            animateRotate: true,
            duration: 1200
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

                  const value =
                    context.raw;


                  const percentage =
                    ((value / total) * 100)
                      .toFixed(1);


                  return `${value} incidents (${percentage}%)`;

                }

              }

            }

          }

        },


        plugins: [{

          id: 'centerText',

          beforeDraw(chart) {

            const {
              width,
              height,
              ctx
            } = chart;


            ctx.restore();


            ctx.font =
              "bold 28px Inter";


            ctx.fillStyle =
              textColor;


            ctx.textAlign =
              "center";


            ctx.textBaseline =
              "middle";


            ctx.fillText(
              total,
              width / 2,
              height / 2 - 8
            );


            ctx.font =
              "14px Inter";


            ctx.fillStyle =
              "#64748B";


            ctx.fillText(
              "Incidents",
              width / 2,
              height / 2 + 22
            );


            ctx.save();

          }

        }]

      }
    );





    /*
    =====================================================
        QUALITY BY ASSIGNMENT GROUP
        HORIZONTAL STACKED BAR
    =====================================================
    */


    const groups = {};


    data.forEach(inc => {


      const group =
        inc.assignment_group || "Unknown";


      if (!groups[group]) {

        groups[group] = {
          good: 0,
          bad: 0,
          partial: 0
        };

      }


      if (inc.final_category === 'Good') {

        groups[group].good++;

      }
      else if (inc.final_category === 'Bad') {

        groups[group].bad++;

      }
      else {

        groups[group].partial++;

      }


    });



    // Sort by bad quality first
    const sortedGroups =
      Object.entries(groups)
        .sort(
          (a, b) =>
            b[1].bad - a[1].bad
        )
        .slice(0, 10);



    const labels =
      sortedGroups.map(x => x[0]);


    const goodData =
      sortedGroups.map(x => x[1].good);


    const badData =
      sortedGroups.map(x => x[1].bad);


    const partialData =
      sortedGroups.map(x => x[1].partial);



    const barCanvas =
      document.getElementById('barChart');



    this.barChartInstance =
      new Chart(
        barCanvas,
        {

          type: 'bar',


          data: {


            labels,


            datasets: [


              {
                label: 'Good',
                data: goodData,
                backgroundColor: '#22C55E',
                borderRadius: 8
              },


              {
                label: 'Bad',
                data: badData,
                backgroundColor: '#EF4444',
                borderRadius: 8
              },


              {
                label: 'Partially Good',
                data: partialData,
                backgroundColor: '#F97316',
                borderRadius: 8
              }

            ]

          },


          options: {


            indexAxis: 'y',


            responsive: true,


            maintainAspectRatio: false,


            scales: {


              x: {

                stacked: true,

                grid: {
                  color: gridColor
                }

              },


              y: {

                stacked: true,

                grid: {
                  display: false
                }

              }


            },


            plugins: {


              legend: {

                position: 'bottom',

                labels: {
                  usePointStyle: true
                }

              },


              tooltip: {

                mode: 'index',

                intersect: false

              }

            }


          }

        }

      );

  }
}