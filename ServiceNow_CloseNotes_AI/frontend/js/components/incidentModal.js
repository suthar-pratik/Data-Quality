/* ================================================================
   IncidentModal — Reusable modal for drill-down & detail views
   ================================================================ */

class IncidentModal {
  constructor() {
    this._createOverlay();
  }

  _createOverlay() {
    if (document.getElementById('incident-modal-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'incident-modal-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-panel">
        <div class="modal-header">
          <h2 class="modal-title"></h2>
          <button class="modal-close" title="Close">✕</button>
        </div>
        <div class="modal-body"></div>
      </div>`;
    document.body.appendChild(overlay);

    // Close events
    overlay.querySelector('.modal-close').addEventListener('click', () => this.close());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
    });
  }

  open(title, contentHTML) {
    const overlay = document.getElementById('incident-modal-overlay');
    overlay.querySelector('.modal-title').textContent = title;
    overlay.querySelector('.modal-body').innerHTML = contentHTML;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    const overlay = document.getElementById('incident-modal-overlay');
    if (overlay) {
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  /* ----------------------------------------------------------------
     Show a list of incidents (drill-down from a count click)
     ---------------------------------------------------------------- */
  showIncidentList(title, incidents, onViewDetail) {
    let html = `<div id="modal-incident-list"></div>`;
    this.open(title, html);

    const container = document.getElementById('modal-incident-list');
    const table = new DataTable({
      container,
      title: `${incidents.length} Incidents`,
      pageSize: 8,
      data: incidents,
      columns: [
        { key: 'incident_number', label: 'Incident #' },
        { key: 'resolved_by', label: 'Resolved By' },
        { key: 'priority', label: 'Priority' },
        { key: 'quality_score', label: 'Quality Score', render: (val, row) => {
          const cls = row.final_category === 'Not Filled' ? 'score-not-filled' :
                      val >= 75 ? 'score-good' :
                      val >= 50 ? 'score-needs-improvement' : 'score-bad';
          return `<div class="score-bar">
            <div class="score-bar-track"><div class="score-bar-fill ${cls}" style="width:${val}%"></div></div>
            <span class="score-bar-label">${val}%</span>
          </div>`;
        }},
        { key: '_action', label: 'Close Notes', sortable: false, render: (_, row) => {
          return `<button class="btn btn-sm btn-outline view-detail-btn" data-inc="${row.incident_number}">View</button>`;
        }}
      ],
      onRowClick: null
    });

    // Bind view detail buttons
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('.view-detail-btn');
      if (btn && onViewDetail) {
        const inc = incidents.find(i => i.incident_number === btn.dataset.inc);
        if (inc) onViewDetail(inc);
      }
    });
  }

  /* ----------------------------------------------------------------
     Show single incident detail with two-panel comparison
     ---------------------------------------------------------------- */
  showIncidentDetail(incident) {
    const categoryClass = incident.final_category === 'Good' ? 'good' :
                          incident.final_category === 'Bad' ? 'bad' :
                          incident.final_category === 'Needs Improvement' ? 'needs-improvement' : 'not-filled';


    // Build missing sections feedback
    const missingSections = incident.missing_sections || [];
    const reasons = incident.reason || [];
    const allSections = [
      'Analysis/Root Cause',
      'Resolution/Flow State',
      'Doc Used',
      'Related Records'
    ];

    let feedbackHTML = '<ul class="feedback-list">';
    for (const section of allSections) {
      const isMissing = missingSections.some(ms =>
        ms.toLowerCase().includes(section.toLowerCase()) ||
        section.toLowerCase().includes(ms.toLowerCase())
      );
      if (isMissing) {
        feedbackHTML += `<li><span class="feedback-icon feedback-icon--fail">✕</span><span>${this._esc(section)} — Missing or insufficient</span></li>`;
      } else {
        feedbackHTML += `<li><span class="feedback-icon feedback-icon--pass">✓</span><span>${this._esc(section)} — Present</span></li>`;
      }
    }
    // Add reason details
    for (const r of reasons) {
      feedbackHTML += `<li><span class="feedback-icon feedback-icon--fail">!</span><span>${this._esc(r)}</span></li>`;
    }
    feedbackHTML += '</ul>';

    const html = `
      <!-- Incident Meta -->
      <div class="incident-meta-grid">
        <div class="meta-item">
          <div class="meta-item-label">Incident Number</div>
          <div class="meta-item-value">${this._esc(incident.incident_number)}</div>
        </div>
        <div class="meta-item">
          <div class="meta-item-label">Resolved By</div>
          <div class="meta-item-value">${this._esc(incident.resolved_by)}</div>
        </div>
        <div class="meta-item">
          <div class="meta-item-label">Assignment Group</div>
          <div class="meta-item-value">${this._esc(incident.assignment_group)}</div>
        </div>
        <div class="meta-item">
          <div class="meta-item-label">Priority</div>
          <div class="meta-item-value">${this._esc(incident.priority)}</div>
        </div>
        <div class="meta-item">
          <div class="meta-item-label">AI Category</div>
          <div class="meta-item-value"><span class="badge badge--${categoryClass}">${this._esc(incident.final_category)}</span></div>
        </div>
        <div class="meta-item">
          <div class="meta-item-label">Quality Score</div>
          <div class="meta-item-value">${incident.quality_score}%</div>
        </div>
        <div class="meta-item">
          <div class="meta-item-label">Confidence Score</div>
          <div class="meta-item-value">${incident.confidence_score}%</div>
        </div>
      </div>

      <!-- Close Notes Comparison -->
      <div class="comparison-grid">
        <div class="comparison-panel comparison-panel--original">
          <div class="comparison-panel-header">📋 Current Engineer Close Notes</div>
          <div class="comparison-panel-body">${this._esc(incident.close_notes)}</div>
        </div>
        <div class="comparison-panel comparison-panel--ai">
          <div class="comparison-panel-header">🤖 AI Recommended Improved Close Notes</div>
          <div class="comparison-panel-body">${this._esc(incident.recommended_close_notes)}</div>
        </div>
      </div>

      <!-- AI Feedback -->
      <div class="chart-card" style="margin-top: var(--space-md);">
        <div class="chart-card-title">📊 AI Quality Feedback</div>
        ${feedbackHTML}
      </div>
    `;

    this.open(`Incident Detail — ${incident.incident_number}`, html);
  }

  _esc(val) {
    if (val == null) return '';
    return String(val).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
