/* ================================================================
   Upload Data Page
   ================================================================ */

class UploadDataPage {
  constructor(app) {
    this.app = app;
    this.pollInterval = null;
  }

  render(container) {
    container.innerHTML = `
      <div class="page-header">
        <h1>Upload Data</h1>
        <p>Upload a ServiceNow Incident Export (.xlsx) to analyze close notes</p>
      </div>
      
      <div class="upload-zone" id="upload-zone">
        <div class="upload-zone-icon">📁</div>
        <div class="upload-zone-title">Drag & Drop Excel File</div>
        <div class="upload-zone-subtitle">or click to browse</div>
        <input type="file" id="file-input" accept=".xlsx" style="display:none;" />
      </div>

      <div class="progress-bar-container" id="progress-container">
        <div class="progress-bar-track">
          <div class="progress-bar-fill" id="progress-fill"></div>
        </div>
        <div class="progress-label" id="progress-label">Uploading...</div>
      </div>
    `;

    this.bindEvents();
    this.checkStatus();
  }

  bindEvents() {
    const zone = document.getElementById('upload-zone');
    const input = document.getElementById('file-input');

    zone.addEventListener('click', () => input.click());

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });

    zone.addEventListener('dragleave', () => {
      zone.classList.remove('drag-over');
    });

    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer.files.length) {
        this.uploadFile(e.dataTransfer.files[0]);
      }
    });

    input.addEventListener('change', (e) => {
      if (e.target.files.length) {
        this.uploadFile(e.target.files[0]);
      }
    });
  }

  async uploadFile(file) {
    if (!file.name.endsWith('.xlsx')) {
      this.app.showToast('Please upload a valid .xlsx file', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    document.getElementById('progress-container').classList.add('active');
    document.getElementById('progress-label').textContent = 'Uploading...';
    document.getElementById('progress-fill').style.width = '10%';

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.detail || 'Upload failed');
      
      this.app.showToast(data.message, 'info');
      this.startPolling();
    } catch (e) {
      this.app.showToast(e.message, 'error');
      document.getElementById('progress-container').classList.remove('active');
    }
  }

  startPolling() {
    if (this.pollInterval) clearInterval(this.pollInterval);
    this.pollInterval = setInterval(() => this.checkStatus(), 2000);
  }

  async checkStatus() {
    try {
      const status = await this.app.api.get('/api/status');
      
      const container = document.getElementById('progress-container');
      const fill = document.getElementById('progress-fill');
      const label = document.getElementById('progress-label');

      if (!container) {
        if (this.pollInterval) clearInterval(this.pollInterval);
        return; // Left page
      }

      if (status.status === 'processing') {
        container.classList.add('active');
        const pct = status.total > 0 ? Math.round((status.processed / status.total) * 100) : 0;
        fill.style.width = `${pct}%`;
        label.textContent = `Processing: ${status.processed} / ${status.total} (${pct}%)`;
      } else if (status.status === 'completed' && status.total > 0) {
        container.classList.add('active');
        fill.style.width = '100%';
        fill.style.background = 'var(--color-success)';
        label.textContent = `Completed ${status.total} records!`;
        if (this.pollInterval) {
          clearInterval(this.pollInterval);
          this.app.showToast('Processing Complete', 'success');
        }
      } else {
        container.classList.remove('active');
      }
    } catch (e) {
      console.error('Failed to get status', e);
    }
  }
}
