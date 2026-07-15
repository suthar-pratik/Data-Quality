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
      
      <div style="margin-bottom: var(--space-lg); display: flex; align-items: center; gap: var(--space-md);">
        <label for="cat-select" class="fw-bold">Select Category:</label>
        <select id="cat-select" class="dropdown-select">
          <option value="Bad">Bad</option>
          <option value="Partially Good">Partially Good</option>
          <option value="Good">Good</option>
        </select>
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
      
      this.renderTable('Bad');

      document.getElementById('cat-select').addEventListener('change', (e) => {
        this.renderTable(e.target.value);
      });
    } catch (e) {
      document.getElementById('eng-loading').innerHTML = `<div class="text-danger">Failed to load data.</div>`;
    }
  }

  renderTable(category) {
    if (this.allData.length === 0) {
      document.getElementById('eng-table-container').innerHTML = `
        <div class="empty-state">No data available. Please upload a dataset.</div>
      `;
      return;
    }

    const filtered = this.allData.filter(inc => inc.final_category === category);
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
      title: `Top 10 - ${category} Close Notes`,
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
        this.app.incidentModal.showIncidentList(`${eng} — ${category} Incidents`, incs, (inc) => {
          this.app.incidentModal.showIncidentDetail(inc);
        });
      }
    });
  }
}
