/* ================================================================
   Group Summary Page — Table view of metrics by assignment group
   ================================================================ */

class GroupSummaryPage {
  constructor(app) {
    this.app = app;
  }

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <h1>Group Summary</h1>
        <p>Quality breakdown by Assignment Group</p>
      </div>
      <div id="groups-loading" class="loading-overlay">
        <div class="spinner"></div>
      </div>
      <div id="groups-content" style="display:none;">
        <div id="groups-table-container"></div>
      </div>
    `;

    try {
      const data = await this.app.api.get('/api/results');
      document.getElementById('groups-loading').style.display = 'none';
      document.getElementById('groups-content').style.display = 'block';
      this.renderTable(data.data);
    } catch (e) {
      document.getElementById('groups-loading').innerHTML = `<div class="text-danger">Failed to load data.</div>`;
    }
  }

  renderTable(data) {
    if (!data || data.length === 0) {
      document.getElementById('groups-table-container').innerHTML = `
        <div class="empty-state">No data available. Please upload a dataset.</div>
      `;
      return;
    }

    // Aggregate data
    const groups = {};
    data.forEach(inc => {
      const g = inc.assignment_group;
      if (!groups[g]) groups[g] = { assignment_group: g, good: 0, bad: 0, needs_improvement: 0, not_filled: 0, total: 0 };
      if (inc.final_category === 'Good') groups[g].good++;
      else if (inc.final_category === 'Bad') groups[g].bad++;
      else if (inc.final_category === 'Needs Improvement') groups[g].needs_improvement++;
      else if (inc.final_category === 'Not Filled') groups[g].not_filled++;
      groups[g].total++;
    });

    const rows = Object.values(groups);

    new DataTable({
      container: document.getElementById('groups-table-container'),
      title: 'Assignment Groups',
      data: rows,
      pageSize: 10,
      columns: [
        { key: 'assignment_group', label: 'Assignment Group' },
        { key: 'good', label: 'Good', render: (val, row) => `<span class="count-link count-link--good" data-group="${row.assignment_group}" data-cat="Good">${val}</span>` },
        { key: 'needs_improvement', label: 'Needs Improvement', render: (val, row) => `<span class="count-link count-link--needs-improvement" data-group="${row.assignment_group}" data-cat="Needs Improvement">${val}</span>` },
        { key: 'bad', label: 'Bad', render: (val, row) => `<span class="count-link count-link--bad" data-group="${row.assignment_group}" data-cat="Bad">${val}</span>` },
        { key: 'not_filled', label: 'Not Filled', render: (val, row) => `<span class="count-link count-link--not-filled" data-group="${row.assignment_group}" data-cat="Not Filled">${val}</span>` },
        { key: 'total', label: 'Total' }
      ]
    });

    // Handle drill-down clicks
    document.getElementById('groups-table-container').addEventListener('click', (e) => {
      if (e.target.classList.contains('count-link')) {
        const group = e.target.dataset.group;
        const cat = e.target.dataset.cat;
        this.openDrillDown(data, group, cat);
      }
    });
  }

  openDrillDown(allData, group, category) {
    const filtered = allData.filter(inc => inc.assignment_group === group && inc.final_category === category);
    this.app.incidentModal.showIncidentList(`${group} — ${category} Incidents`, filtered, (inc) => {
      this.app.incidentModal.showIncidentDetail(inc);
    });
  }

}
