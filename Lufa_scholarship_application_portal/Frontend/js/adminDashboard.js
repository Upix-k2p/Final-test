// js/adminDashboard.js
import { supabase } from './supabaseClient.js';
// Use global libraries loaded via script tags in the HTML (no bundler assumed)
// `jspdf` is available as `window.jspdf?.jsPDF` or `window.jsPDF` depending on the build.
// `Chart` is available as `window.Chart` when loaded from CDN.
// `jspdf-autotable` attaches itself to the global jspdf when included via a script tag.
const jsPDFCtor = (typeof window !== 'undefined' && (window.jspdf && window.jspdf.jsPDF)) || (typeof window !== 'undefined' && window.jsPDF) || null;
const ChartGlobal = (typeof window !== 'undefined' && window.Chart) || null;

document.addEventListener('DOMContentLoaded', async () => {
  const tableBody = document.getElementById('applicationsTableBody');
  const llgFilter = document.getElementById('llgFilter');
  const exportBtn = document.getElementById('exportPDF');

  let allApplications = [];

  // Load applications via server-side admin API (api/admin-api)
  async function loadApplications(filterLLG = '') {
    try {
      // Fetch from server-side JS endpoint (deployed under `api/admin-api`)
      let data = [];
      try {
        const resp = await fetch('/api/admin-api?op=list');
        const json = await resp.json();
        if (!resp.ok) throw new Error(json.error || JSON.stringify(json));
        data = json.data || [];
      } catch (err) {
        console.error('Error fetching applications from /api/admin-api', err);
        data = [];
      }

      // Local direct Supabase fallback removed for production safety.
      // If you need a local-only direct query during development, enable it explicitly elsewhere.
      allApplications = filterLLG ? data.filter(a => a.llg === filterLLG) : data;
      renderTable(allApplications);
      renderCharts(allApplications);
    } catch (err) {
      console.error('Error fetching applications:', err);
    }
  }

  // Render table
  function renderTable(applications) {
    if (!tableBody) return;
    tableBody.innerHTML = '';
    applications.forEach(app => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${app.first_name} ${app.surname}</td>
        <td>${app.llg}</td>
        <td>${app.Institution}</td>
        <td>${app.status || 'Pending'}</td>
        <td>
          <button class="btn btn-success btn-sm approveBtn" data-id="${app.id}">Accept</button>
          <button class="btn btn-danger btn-sm rejectBtn" data-id="${app.id}">Reject</button>
        </td>
      `;
      tableBody.appendChild(row);
    });
    attachActionListeners();
  }

  // Attach accept/reject listeners
  function attachActionListeners() {
    document.querySelectorAll('.approveBtn').forEach(btn => {
      btn.onclick = async () => updateStatus(btn.dataset.id, 'Accepted');
    });
    document.querySelectorAll('.rejectBtn').forEach(btn => {
      btn.onclick = async () => updateStatus(btn.dataset.id, 'Rejected');
    });
  }

  // Update application status
  async function updateStatus(id, status) {
    try {
      // Call server-side admin API to update status
      const res = await fetch('/api/admin-api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'update', id, status })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return alert('Error updating status: ' + (json.error || JSON.stringify(json)));
      // Refresh
      loadApplications(llgFilter.value);
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  }

  // Live count polling
  const countEl = document.getElementById('applicationCount');
  async function updateLiveCount() {
    try {
      const res = await fetch('/api/admin-api?op=count');
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return;
      const count = json.count || 0;
      if (countEl) countEl.textContent = String(count);
    } catch (e) { /* ignore */ }
  }

  // Replace polling with Supabase Realtime subscription for low-latency updates
  let channel = null;
  if (supabase && typeof supabase.channel === 'function') {
    try {
      channel = supabase.channel('public:applications')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'applications' }, (payload) => {
          const newApp = payload.new;
          // keep newest first
          allApplications.unshift(newApp);
          renderTable(allApplications);
          renderCharts(allApplications);
          if (countEl) countEl.textContent = String(allApplications.length);
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'applications' }, (payload) => {
          const updated = payload.new;
          const idx = allApplications.findIndex(a => a.id === updated.id);
          if (idx !== -1) allApplications[idx] = updated;
          else allApplications.unshift(updated);
          renderTable(allApplications);
          renderCharts(allApplications);
          if (countEl) countEl.textContent = String(allApplications.length);
        })
        .subscribe();
    } catch (e) {
      console.warn('Realtime subscription failed, falling back to periodic count updates', e);
      setInterval(updateLiveCount, 10000);
      updateLiveCount();
    }
  } else {
    // If realtime API isn't available, fall back to polling
    setInterval(updateLiveCount, 10000);
    updateLiveCount();
  }

  // Cleanup subscription on unload
  window.addEventListener('beforeunload', () => {
    try {
      if (channel) {
        if (typeof supabase.removeChannel === 'function') supabase.removeChannel(channel);
        else if (channel.unsubscribe) channel.unsubscribe();
      }
    } catch (e) { /* ignore */ }
  });

  // Filter by LLG
  if (llgFilter) {
    llgFilter.addEventListener('change', () => {
      loadApplications(llgFilter.value);
    });
  }

  // Export PDF
  if (exportBtn) {
    exportBtn.addEventListener('click', () => exportPDF(allApplications));
  }

  function exportPDF(applications) {
    const DocCtor = jsPDFCtor;
    if (!DocCtor) return alert('PDF library not available');
    const doc = new DocCtor();
    doc.text('Applications Report', 14, 16);
    const tableData = applications.map(a => [
      a.first_name + ' ' + a.surname,
      a.llg,
      a.Institution,
      a.status || 'Pending',
    ]);
    doc.autoTable({
      head: [['Name', 'LLG', 'Institution', 'Status']],
      body: tableData,
      startY: 20,
    });
    doc.save('applications_report.pdf');
  }

  // Charts
  let chartInstance = null;
  function renderCharts(applications) {
    const ctx = document.getElementById('applicationsChart')?.getContext('2d');
    if (!ctx) return;
    const llgCounts = {};
    applications.forEach(a => {
      llgCounts[a.llg] = (llgCounts[a.llg] || 0) + 1;
    });
    const labels = Object.keys(llgCounts);
    const data = Object.values(llgCounts);
    if (chartInstance) chartInstance.destroy();
    if (!ChartGlobal) return;
    chartInstance = new ChartGlobal(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Applications by LLG',
            data,
            backgroundColor: 'rgba(54, 162, 235, 0.6)',
          },
        ],
      },
      options: { responsive: true },
    });
  }

  // Initial load
  loadApplications();
});
