/* ================================================================
   DataTable — Reusable Enterprise Data Table Component
   ================================================================ */

class DataTable {
  /**
   * @param {Object} opts
   * @param {HTMLElement} opts.container  - DOM element to render into
   * @param {Array}       opts.columns   - [{key, label, sortable, render}]
   * @param {Array}       opts.data      - Row objects
   * @param {number}      opts.pageSize  - Rows per page (default 10)
   * @param {string}      opts.title     - Table title
   * @param {boolean}     opts.searchable - Show search input
   * @param {Function}    opts.onRowClick - (row) => {}
   */
  constructor(opts) {
    this.container = opts.container;
    this.columns   = opts.columns || [];
    this.allData   = opts.data || [];
    this.pageSize  = opts.pageSize || 10;
    this.title     = opts.title || '';
    this.searchable = opts.searchable !== false;
    this.onRowClick = opts.onRowClick || null;

    this.currentPage = 1;
    this.sortKey     = null;
    this.sortDir     = 'asc';
    this.searchQuery = '';

    this.render();
  }

  get filteredData() {
    let data = [...this.allData];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      data = data.filter(row =>
        this.columns.some(col => {
          const val = row[col.key];
          return val != null && String(val).toLowerCase().includes(q);
        })
      );
    }
    if (this.sortKey) {
      data.sort((a, b) => {
        let av = a[this.sortKey], bv = b[this.sortKey];
        if (typeof av === 'number' && typeof bv === 'number') {
          return this.sortDir === 'asc' ? av - bv : bv - av;
        }
        av = String(av || '').toLowerCase();
        bv = String(bv || '').toLowerCase();
        if (av < bv) return this.sortDir === 'asc' ? -1 : 1;
        if (av > bv) return this.sortDir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return data;
  }

  get totalPages() {
    return Math.max(1, Math.ceil(this.filteredData.length / this.pageSize));
  }

  get pageData() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredData.slice(start, start + this.pageSize);
  }

  setData(data) {
    this.allData = data || [];
    this.currentPage = 1;
    this.render();
  }

  render() {
    const fd = this.filteredData;
    const pd = this.pageData;
    const totalPages = this.totalPages;

    let html = `<div class="table-container">`;

    // Toolbar
    html += `<div class="table-toolbar">`;
    html += `<span class="table-toolbar-title">${this.title}</span>`;
    if (this.searchable) {
      html += `<input class="table-search" placeholder="Search…" value="${this._esc(this.searchQuery)}" />`;
    }
    html += `</div>`;

    // Table
    html += `<table class="data-table"><thead><tr>`;
    for (const col of this.columns) {
      const sorted = this.sortKey === col.key;
      const icon = sorted ? (this.sortDir === 'asc' ? '▲' : '▼') : '⇅';
      const cls  = sorted ? ' sorted' : '';
      if (col.sortable !== false) {
        html += `<th class="${cls}" data-sort="${col.key}">${col.label} <span class="sort-icon">${icon}</span></th>`;
      } else {
        html += `<th>${col.label}</th>`;
      }
    }
    html += `</tr></thead><tbody>`;

    if (pd.length === 0) {
      html += `<tr><td colspan="${this.columns.length}" style="text-align:center;padding:32px;color:var(--text-muted);">No records found</td></tr>`;
    } else {
      for (const row of pd) {
        const rowClass = this.onRowClick ? ' class="clickable"' : '';
        html += `<tr${rowClass} data-id="${this._esc(row._id || row.incident_number || '')}">`;
        for (const col of this.columns) {
          const val = row[col.key];
          const rendered = col.render ? col.render(val, row) : this._esc(val);
          html += `<td>${rendered}</td>`;
        }
        html += `</tr>`;
      }
    }

    html += `</tbody></table>`;

    // Pagination
    const startRec = fd.length > 0 ? (this.currentPage - 1) * this.pageSize + 1 : 0;
    const endRec   = Math.min(this.currentPage * this.pageSize, fd.length);
    html += `<div class="table-pagination">`;
    html += `<span class="pagination-info">Showing ${startRec}–${endRec} of ${fd.length}</span>`;
    html += `<div class="pagination-controls">`;
    html += `<button class="pagination-btn" data-page="prev" ${this.currentPage <= 1 ? 'disabled' : ''}>‹ Prev</button>`;

    const maxButtons = 5;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxButtons / 2));
    let endPage   = Math.min(totalPages, startPage + maxButtons - 1);
    if (endPage - startPage < maxButtons - 1) startPage = Math.max(1, endPage - maxButtons + 1);

    for (let i = startPage; i <= endPage; i++) {
      html += `<button class="pagination-btn ${i === this.currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    html += `<button class="pagination-btn" data-page="next" ${this.currentPage >= totalPages ? 'disabled' : ''}>Next ›</button>`;
    html += `</div></div>`;

    html += `</div>`;
    this.container.innerHTML = html;

    // Bind events
    this._bindEvents();
  }

  _bindEvents() {
    // Search
    const searchInput = this.container.querySelector('.table-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        this.currentPage = 1;
        this.render();
        // Re-focus and set cursor
        const newInput = this.container.querySelector('.table-search');
        if (newInput) {
          newInput.focus();
          newInput.setSelectionRange(newInput.value.length, newInput.value.length);
        }
      });
    }

    // Sort
    this.container.querySelectorAll('th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (this.sortKey === key) {
          this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          this.sortKey = key;
          this.sortDir = 'asc';
        }
        this.render();
      });
    });

    // Pagination
    this.container.querySelectorAll('.pagination-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.page;
        if (p === 'prev') this.currentPage = Math.max(1, this.currentPage - 1);
        else if (p === 'next') this.currentPage = Math.min(this.totalPages, this.currentPage + 1);
        else this.currentPage = parseInt(p);
        this.render();
      });
    });

    // Row click
    if (this.onRowClick) {
      this.container.querySelectorAll('tbody tr.clickable').forEach(tr => {
        tr.addEventListener('click', (e) => {
          // Don't trigger row click if they clicked a count-link
          if (e.target.closest('.count-link')) return;
          const id = tr.dataset.id;
          const row = this.allData.find(r => (r._id || r.incident_number || '') === id);
          if (row) this.onRowClick(row);
        });
      });
    }
  }

  _esc(val) {
    if (val == null) return '';
    return String(val).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
