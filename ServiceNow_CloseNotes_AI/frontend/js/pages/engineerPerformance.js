/* ================================================================
   Engineer Performance Page — Top contributors analysis
   ================================================================ */

class EngineerPerformancePage {
  constructor(app) {
    this.app = app;
  }

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <h1>Engineer Performance</h1>
        <p>Top 10 contributors by quality category</p>
      </div>
      
      <div style="margin-bottom: var(--space-lg); display: flex; align-items: center; gap: var(--space-md); flex-wrap: wrap;">
        <div style="display: flex; align-items: center; gap: var(--space-sm);">
          <label for="cat-select" class="fw-bold">Select Category:</label>
          <select id="cat-select" class="dropdown-select">
            <option value="Bad">Bad</option>
            <option value="Needs Improvement">Needs Improvement</option>
            <option value="Good">Good</option>
            <option value="Not Filled">Not Filled</option>
          </select>
        </div>
        
        <div style="display: flex; align-items: center; gap: var(--space-sm);">
          <label for="zone-select" class="fw-bold">Select Zone:</label>
          <select id="zone-select" class="dropdown-select">
            <option value="All">All</option>
            <option value="APAC">APAC</option>
            <option value="AMER">AMER</option>
            <option value="EMEA">EMEA</option>
          </select>
        </div>
      </div>

      <div id="eng-loading" class="loading-overlay">
        <div class="spinner"></div>
      </div>
      <div id="eng-content" style="display:none;">
        <div id="eng-table-container"></div>
      </div>
    `;

    try {
      this.allData = (await this.app.api.get('/api/results')).data || [];
      document.getElementById('eng-loading').style.display = 'none';
      document.getElementById('eng-content').style.display = 'block';

      const updateView = () => {
        const cat = document.getElementById('cat-select').value;
        const zone = document.getElementById('zone-select').value;
        this.renderTable(cat, zone);
      };

      updateView();

      document.getElementById('cat-select').addEventListener('change', updateView);
      document.getElementById('zone-select').addEventListener('change', updateView);
    } catch (e) {
      document.getElementById('eng-loading').innerHTML = `<div class="text-danger">Failed to load data.</div>`;
    }
  }

  renderTable(category, zone = 'All') {
    if (this.allData.length === 0) {
      document.getElementById('eng-table-container').innerHTML = `
        <div class="empty-state">No data available. Please upload a dataset.</div>
      `;
      return;
    }

    // Combined filter logic (Category AND Zone)
    let filtered = this.allData.filter(inc => inc.final_category === category);
    if (zone !== 'All') {
      filtered = filtered.filter(inc => inc.zone === zone);
    }

    const engCounts = {};
    filtered.forEach(inc => {
      const e = inc.resolved_by;
      if (!engCounts[e]) engCounts[e] = 0;
      engCounts[e]++;
    });

    let rows = Object.keys(engCounts).map(k => ({
      engineer: k,
      count: engCounts[k]
    }));

    rows.sort((a, b) => b.count - a.count);
    rows = rows.slice(0, 10); // Top 10

    new DataTable({
      container: document.getElementById('eng-table-container'),
      title: `Top 10 - ${category} Close Notes${zone !== 'All' ? ' (' + zone + ')' : ''}`,
      data: rows,
      pageSize: 10,
      searchable: false,
      columns: [
        { key: 'engineer', label: 'Engineer Name' },
        { key: 'count', label: 'Incident Count', render: (val, row) => `<span class="count-link count-link--info" data-eng="${row.engineer}">${val}</span>` }
      ]
    });

    // Handle drill-down
    document.getElementById('eng-table-container').addEventListener('click', (e) => {
      if (e.target.classList.contains('count-link')) {
        const eng = e.target.dataset.eng;
        const incs = filtered.filter(i => i.resolved_by === eng);
        this.app.incidentModal.showIncidentList(`${eng} — ${category} Incidents${zone !== 'All' ? ' (' + zone + ')' : ''}`, incs, (inc) => {
          this.app.incidentModal.showIncidentDetail(inc);
        });
      }
    });
  }

}
