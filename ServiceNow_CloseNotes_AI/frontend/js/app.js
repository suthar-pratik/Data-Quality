/* ================================================================
   Main Application Controller (app.js)
   ================================================================ */

class App {
  constructor() {
    this.api = {
      get: async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error('API request failed');
        return await res.json();
      }
    };
    
    this.pages = {
      'dashboard': new DashboardPage(this),
      'group-summary': new GroupSummaryPage(this),
      'engineer-performance': new EngineerPerformancePage(this),
      'upload-data': new UploadDataPage(this)
    };
    
    this.incidentModal = new IncidentModal();
    this.init();
  }

  init() {
    this.initTheme();
    this.initRouter();
    this.bindGlobalEvents();
  }

  initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const btn = document.getElementById('theme-toggle');
    btn.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      btn.textContent = next === 'dark' ? '☀️' : '🌙';
      // Rerender current page to update chart colors if needed
      this.route();
    });
  }

  initRouter() {
    window.addEventListener('hashchange', () => this.route());
    if (!window.location.hash) {
      window.location.hash = 'dashboard';
    } else {
      this.route();
    }
  }

  route() {
    let hash = window.location.hash.replace('#', '');
    if (!this.pages[hash]) hash = 'dashboard';

    // Update active nav
    document.querySelectorAll('.sidebar-nav a').forEach(a => {
      a.classList.remove('active');
      if (a.getAttribute('href') === `#${hash}`) a.classList.add('active');
    });

    const container = document.getElementById('main-content');
    container.innerHTML = '';
    this.pages[hash].render(container);
    
    // Close sidebar on mobile after nav
    document.getElementById('sidebar').classList.remove('open');
  }

  bindGlobalEvents() {
    // Mobile menu toggle
    document.getElementById('menu-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    // Global Search
    const searchInput = document.getElementById('global-search-input');
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        this.handleGlobalSearch(e.target.value);
      }, 500);
    });
  }

  async handleGlobalSearch(query) {
    if (!query) return;
    try {
      const data = await this.api.get('/api/results');
      const q = query.toLowerCase();
      const results = (data.data || []).filter(inc => 
        inc.incident_number.toLowerCase().includes(q) ||
        inc.resolved_by.toLowerCase().includes(q)
      );

      this.incidentModal.showIncidentList(`Search Results: "${query}"`, results, (inc) => {
        this.incidentModal.showIncidentDetail(inc);
      });
    } catch (e) {
      this.showToast('Search failed to load data.', 'error');
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';
    if (type === 'warning') icon = '⚠️';

    toast.innerHTML = `
      <div class="toast-icon">${icon}</div>
      <div class="toast-message">${message}</div>
      <button class="toast-close">✕</button>
    `;

    container.appendChild(toast);

    const remove = () => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    };

    toast.querySelector('.toast-close').addEventListener('click', remove);
    setTimeout(remove, 5000);
  }
}

// Boot app
document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
