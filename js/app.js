/* ==========================================================================
   SI-USUL UPTD Puskesmas Tanjung Puri, Kabupaten Sintang
   Main Application Controller (SPA, Guided Forms, Animations, Admin Pricing)
   ========================================================================== */

(() => {
  const state = {
    user: null,
    view: 'dashboard',
    editingProposalId: null,
    filters: {
      kelompok: 'ALL', // ALL | BARJAS | MODAL
      status: 'ALL',
      poli: 'ALL',
      prioritas: 'ALL',
      search: ''
    },
    exportFilters: {
      kelompok: 'ALL',
      status: 'ALL',
      poli: 'ALL'
    },
    charts: {}
  };

  // =========================================================================
  // UTILITIES: HTML ESCAPE, FORMATTING, SOUND CHIME, RIPPLE, TOAST & OVERLAY
  // =========================================================================
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtRp(val) {
    return 'Rp ' + Number(val || 0).toLocaleString('id-ID');
  }

  function fmtRelativeTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60) return 'Baru saja';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} menit lalu`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} jam lalu`;
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // Subtle modern healthcare chime via Web Audio API (no external audio file needed)
  function playChime(type = 'success') {
    const settings = window.DataService.getSettings();
    if (settings.soundEffects === false) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes =
        type === 'error'
          ? [330, 260]
          : type === 'warning'
            ? [440, 392]
            : [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.24);
      });
    } catch (_) {}
  }

  function fireConfetti() {
    if (typeof window.confetti === 'function') {
      window.confetti({
        particleCount: 55,
        spread: 68,
        origin: { y: 0.72 },
        colors: ['#0D9488', '#10B981', '#4F46E5', '#2DD4BF']
      });
    }
  }

  function showToast(type, title, message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const iconName =
      type === 'success' ? 'check-circle-2' :
      type === 'error' ? 'x-circle' :
      type === 'warning' ? 'alert-triangle' : 'info';

    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `
      <div class="toast-icon"><i data-lucide="${iconName}" width="19" height="19"></i></div>
      <div class="toast-body">
        <strong>${esc(title)}</strong>
        <p>${esc(message)}</p>
      </div>
      <div class="toast-progress"></div>
    `;
    container.appendChild(el);
    refreshIcons();
    playChime(type);

    const bell = document.getElementById('topbar-bell-icon');
    if (bell) {
      bell.classList.remove('bell-shake');
      void bell.offsetWidth;
      bell.classList.add('bell-shake');
    }

    setTimeout(() => {
      el.classList.add('removing');
      setTimeout(() => el.remove(), 250);
    }, 4000);
  }

  function showActionSuccess(title, desc, celebrate = false) {
    const ov = document.getElementById('action-overlay');
    const titleEl = document.getElementById('action-overlay-title');
    const descEl = document.getElementById('action-overlay-desc');
    if (!ov) return;
    titleEl.textContent = title;
    descEl.textContent = desc;
    ov.classList.remove('hidden');
    refreshIcons();
    if (celebrate) fireConfetti();
    setTimeout(() => ov.classList.add('hidden'), 1450);
  }

  // Global Ripple Effect on Buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn, .demo-chip');
    if (!btn || btn.disabled) return;
    const rect = btn.getBoundingClientRect();
    const dot = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    dot.className = 'ripple-dot';
    dot.style.width = dot.style.height = size + 'px';
    dot.style.left = (e.clientX - rect.left - size / 2) + 'px';
    dot.style.top = (e.clientY - rect.top - size / 2) + 'px';
    btn.appendChild(dot);
    setTimeout(() => dot.remove(), 600);
  });

  // Animated Number Counter for KPI
  function animateCounters() {
    document.querySelectorAll('[data-count-to]').forEach((el) => {
      const target = Number(el.dataset.countTo || 0);
      const isCurrency = el.dataset.countCurrency === 'true';
      const duration = 520;
      const start = performance.now();
      function frame(now) {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = Math.round(target * eased);
        el.textContent = isCurrency ? fmtRp(cur) : cur.toLocaleString('id-ID');
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  // =========================================================================
  // ROLE-SCOPED DATA HELPERS
  // =========================================================================
  function isAdmin() {
    return state.user && state.user.role === 'admin';
  }

  function getVisibleProposals() {
    const all = window.DataService.getProposals();
    if (isAdmin()) return all;
    return all.filter(
      (p) => p.username === state.user.username || p.poli === state.user.poli
    );
  }

  function getUserNotifications() {
    const all = window.DataService.getNotifications();
    if (!state.user) return [];
    if (isAdmin()) {
      return all.filter((n) => n.targetRole === 'admin' || n.targetRole === 'all' || n.targetUser === state.user.username);
    }
    return all.filter((n) => n.targetUser === state.user.username || n.targetRole === 'all');
  }

  function applyBranding() {
    const settings = window.DataService.getSettings();
    const logoSrc = settings.customLogoDataUrl || './assets/logo-puskesmas.svg';
    document.querySelectorAll('.js-brand-logo').forEach((img) => {
      img.src = logoSrc;
    });
    document.querySelectorAll('.js-tahun-anggaran').forEach((el) => {
      el.textContent = settings.tahunAnggaran || '2026';
    });

    const syncPill = document.getElementById('sync-status-pill');
    const syncText = document.getElementById('sync-status-text');
    if (syncPill && syncText) {
      if (window.DataService.isCloudConnected()) {
        syncPill.classList.add('online');
        syncText.textContent = 'Terhubung Google Sheets';
      } else {
        syncPill.classList.remove('online');
        syncText.textContent = 'Mode Lokal (Siap Konek Sheet)';
      }
    }
  }

  function updateBadges() {
    const list = getVisibleProposals();
    const notifs = getUserNotifications();
    const unread = notifs.filter((n) => !n.read).length;

    const totalBadge = document.getElementById('badge-total-usulan');
    if (totalBadge) totalBadge.textContent = list.length;

    ['badge-notif-sidebar', 'topbar-notif-badge', 'bnav-notif-badge'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (unread > 0) {
        el.textContent = unread > 99 ? '99+' : unread;
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });

    const unpricedBadge = document.getElementById('badge-unpriced');
    if (unpricedBadge && isAdmin()) {
      const unpriced = list.filter((p) => Number(p.hargaSatuan || 0) <= 0 && p.status !== 'Ditolak').length;
      if (unpriced > 0) {
        unpricedBadge.textContent = unpriced;
        unpricedBadge.classList.remove('hidden');
      } else {
        unpricedBadge.classList.add('hidden');
      }
    }
  }

  // =========================================================================
  // AUTH & NAVIGATION
  // =========================================================================
  function enterApp(user) {
    state.user = user;
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');

    const initials = (user.poli || user.nama || 'U')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();

    const avatarEl = document.getElementById('sidebar-avatar');
    avatarEl.textContent = initials;
    avatarEl.classList.toggle('admin-avatar', isAdmin());

    document.getElementById('sidebar-user-name').textContent = isAdmin() ? user.nama : user.poli;
    const roleEl = document.getElementById('sidebar-user-role');
    roleEl.textContent = isAdmin() ? 'Admin Pengadaan' : `Unit • ${user.username}`;
    roleEl.classList.toggle('admin', isAdmin());

    const adminNav = document.getElementById('admin-nav-section');
    adminNav.classList.toggle('hidden', !isAdmin());

    applyBranding();
    updateBadges();
    navigate('dashboard');
  }

  function closeMobileDrawer() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  }

  function navigate(viewName) {
    if (['pricing', 'users', 'settings'].includes(viewName) && !isAdmin()) {
      showToast('warning', 'Akses Dibatasi', 'Halaman ini hanya tersedia untuk Admin Pengadaan.');
      return;
    }

    state.view = viewName;
    if (viewName !== 'form') {
      state.editingProposalId = null;
    }
    closeMobileDrawer();

    // Active nav highlight (Sidebar + Android Bottom Nav)
    document.querySelectorAll('.nav-item[data-view], .bnav-btn[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    const settings = window.DataService.getSettings();
    const titles = {
      dashboard: ['Dashboard Usulan', `${settings.namaPuskesmas} • TA ${settings.tahunAnggaran}`],
      form: [state.editingProposalId ? 'Edit Usulan Pengadaan' : 'Buat Usulan Baru', 'Lengkapi formulir sesuai petunjuk pengisian di setiap kolom'],
      usulan: ['Daftar Usulan Terkelompok', 'Kelompok Belanja Barang & Jasa (Barjas) dan Belanja Modal'],
      pricing: ['Input Harga & Verifikasi (Admin)', 'Tetapkan harga satuan referensi & status persetujuan usulan poli'],
      export: ['Export Dokumen Resmi', 'Download laporan rapi format Excel (.xlsx) dan PDF ber-Kop Surat'],
      notifikasi: ['Pusat Notifikasi & Aktivitas', 'Pantau setiap pembaruan usulan secara real-time'],
      users: ['Manajemen Akun Poli & Admin', 'Kelola akses login setiap poli/unit di Puskesmas Tanjung Puri'],
      settings: ['Google Sheets & Automasi', 'Koneksi database cloud, Kop Surat, logo, dan notifikasi otomatis']
    };

    const [t, sub] = titles[viewName] || ['SI-USUL PTP', settings.namaPuskesmas];
    document.getElementById('topbar-title').textContent = t;
    document.getElementById('topbar-subtitle').textContent = sub;

    // Destroy existing charts before re-rendering
    Object.values(state.charts).forEach((ch) => {
      try { ch.destroy(); } catch (_) {}
    });
    state.charts = {};

    const container = document.getElementById('view-container');
    container.innerHTML = '';

    if (viewName === 'dashboard') renderDashboard(container);
    else if (viewName === 'form') renderProposalForm(container);
    else if (viewName === 'usulan') renderProposalsList(container, false);
    else if (viewName === 'pricing') renderProposalsList(container, true);
    else if (viewName === 'export') renderExportView(container);
    else if (viewName === 'notifikasi') renderNotificationsView(container);
    else if (viewName === 'users') renderUsersView(container);
    else if (viewName === 'settings') renderSettingsView(container);

    refreshIcons();
    updateBadges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // VIEW 1: DASHBOARD
  // =========================================================================
  function renderDashboard(container) {
    const list = getVisibleProposals();
    const barjas = list.filter((p) => p.kelompok === 'BARJAS');
    const modal = list.filter((p) => p.kelompok === 'MODAL');
    const approved = list.filter((p) => p.status === 'Disetujui');
    const pending = list.filter((p) => p.status === 'Menunggu' || p.status === 'Revisi');
    const unpriced = list.filter((p) => Number(p.hargaSatuan || 0) <= 0 && p.status !== 'Ditolak');

    const totalBarjasRp = barjas.reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);
    const totalModalRp = modal.reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);
    const grandTotalRp = totalBarjasRp + totalModalRp;

    const hour = new Date().getHours();
    const greet = hour < 11 ? 'Selamat Pagi' : hour < 15 ? 'Selamat Siang' : hour < 18 ? 'Selamat Sore' : 'Selamat Malam';

    container.innerHTML = `
      <div class="animate-view">
        <!-- Hero Welcome Banner -->
        <section class="hero-banner">
          <div class="hero-banner-content">
            <span class="hero-chip">
              <i data-lucide="hospital" width="14" height="14"></i>
              ${isAdmin() ? 'Dashboard Administrator Pengadaan' : 'Unit Pengusul: ' + esc(state.user.poli)}
            </span>
            <h2>${greet}, ${esc(isAdmin() ? state.user.nama : state.user.poli)}!</h2>
            <p>${isAdmin()
              ? `Ada <strong>${unpriced.length} usulan</strong> yang belum diinput harga satuan dan <strong>${pending.length} usulan</strong> menunggu verifikasi. Semua data terkelompok otomatis Barjas &amp; Modal.`
              : `Ajukan kebutuhan alat kesehatan, BMHP, maupun belanja modal unit Anda dengan mudah. Cukup isi item barang — harga satuan akan diinput oleh Admin Pengadaan.`
            }</p>
          </div>
          <div class="hero-actions">
            <button type="button" class="btn btn-hero-white" data-goto="form">
              <i data-lucide="plus-circle" width="18" height="18"></i>
              <span>Buat Usulan Baru</span>
            </button>
            ${isAdmin() ? `
              <button type="button" class="btn btn-hero-glass" data-goto="pricing">
                <i data-lucide="badge-dollar-sign" width="18" height="18"></i>
                <span>Input Harga (${unpriced.length})</span>
              </button>
            ` : `
              <button type="button" class="btn btn-hero-glass" data-goto="export">
                <i data-lucide="file-down" width="18" height="18"></i>
                <span>Download PDF / Excel</span>
              </button>
            `}
          </div>
        </section>

        <!-- Primary KPI Cards -->
        <section class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Total Usulan Item</span>
              <div class="kpi-icon teal"><i data-lucide="clipboard-list" width="21" height="21"></i></div>
            </div>
            <div class="kpi-value" data-count-to="${list.length}">0</div>
            <div class="kpi-sub"><span>${approved.length} disetujui • ${pending.length} diproses</span></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Belanja Barang &amp; Jasa</span>
              <div class="kpi-icon barjas"><i data-lucide="package" width="21" height="21"></i></div>
            </div>
            <div class="kpi-value" data-count-to="${barjas.length}">0</div>
            <div class="kpi-sub">${isAdmin() ? `Estimasi: <strong>${fmtRp(totalBarjasRp)}</strong>` : 'BMHP, Obat, ATK, Pemeliharaan'}</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Belanja Modal</span>
              <div class="kpi-icon modal"><i data-lucide="stethoscope" width="21" height="21"></i></div>
            </div>
            <div class="kpi-value" data-count-to="${modal.length}">0</div>
            <div class="kpi-sub">${isAdmin() ? `Estimasi: <strong>${fmtRp(totalModalRp)}</strong>` : 'Alkes, Komputer, Meubelair, Aset'}</div>
          </div>

          ${isAdmin() ? `
            <div class="kpi-card">
              <div class="kpi-top">
                <span class="kpi-label">Total Estimasi Anggaran</span>
                <div class="kpi-icon emerald"><i data-lucide="wallet" width="21" height="21"></i></div>
              </div>
              <div class="kpi-value currency" data-count-to="${grandTotalRp}" data-count-currency="true">Rp 0</div>
              <div class="kpi-sub"><span>${unpriced.length} item belum ada harga</span></div>
            </div>
          ` : `
            <div class="kpi-card">
              <div class="kpi-top">
                <span class="kpi-label">Usulan Disetujui</span>
                <div class="kpi-icon emerald"><i data-lucide="check-circle-2" width="21" height="21"></i></div>
              </div>
              <div class="kpi-value" data-count-to="${approved.length}">0</div>
              <div class="kpi-sub"><span>${pending.length} menunggu verifikasi admin</span></div>
            </div>
          `}
        </section>

        <!-- Charts Section -->
        <section class="dashboard-charts-grid">
          <div class="card">
            <div class="card-header">
              <div>
                <h3><i data-lucide="pie-chart" width="18" height="18" style="color:#0D9488;"></i> Proporsi Barjas vs Modal</h3>
                <p>Pengelompokan otomatis berdasarkan jenis belanja</p>
              </div>
            </div>
            <div class="card-body">
              <div class="chart-wrap"><canvas id="chart-kelompok"></canvas></div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3><i data-lucide="bar-chart-3" width="18" height="18" style="color:#4F46E5;"></i> ${isAdmin() ? 'Sebaran Usulan per Poli / Unit' : 'Status Verifikasi Usulan Unit'}</h3>
                <p>${isAdmin() ? 'Jumlah item Barjas & Modal yang diusulkan masing-masing poli' : 'Pantau progres tindak lanjut dari Admin Pengadaan'}</p>
              </div>
            </div>
            <div class="card-body">
              <div class="chart-wrap"><canvas id="chart-breakdown"></canvas></div>
            </div>
          </div>
        </section>

        <!-- Recent Proposals -->
        <section class="card">
          <div class="card-header">
            <div>
              <h3><i data-lucide="clock" width="18" height="18" style="color:#0D9488;"></i> Usulan Terbaru</h3>
              <p>5 usulan terakhir yang masuk ke sistem</p>
            </div>
            <button type="button" class="btn btn-soft btn-sm" data-goto="usulan">
              <span>Lihat Semua</span>
              <i data-lucide="arrow-right" width="15" height="15"></i>
            </button>
          </div>
          <div class="card-body" style="padding:0;">
            ${list.length ? renderCompactRecentList(list.slice(0, 5)) : `
              <div class="empty-state">
                <div class="empty-state-icon"><i data-lucide="inbox" width="30" height="30"></i></div>
                <h4>Belum Ada Usulan</h4>
                <p>Mulai ajukan kebutuhan barang/jasa atau belanja modal unit Anda sekarang.</p>
                <button type="button" class="btn btn-primary" data-goto="form">Buat Usulan Pertama</button>
              </div>
            `}
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.goto));
    });

    animateCounters();
    renderDashboardCharts(list);
  }

  function renderCompactRecentList(items) {
    return `
      <div style="display:grid;">
        ${items.map((p) => {
          const isModal = p.kelompok === 'MODAL';
          const badgeStatus = getStatusBadgeHtml(p.status);
          return `
            <div style="padding:14px 20px;border-bottom:1px solid #E2E8F0;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div style="min-width:0;flex:1;">
                <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:3px;">
                  <span class="item-code">${esc(p.nomorUsulan)}</span>
                  <span class="badge ${isModal ? 'badge-modal' : 'badge-barjas'}">${isModal ? 'Belanja Modal' : 'Barang & Jasa'}</span>
                  <span style="font-size:0.75rem;color:#64748B;">${esc(p.poli)}</span>
                </div>
                <strong style="font-size:0.92rem;display:block;">${esc(p.namaBarang)}</strong>
                <span style="font-size:0.78rem;color:#64748B;">Volume: <strong>${p.volume} ${esc(p.satuan)}</strong> • ${esc(p.waktuDibutuhkan)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                ${isAdmin() ? (
                  Number(p.hargaSatuan || 0) > 0
                    ? `<span class="price-filled">${fmtRp(Number(p.volume) * Number(p.hargaSatuan))}</span>`
                    : `<span class="price-pending-tag">Belum ada harga</span>`
                ) : ''}
                ${badgeStatus}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderDashboardCharts(list) {
    if (typeof window.Chart === 'undefined') return;
    const barjasCount = list.filter((p) => p.kelompok === 'BARJAS').length;
    const modalCount = list.filter((p) => p.kelompok === 'MODAL').length;

    const ctx1 = document.getElementById('chart-kelompok');
    if (ctx1) {
      state.charts.kelompok = new window.Chart(ctx1, {
        type: 'doughnut',
        data: {
          labels: ['Belanja Barang & Jasa (Barjas)', 'Belanja Modal'],
          datasets: [{
            data: [barjasCount, modalCount],
            backgroundColor: ['#0891B2', '#4F46E5'],
            hoverBackgroundColor: ['#0E7490', '#4338CA'],
            borderWidth: 3,
            borderColor: '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: { position: 'bottom', labels: { font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' }, padding: 14 } }
          }
        }
      });
    }

    const ctx2 = document.getElementById('chart-breakdown');
    if (ctx2) {
      if (isAdmin()) {
        const map = {};
        list.forEach((p) => {
          const k = p.poli || 'Lainnya';
          if (!map[k]) map[k] = { barjas: 0, modal: 0 };
          if (p.kelompok === 'MODAL') map[k].modal++;
          else map[k].barjas++;
        });
        const labels = Object.keys(map);
        state.charts.breakdown = new window.Chart(ctx2, {
          type: 'bar',
          data: {
            labels: labels.length ? labels : ['Belum ada data'],
            datasets: [
              { label: 'Barjas', data: labels.map((l) => map[l].barjas), backgroundColor: '#0D9488', borderRadius: 7 },
              { label: 'Modal', data: labels.map((l) => map[l].modal), backgroundColor: '#4F46E5', borderRadius: 7 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { beginAtZero: true, ticks: { stepSize: 1 } },
              x: { grid: { display: false } }
            },
            plugins: {
              legend: { position: 'bottom', labels: { font: { family: 'Plus Jakarta Sans', size: 12 } } }
            }
          }
        });
      } else {
        const statuses = ['Menunggu', 'Disetujui', 'Revisi', 'Ditolak'];
        const counts = statuses.map((s) => list.filter((p) => p.status === s).length);
        state.charts.breakdown = new window.Chart(ctx2, {
          type: 'bar',
          data: {
            labels: statuses,
            datasets: [{
              label: 'Jumlah Usulan',
              data: counts,
              backgroundColor: ['#F59E0B', '#10B981', '#3B82F6', '#EF4444'],
              borderRadius: 9
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { beginAtZero: true, ticks: { stepSize: 1 } },
              x: { grid: { display: false } }
            },
            plugins: { legend: { display: false } }
          }
        });
      }
    }
  }

  // =========================================================================
  // VIEW 2: GUIDED PROPOSAL FORM (PETUNJUK DI SETIAP FIELD, TANPA HARGA UNTUK POLI)
  // =========================================================================
  function renderProposalForm(container) {
    const cfg = window.SIUSUL_CONFIG;
    const existing = state.editingProposalId
      ? window.DataService.getProposals().find((p) => p.id === state.editingProposalId)
      : null;

    const initKelompok = existing ? existing.kelompok : 'BARJAS';
    const users = window.DataService.getUsers();
    const poliOptions = [...new Set(users.filter((u) => u.role === 'poli').map((u) => u.poli))];

    container.innerHTML = `
      <div class="animate-view" style="max-width:920px;margin:0 auto;">
        ${!isAdmin() ? `
          <div class="no-price-banner">
            <div class="banner-icon"><i data-lucide="shield-check" width="19" height="19"></i></div>
            <div>
              <strong>Poli / Unit Tidak Perlu Mengisi Harga Barang</strong>
              <span>Anda cukup mengusulkan item barang, spesifikasi teknis, jumlah, dan alasan kebutuhan. <strong>Harga satuan referensi (e-Katalog/SSH)</strong> akan diinput &amp; diverifikasi oleh Admin Pengadaan.</span>
            </div>
          </div>
        ` : ''}

        <div class="card">
          <div class="card-header">
            <div>
              <h3>
                <i data-lucide="${existing ? 'edit-3' : 'file-plus-2'}" width="19" height="19" style="color:#0D9488;"></i>
                ${existing ? `Edit Usulan (${esc(existing.nomorUsulan)})` : 'Formulir Usulan Pengadaan Barang & Jasa'}
              </h3>
              <p>Ikuti petunjuk pengisian di bawah setiap kolom agar usulan cepat diverifikasi Admin.</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-cancel-form">
              <i data-lucide="arrow-left" width="15" height="15"></i>
              <span>Kembali</span>
            </button>
          </div>

          <form id="proposal-form" class="card-body" novalidate>
            <!-- STEP 1: KELOMPOK BELANJA (BARJAS vs MODAL) -->
            <div class="form-group full" style="margin-bottom:20px;">
              <div class="field-label-row">
                <label class="field-label">1. Pilih Kelompok Belanja <span class="req-star">*</span></label>
                <span class="field-tip-btn"><i data-lucide="help-circle" width="13" height="13"></i> Wajib Dipilih</span>
              </div>
              <div class="kelompok-selector" id="kelompok-selector">
                <label class="kelompok-option ${initKelompok === 'BARJAS' ? 'selected-barjas' : ''}" data-kelompok="BARJAS">
                  <input type="radio" name="kelompok" value="BARJAS" ${initKelompok === 'BARJAS' ? 'checked' : ''} />
                  <div class="kelompok-icon-box barjas"><i data-lucide="package" width="22" height="22"></i></div>
                  <div>
                    <h4 style="color:#0E7490;">Belanja Barang &amp; Jasa (Barjas)</h4>
                    <p>${esc(cfg.KELOMPOK.BARJAS.description)}</p>
                  </div>
                </label>

                <label class="kelompok-option ${initKelompok === 'MODAL' ? 'selected-modal' : ''}" data-kelompok="MODAL">
                  <input type="radio" name="kelompok" value="MODAL" ${initKelompok === 'MODAL' ? 'checked' : ''} />
                  <div class="kelompok-icon-box modal"><i data-lucide="stethoscope" width="22" height="22"></i></div>
                  <div>
                    <h4 style="color:#4338CA;">Belanja Modal</h4>
                    <p>${esc(cfg.KELOMPOK.MODAL.description)}</p>
                  </div>
                </label>
              </div>
              <div class="field-help">
                <i data-lucide="lightbulb" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                <span><strong>Petunjuk:</strong> Pilih <strong>Barjas</strong> untuk barang habis pakai/jasa (&lt;1 tahun), atau pilih <strong>Modal</strong> untuk pengadaan alat/aset tahan lama (&gt;1 tahun) seperti alkes, komputer, AC, dan meubelair.</span>
              </div>
            </div>

            <div class="form-grid">
              <!-- UNIT / POLI (Auto for Poli, Selectable for Admin) -->
              <div class="form-group">
                <div class="field-label-row">
                  <label for="f-poli" class="field-label">2. Poli / Unit Pengusul <span class="req-star">*</span></label>
                </div>
                ${isAdmin() ? `
                  <select id="f-poli" class="form-select" required>
                    ${poliOptions.map((po) => `<option value="${esc(po)}" ${existing && existing.poli === po ? 'selected' : ''}>${esc(po)}</option>`).join('')}
                    <option value="Tim Pengadaan / Tata Usaha" ${existing && existing.poli === 'Tim Pengadaan / Tata Usaha' ? 'selected' : ''}>Tim Pengadaan / Tata Usaha</option>
                  </select>
                ` : `
                  <input type="text" id="f-poli" class="form-control" value="${esc(state.user.poli)}" readonly style="background:#F1F5F9;font-weight:700;color:#0F766E;" />
                `}
                <div class="field-help">
                  <i data-lucide="info" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> ${isAdmin() ? 'Pilih unit/poli penerima barang yang diusulkan.' : 'Terisi otomatis sesuai akun login Poli Anda.'}</span>
                </div>
              </div>

              <!-- SUB-KATEGORI (Dynamic by Barjas/Modal) -->
              <div class="form-group">
                <div class="field-label-row">
                  <label for="f-subkategori" class="field-label">3. Sub-Kategori Belanja <span class="req-star">*</span></label>
                </div>
                <select id="f-subkategori" class="form-select" required></select>
                <div class="field-help">
                  <i data-lucide="info" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Daftar sub-kategori menyesuaikan pilihan Kelompok Belanja (Barjas/Modal) di atas.</span>
                </div>
                <span class="field-error">Silakan pilih sub-kategori barang/jasa.</span>
              </div>

              <!-- NAMA BARANG / JASA -->
              <div class="form-group full">
                <div class="field-label-row">
                  <label for="f-nama" class="field-label">4. Nama Barang / Jasa yang Diusulkan <span class="req-star">*</span></label>
                </div>
                <input type="text" id="f-nama" class="form-control" value="${esc(existing ? existing.namaBarang : '')}" required />
                <div class="field-help" id="help-nama-barang">
                  <i data-lucide="sparkles" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Tulis nama barang/jasa secara jelas &amp; spesifik (termasuk ukuran/tipe utama). <em id="ex-nama-text"></em></span>
                </div>
                <span class="field-error">Nama barang/jasa wajib diisi minimal 3 karakter.</span>
              </div>

              <!-- SPESIFIKASI TEKNIS -->
              <div class="form-group full">
                <div class="field-label-row">
                  <label for="f-spek" class="field-label">5. Spesifikasi Teknis &amp; Merk Referensi <span class="req-star">*</span></label>
                </div>
                <textarea id="f-spek" class="form-textarea" required>${esc(existing ? existing.spesifikasi : '')}</textarea>
                <div class="field-help" id="help-spek-barang">
                  <i data-lucide="clipboard-check" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Cantumkan detail mutu, bahan, ukuran, izin edar (AKD/AKL), garansi, atau merk referensi agar Admin mudah mencari harga e-Katalog. <em id="ex-spek-text"></em></span>
                </div>
                <span class="field-error">Spesifikasi teknis wajib diisi agar pengadaan tidak salah beli.</span>
              </div>

              <!-- VOLUME -->
              <div class="form-group">
                <div class="field-label-row">
                  <label for="f-volume" class="field-label">6. Jumlah / Volume Kebutuhan <span class="req-star">*</span></label>
                </div>
                <input type="number" id="f-volume" class="form-control" min="1" step="1" placeholder="Contoh: 10" value="${existing ? existing.volume : ''}" required />
                <div class="field-help">
                  <i data-lucide="hash" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Masukkan angka bulat positif sesuai total kebutuhan riil poli Anda (misal: 2, 10, 50).</span>
                </div>
                <span class="field-error">Jumlah/volume wajib berupa angka minimal 1.</span>
              </div>

              <!-- SATUAN -->
              <div class="form-group">
                <div class="field-label-row">
                  <label for="f-satuan" class="field-label">7. Satuan Barang <span class="req-star">*</span></label>
                </div>
                <select id="f-satuan" class="form-select" required>
                  <option value="">-- Pilih Satuan --</option>
                  ${cfg.SATUAN_LIST.map((s) => `<option value="${esc(s)}" ${existing && existing.satuan === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                </select>
                <div class="field-help">
                  <i data-lucide="ruler" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Pilih satuan kemasan/unit yang sesuai (misal: <strong>Unit</strong> untuk alkes, <strong>Box</strong> untuk sarung tangan, <strong>Rim</strong> untuk kertas).</span>
                </div>
                <span class="field-error">Silakan pilih satuan barang.</span>
              </div>

              <!-- PRIORITAS / URGENSI -->
              <div class="form-group">
                <div class="field-label-row">
                  <label for="f-prioritas" class="field-label">8. Tingkat Prioritas / Urgensi <span class="req-star">*</span></label>
                </div>
                <select id="f-prioritas" class="form-select" required>
                  ${cfg.PRIORITAS_LIST.map((pr) => `<option value="${esc(pr.value)}" ${(existing ? existing.prioritas : 'Sedang') === pr.value ? 'selected' : ''}>${esc(pr.label)}</option>`).join('')}
                </select>
                <div class="field-help">
                  <i data-lucide="flame" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Pilih <strong>Tinggi</strong> hanya jika alat rusak/stok kritis yang berdampak langsung ke pasien.</span>
                </div>
              </div>

              <!-- WAKTU DIBUTUHKAN -->
              <div class="form-group">
                <div class="field-label-row">
                  <label for="f-waktu" class="field-label">9. Rencana Waktu Dibutuhkan <span class="req-star">*</span></label>
                </div>
                <select id="f-waktu" class="form-select" required>
                  ${cfg.WAKTU_LIST.map((w) => `<option value="${esc(w)}" ${(existing ? existing.waktuDibutuhkan : cfg.WAKTU_LIST[0]) === w ? 'selected' : ''}>${esc(w)}</option>`).join('')}
                </select>
                <div class="field-help">
                  <i data-lucide="calendar" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Pilih triwulan target barang sudah harus tersedia di poli Anda.</span>
                </div>
              </div>

              <!-- JUSTIFIKASI / ALASAN KEBUTUHAN -->
              <div class="form-group full">
                <div class="field-label-row">
                  <label for="f-justifikasi" class="field-label">10. Justifikasi / Alasan Kebutuhan Pelayanan <span class="req-star">*</span></label>
                </div>
                <textarea id="f-justifikasi" class="form-textarea" placeholder="Jelaskan mengapa barang/jasa ini dibutuhkan untuk pelayanan pasien di Puskesmas Tanjung Puri..." required>${esc(existing ? existing.justifikasi : '')}</textarea>
                <div class="field-help">
                  <i data-lucide="heart-handshake" width="14" height="14" style="flex-shrink:0;margin-top:2px;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Uraikan kondisi saat ini (misal: rata-rata kunjungan pasien, alat lama rusak, atau pemenuhan standar akreditasi Puskesmas).</span>
                </div>
                <span class="field-error">Justifikasi/alasan kebutuhan wajib diisi minimal 10 karakter.</span>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:24px;padding-top:18px;border-top:1px solid #E2E8F0;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" id="btn-reset-form">
                <i data-lucide="rotate-ccw" width="16" height="16"></i>
                <span>Reset Isian</span>
              </button>
              <button type="submit" class="btn btn-primary" id="btn-submit-proposal">
                <i data-lucide="send" width="17" height="17"></i>
                <span>${existing ? 'Simpan Perubahan Usulan' : 'Kirim Usulan Pengadaan'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    // Helper: Update Sub-Kategori & Dynamic Examples when Kelompok changes
    function syncKelompokFields(kelompokVal) {
      const kObj = cfg.KELOMPOK[kelompokVal] || cfg.KELOMPOK.BARJAS;
      const subSel = document.getElementById('f-subkategori');
      const currentVal = existing && existing.kelompok === kelompokVal ? existing.subKategori : '';
      subSel.innerHTML = `<option value="">-- Pilih Sub-Kategori ${kObj.shortLabel} --</option>` +
        kObj.subCategories.map((sc) => `<option value="${esc(sc)}" ${currentVal === sc ? 'selected' : ''}>${esc(sc)}</option>`).join('');

      document.getElementById('f-nama').placeholder = kObj.examples.nama;
      document.getElementById('f-spek').placeholder = kObj.examples.spek;
      document.getElementById('ex-nama-text').textContent = kObj.examples.nama;
      document.getElementById('ex-spek-text').textContent = kObj.examples.spek;

      document.querySelectorAll('.kelompok-option').forEach((card) => {
        card.classList.remove('selected-barjas', 'selected-modal');
        if (card.dataset.kelompok === kelompokVal) {
          card.classList.add(kelompokVal === 'MODAL' ? 'selected-modal' : 'selected-barjas');
        }
      });
    }

    syncKelompokFields(initKelompok);

    document.querySelectorAll('input[name="kelompok"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        syncKelompokFields(e.target.value);
        showToast('info', 'Kelompok Diubah', `Formulir disesuaikan untuk ${e.target.value === 'MODAL' ? 'Belanja Modal' : 'Belanja Barang & Jasa (Barjas)'}.`);
      });
    });

    document.getElementById('btn-cancel-form').addEventListener('click', () => navigate('usulan'));
    document.getElementById('btn-reset-form').addEventListener('click', () => {
      document.getElementById('proposal-form').reset();
      syncKelompokFields('BARJAS');
      showToast('info', 'Formulir Direset', 'Semua isian telah dikembalikan ke awal.');
    });

    // Real-time Validation & Submit
    document.getElementById('proposal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const kelompok = document.querySelector('input[name="kelompok"]:checked')?.value || 'BARJAS';
      const poli = document.getElementById('f-poli').value;
      const subKategori = document.getElementById('f-subkategori').value;
      const namaBarang = document.getElementById('f-nama').value.trim();
      const spesifikasi = document.getElementById('f-spek').value.trim();
      const volume = parseInt(document.getElementById('f-volume').value, 10);
      const satuan = document.getElementById('f-satuan').value;
      const prioritas = document.getElementById('f-prioritas').value;
      const waktuDibutuhkan = document.getElementById('f-waktu').value;
      const justifikasi = document.getElementById('f-justifikasi').value.trim();

      let valid = true;
      function checkField(id, cond) {
        const el = document.getElementById(id);
        const grp = el.closest('.form-group');
        if (!cond) {
          el.classList.add('is-invalid');
          grp.classList.add('has-error');
          valid = false;
        } else {
          el.classList.remove('is-invalid');
          el.classList.add('is-valid');
          grp.classList.remove('has-error');
        }
      }

      checkField('f-subkategori', Boolean(subKategori));
      checkField('f-nama', namaBarang.length >= 3);
      checkField('f-spek', spesifikasi.length >= 5);
      checkField('f-volume', !Number.isNaN(volume) && volume >= 1);
      checkField('f-satuan', Boolean(satuan));
      checkField('f-justifikasi', justifikasi.length >= 10);

      if (!valid) {
        showToast('warning', 'Periksa Isian Formulir', 'Beberapa kolom wajib belum lengkap. Ikuti petunjuk di bawah kolom bertanda merah.');
        return;
      }

      const submitBtn = document.getElementById('btn-submit-proposal');
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i data-lucide="loader-2" width="17" height="17" class="spin"></i><span>Menyimpan Usulan...</span>`;
      refreshIcons();

      try {
        const payload = {
          kelompok, poli, subKategori, namaBarang, spesifikasi,
          volume, satuan, prioritas, waktuDibutuhkan, justifikasi
        };
        if (existing) {
          await window.DataService.updateProposal(existing.id, payload, state.user);
          showActionSuccess('Usulan Diperbarui!', `Perubahan untuk ${existing.nomorUsulan} berhasil disimpan.`, false);
          showToast('success', 'Berhasil Disimpan', `Usulan "${namaBarang}" telah diperbarui.`);
        } else {
          const created = await window.DataService.createProposal(payload, state.user);
          showActionSuccess('Usulan Terkirim!', `Nomor Usulan: ${created.nomorUsulan}. Menunggu input harga & verifikasi Admin.`, true);
          showToast('success', 'Usulan Berhasil Diajukan', `${created.nomorUsulan} masuk kelompok ${kelompok === 'MODAL' ? 'Belanja Modal' : 'Barjas'}.`);
        }
        state.editingProposalId = null;
        setTimeout(() => navigate('usulan'), 900);
      } catch (err) {
        showToast('error', 'Gagal Menyimpan', err.message || 'Terjadi kesalahan saat mengirim usulan.');
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<i data-lucide="send" width="17" height="17"></i><span>Kirim Usulan Pengadaan</span>`;
        refreshIcons();
      }
    });
  }

  // =========================================================================
  // VIEW 3 & 4: DAFTAR USULAN TERKELOMPOK & ADMIN INPUT HARGA
  // =========================================================================
  function getStatusBadgeHtml(status) {
    const map = {
      Menunggu: ['badge-menunggu', 'clock'],
      Disetujui: ['badge-disetujui', 'check-circle-2'],
      Revisi: ['badge-revisi', 'edit-2'],
      Ditolak: ['badge-ditolak', 'x-circle']
    };
    const [cls, icon] = map[status] || ['badge-menunggu', 'clock'];
    return `<span class="badge ${cls}"><i data-lucide="${icon}" width="12" height="12"></i>${esc(status)}</span>`;
  }

  function renderProposalsList(container, pricingMode = false) {
    const allVisible = getVisibleProposals();
    const barjasTotalCount = allVisible.filter((p) => p.kelompok === 'BARJAS').length;
    const modalTotalCount = allVisible.filter((p) => p.kelompok === 'MODAL').length;
    const poliList = [...new Set(allVisible.map((p) => p.poli))].sort();

    let filtered = allVisible.filter((p) => {
      if (state.filters.kelompok !== 'ALL' && p.kelompok !== state.filters.kelompok) return false;
      if (state.filters.status !== 'ALL' && p.status !== state.filters.status) return false;
      if (state.filters.poli !== 'ALL' && p.poli !== state.filters.poli) return false;
      if (state.filters.prioritas !== 'ALL' && p.prioritas !== state.filters.prioritas) return false;
      if (state.filters.search) {
        const q = state.filters.search.toLowerCase();
        const hay = `${p.nomorUsulan} ${p.namaBarang} ${p.spesifikasi} ${p.poli} ${p.subKategori}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // In Pricing Mode (Admin), sort unpriced items to the top!
    if (pricingMode) {
      filtered = [...filtered].sort((a, b) => {
        const aUn = Number(a.hargaSatuan || 0) <= 0 ? 0 : 1;
        const bUn = Number(b.hargaSatuan || 0) <= 0 ? 0 : 1;
        return aUn - bUn;
      });
    }

    const filteredBarjasRp = filtered
      .filter((p) => p.kelompok === 'BARJAS')
      .reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);
    const filteredModalRp = filtered
      .filter((p) => p.kelompok === 'MODAL')
      .reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);

    container.innerHTML = `
      <div class="animate-view">
        ${pricingMode ? `
          <div class="no-price-banner" style="background:linear-gradient(135deg,#EEF2FF,#F0FDFA);border-color:#C7D2FE;">
            <div class="banner-icon" style="background:#4F46E5;"><i data-lucide="badge-dollar-sign" width="19" height="19"></i></div>
            <div>
              <strong>Panel Khusus Admin — Input Harga Satuan &amp; Verifikasi</strong>
              <span>Item yang <strong>belum memiliki harga satuan</strong> ditampilkan paling atas. Klik tombol <strong>"Input Harga"</strong> pada setiap baris untuk menetapkan harga e-Katalog/SSH dan mengubah status persetujuan.</span>
            </div>
          </div>
        ` : ''}

        <!-- Group Tabs & Quick Action -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
          <div class="tab-bar" role="tablist">
            <button type="button" class="tab-btn ${state.filters.kelompok === 'ALL' ? 'active' : ''}" data-tab="ALL">
              Semua <span class="tab-count">${allVisible.length}</span>
            </button>
            <button type="button" class="tab-btn tab-barjas ${state.filters.kelompok === 'BARJAS' ? 'active' : ''}" data-tab="BARJAS">
              <i data-lucide="package" width="15" height="15"></i> Barjas <span class="tab-count">${barjasTotalCount}</span>
            </button>
            <button type="button" class="tab-btn tab-modal ${state.filters.kelompok === 'MODAL' ? 'active' : ''}" data-tab="MODAL">
              <i data-lucide="stethoscope" width="15" height="15"></i> Modal <span class="tab-count">${modalTotalCount}</span>
            </button>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-soft btn-sm" id="btn-quick-export">
              <i data-lucide="file-down" width="15" height="15"></i>
              <span>Export</span>
            </button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-new-from-list">
              <i data-lucide="plus" width="16" height="16"></i>
              <span>Tambah Usulan</span>
            </button>
          </div>
        </div>

        ${isAdmin() ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:16px;">
            <div class="card" style="padding:13px 16px;border-left:4px solid #0891B2;">
              <div style="font-size:0.74rem;font-weight:700;color:#64748B;">ESTIMASI BARJAS (TERFILTER)</div>
              <div style="font-size:1.15rem;font-weight:800;color:#0E7490;margin-top:2px;">${fmtRp(filteredBarjasRp)}</div>
            </div>
            <div class="card" style="padding:13px 16px;border-left:4px solid #4F46E5;">
              <div style="font-size:0.74rem;font-weight:700;color:#64748B;">ESTIMASI BELANJA MODAL (TERFILTER)</div>
              <div style="font-size:1.15rem;font-weight:800;color:#4338CA;margin-top:2px;">${fmtRp(filteredModalRp)}</div>
            </div>
            <div class="card" style="padding:13px 16px;border-left:4px solid #059669;">
              <div style="font-size:0.74rem;font-weight:700;color:#64748B;">TOTAL ANGGARAN (TERFILTER)</div>
              <div style="font-size:1.15rem;font-weight:800;color:#065F46;margin-top:2px;">${fmtRp(filteredBarjasRp + filteredModalRp)}</div>
            </div>
          </div>
        ` : ''}

        <div class="card">
          <div class="card-body">
            <!-- Filters Toolbar -->
            <div class="filter-toolbar">
              <div class="input-icon-wrap search-box">
                <i data-lucide="search" width="17" height="17" class="input-prefix-icon"></i>
                <input type="text" id="filter-search" class="form-control" style="min-height:42px;" placeholder="Cari nama barang, nomor usulan, spesifikasi..." value="${esc(state.filters.search)}" />
              </div>

              ${isAdmin() ? `
                <select id="filter-poli" class="form-select">
                  <option value="ALL">Semua Poli / Unit</option>
                  ${poliList.map((po) => `<option value="${esc(po)}" ${state.filters.poli === po ? 'selected' : ''}>${esc(po)}</option>`).join('')}
                </select>
              ` : ''}

              <select id="filter-status" class="form-select">
                <option value="ALL">Semua Status</option>
                ${window.SIUSUL_CONFIG.STATUS_LIST.map((st) => `<option value="${st}" ${state.filters.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>

              <select id="filter-prio" class="form-select">
                <option value="ALL">Semua Prioritas</option>
                <option value="Tinggi" ${state.filters.prioritas === 'Tinggi' ? 'selected' : ''}>Prioritas Tinggi</option>
                <option value="Sedang" ${state.filters.prioritas === 'Sedang' ? 'selected' : ''}>Prioritas Sedang</option>
                <option value="Normal" ${state.filters.prioritas === 'Normal' ? 'selected' : ''}>Prioritas Normal</option>
              </select>
            </div>

            ${!filtered.length ? `
              <div class="empty-state">
                <div class="empty-state-icon"><i data-lucide="search-x" width="30" height="30"></i></div>
                <h4>Tidak Ada Usulan yang Cocok</h4>
                <p>Coba ubah filter pencarian atau tambahkan usulan baru.</p>
                <button type="button" class="btn btn-primary btn-sm" id="btn-clear-filters">Reset Filter</button>
              </div>
            ` : `
              <!-- DESKTOP TABLE -->
              <div class="table-responsive">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Usulan &amp; Kelompok</th>
                      <th>Item Barang / Jasa &amp; Spesifikasi</th>
                      <th>Volume</th>
                      ${isAdmin() ? '<th>Harga Satuan &amp; Total (Admin)</th>' : ''}
                      <th>Prioritas &amp; Waktu</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered.map((p) => renderDesktopProposalRow(p)).join('')}
                  </tbody>
                </table>
              </div>

              <!-- ANDROID / MOBILE CARDS -->
              <div class="mobile-cards-list">
                ${filtered.map((p) => renderMobileProposalCard(p)).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    // Bind Tab & Filter Events
    container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.kelompok = btn.dataset.tab;
        renderProposalsList(container, pricingMode);
        refreshIcons();
      });
    });

    document.getElementById('btn-quick-export').addEventListener('click', () => navigate('export'));
    document.getElementById('btn-new-from-list').addEventListener('click', () => navigate('form'));

    const searchInput = document.getElementById('filter-search');
    searchInput.addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderProposalsList(container, pricingMode);
      const nextInput = document.getElementById('filter-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
      refreshIcons();
    });

    const poliSel = document.getElementById('filter-poli');
    if (poliSel) {
      poliSel.addEventListener('change', (e) => {
        state.filters.poli = e.target.value;
        renderProposalsList(container, pricingMode);
        refreshIcons();
      });
    }

    document.getElementById('filter-status').addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      renderProposalsList(container, pricingMode);
      refreshIcons();
    });

    document.getElementById('filter-prio').addEventListener('change', (e) => {
      state.filters.prioritas = e.target.value;
      renderProposalsList(container, pricingMode);
      refreshIcons();
    });

    const clearBtn = document.getElementById('btn-clear-filters');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.filters = { kelompok: 'ALL', status: 'ALL', poli: 'ALL', prioritas: 'ALL', search: '' };
        renderProposalsList(container, pricingMode);
        refreshIcons();
      });
    }

    // Bind Row/Card Action Buttons
    container.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        const id = btn.dataset.id;
        const item = window.DataService.getProposals().find((x) => x.id === id);
        if (!item) return;

        if (action === 'detail') openDetailModal(item);
        else if (action === 'price') openAdminPricingModal(item, () => renderProposalsList(container, pricingMode));
        else if (action === 'edit') {
          state.editingProposalId = id;
          navigate('form');
        } else if (action === 'delete') {
          openConfirmDeleteModal(item, async () => {
            await window.DataService.deleteProposal(id);
            showToast('success', 'Usulan Dihapus', `${item.nomorUsulan} telah dihapus dari daftar.`);
            updateBadges();
            renderProposalsList(container, pricingMode);
            refreshIcons();
          });
        }
      });
    });
  }

  function renderDesktopProposalRow(p) {
    const isModal = p.kelompok === 'MODAL';
    const hasPrice = Number(p.hargaSatuan || 0) > 0;
    const subtotal = Number(p.volume || 0) * Number(p.hargaSatuan || 0);
    const canPoliEdit = !isAdmin() && (p.status === 'Menunggu' || p.status === 'Revisi');
    const prioClass = p.prioritas === 'Tinggi' ? 'badge-prio-tinggi' : p.prioritas === 'Sedang' ? 'badge-prio-sedang' : 'badge-prio-normal';

    return `
      <tr>
        <td style="min-width:170px;">
          <span class="item-code">${esc(p.nomorUsulan)}</span>
          <div style="margin:3px 0 5px;">
            <span class="badge ${isModal ? 'badge-modal' : 'badge-barjas'}">${isModal ? 'Belanja Modal' : 'Barang & Jasa'}</span>
          </div>
          <div style="font-size:0.78rem;font-weight:700;color:#334155;">${esc(p.poli)}</div>
          <div style="font-size:0.72rem;color:#64748B;">${esc(p.tanggal)}</div>
        </td>

        <td class="item-title-cell" style="min-width:240px;max-width:340px;">
          <strong>${esc(p.namaBarang)}</strong>
          <small style="color:#0F766E;font-weight:600;margin-bottom:3px;">${esc(p.subKategori)}</small>
          <small>${esc(p.spesifikasi)}</small>
          ${p.catatanAdmin ? `<div style="margin-top:6px;font-size:0.74rem;background:#F8FAFC;border-left:2.5px solid #0D9488;padding:4px 8px;color:#334155;"><strong>Catatan Admin:</strong> ${esc(p.catatanAdmin)}</div>` : ''}
        </td>

        <td style="white-space:nowrap;">
          <strong style="font-size:0.95rem;">${p.volume}</strong>
          <div style="font-size:0.77rem;color:#64748B;">${esc(p.satuan)}</div>
        </td>

        ${isAdmin() ? `
          <td style="min-width:155px;">
            ${hasPrice ? `
              <div style="font-size:0.75rem;color:#64748B;">Satuan: ${fmtRp(p.hargaSatuan)}</div>
              <div class="price-filled" style="font-size:0.93rem;">${fmtRp(subtotal)}</div>
              <div style="font-size:0.7rem;color:#0F766E;">${esc(p.referensiHarga || 'Input Admin')}</div>
            ` : `
              <span class="price-pending-tag"><i data-lucide="alert-circle" width="13" height="13"></i> Belum diinput</span>
            `}
          </td>
        ` : ''}

        <td style="min-width:130px;">
          <span class="badge ${prioClass}">${esc(p.prioritas)}</span>
          <div style="font-size:0.75rem;color:#64748B;margin-top:4px;">${esc(p.waktuDibutuhkan)}</div>
        </td>

        <td>${getStatusBadgeHtml(p.status)}</td>

        <td>
          <div class="action-btns">
            ${isAdmin() ? `
              <button type="button" class="btn btn-indigo btn-sm" data-action="price" data-id="${esc(p.id)}" title="Input Harga & Verifikasi">
                <i data-lucide="badge-dollar-sign" width="14" height="14"></i>
                <span>${hasPrice ? 'Edit Harga' : 'Input Harga'}</span>
              </button>
            ` : ''}
            <button type="button" class="btn btn-secondary btn-sm" data-action="detail" data-id="${esc(p.id)}" title="Lihat Detail">
              <i data-lucide="eye" width="14" height="14"></i>
            </button>
            ${(isAdmin() || canPoliEdit) ? `
              <button type="button" class="btn btn-soft btn-sm" data-action="edit" data-id="${esc(p.id)}" title="Edit Usulan">
                <i data-lucide="pencil" width="14" height="14"></i>
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${esc(p.id)}" title="Hapus Usulan">
                <i data-lucide="trash-2" width="14" height="14"></i>
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }

  function renderMobileProposalCard(p) {
    const isModal = p.kelompok === 'MODAL';
    const hasPrice = Number(p.hargaSatuan || 0) > 0;
    const subtotal = Number(p.volume || 0) * Number(p.hargaSatuan || 0);
    const canPoliEdit = !isAdmin() && (p.status === 'Menunggu' || p.status === 'Revisi');

    return `
      <article class="proposal-mobile-card ${isModal ? 'border-modal' : 'border-barjas'}">
        <div class="pmc-header">
          <div>
            <span class="item-code">${esc(p.nomorUsulan)}</span>
            <span class="badge ${isModal ? 'badge-modal' : 'badge-barjas'}" style="margin-left:4px;">${isModal ? 'Modal' : 'Barjas'}</span>
          </div>
          ${getStatusBadgeHtml(p.status)}
        </div>

        <h4 class="pmc-title">${esc(p.namaBarang)}</h4>
        <p class="pmc-spec">${esc(p.spesifikasi)}</p>

        <div class="pmc-meta-grid">
          <div><span>Poli / Unit</span><strong>${esc(p.poli)}</strong></div>
          <div><span>Volume</span><strong>${p.volume} ${esc(p.satuan)}</strong></div>
          <div><span>Prioritas</span><strong>${esc(p.prioritas)}</strong></div>
          <div><span>Target Waktu</span><strong>${esc(p.waktuDibutuhkan)}</strong></div>
          ${isAdmin() ? `
            <div style="grid-column:1/-1;border-top:1px dashed #CBD5E1;padding-top:6px;">
              <span>Estimasi Harga (Admin)</span>
              ${hasPrice
                ? `<strong style="color:#065F46;">${fmtRp(p.hargaSatuan)} × ${p.volume} = ${fmtRp(subtotal)}</strong>`
                : `<strong style="color:#B45309;">Belum diinput harga satuan</strong>`}
            </div>
          ` : ''}
        </div>

        ${p.catatanAdmin ? `<div style="font-size:0.76rem;background:#F0FDFA;border-radius:8px;padding:7px 10px;margin-bottom:10px;color:#0F766E;"><strong>Catatan Admin:</strong> ${esc(p.catatanAdmin)}</div>` : ''}

        <div class="pmc-footer">
          <button type="button" class="btn btn-secondary btn-sm" data-action="detail" data-id="${esc(p.id)}">
            <i data-lucide="eye" width="14" height="14"></i> Detail
          </button>
          <div class="action-btns">
            ${isAdmin() ? `
              <button type="button" class="btn btn-indigo btn-sm" data-action="price" data-id="${esc(p.id)}">
                <i data-lucide="badge-dollar-sign" width="14" height="14"></i> ${hasPrice ? 'Harga' : 'Input Harga'}
              </button>
            ` : ''}
            ${(isAdmin() || canPoliEdit) ? `
              <button type="button" class="btn btn-soft btn-sm" data-action="edit" data-id="${esc(p.id)}">
                <i data-lucide="pencil" width="14" height="14"></i>
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${esc(p.id)}">
                <i data-lucide="trash-2" width="14" height="14"></i>
              </button>
            ` : ''}
          </div>
        </div>
      </article>
    `;
  }

  // =========================================================================
  // MODALS: DETAIL, ADMIN PRICING, CONFIRM DELETE
  // =========================================================================
  function openModal(html) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="active-modal-backdrop">${html}</div>`;
    refreshIcons();
    const bd = document.getElementById('active-modal-backdrop');
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal();
    });
    root.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModal));
  }

  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }

  function openDetailModal(p) {
    const isModal = p.kelompok === 'MODAL';
    const subtotal = Number(p.volume || 0) * Number(p.hargaSatuan || 0);
    openModal(`
      <div class="modal-dialog">
        <div class="modal-header">
          <h3><i data-lucide="file-text" width="19" height="19" style="color:#0D9488;"></i> Detail Usulan</h3>
          <button type="button" class="btn btn-secondary btn-icon" data-close-modal><i data-lucide="x" width="18" height="18"></i></button>
        </div>
        <div class="modal-body" style="display:grid;gap:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span class="item-code" style="font-size:0.82rem;">${esc(p.nomorUsulan)}</span>
            <div style="display:flex;gap:6px;">
              <span class="badge ${isModal ? 'badge-modal' : 'badge-barjas'}">${isModal ? 'Belanja Modal' : 'Belanja Barang & Jasa'}</span>
              ${getStatusBadgeHtml(p.status)}
            </div>
          </div>

          <h4 style="margin:2px 0 0;font-size:1.1rem;">${esc(p.namaBarang)}</h4>
          <div style="font-size:0.82rem;color:#0F766E;font-weight:700;">${esc(p.subKategori)}</div>

          <div class="pmc-meta-grid">
            <div><span>Poli / Unit</span><strong>${esc(p.poli)}</strong></div>
            <div><span>Tanggal Usulan</span><strong>${esc(p.tanggal)}</strong></div>
            <div><span>Volume &amp; Satuan</span><strong>${p.volume} ${esc(p.satuan)}</strong></div>
            <div><span>Prioritas</span><strong>${esc(p.prioritas)}</strong></div>
            <div style="grid-column:1/-1;"><span>Rencana Waktu Dibutuhkan</span><strong>${esc(p.waktuDibutuhkan)}</strong></div>
          </div>

          <div>
            <div style="font-size:0.77rem;font-weight:700;color:#64748B;margin-bottom:4px;">SPESIFIKASI TEKNIS</div>
            <div style="background:#F8FAFC;padding:11px 13px;border-radius:11px;font-size:0.85rem;border:1px solid #E2E8F0;">${esc(p.spesifikasi)}</div>
          </div>

          <div>
            <div style="font-size:0.77rem;font-weight:700;color:#64748B;margin-bottom:4px;">JUSTIFIKASI / ALASAN KEBUTUHAN</div>
            <div style="background:#F8FAFC;padding:11px 13px;border-radius:11px;font-size:0.85rem;border:1px solid #E2E8F0;">${esc(p.justifikasi)}</div>
          </div>

          ${isAdmin() ? `
            <div class="price-calc-box">
              <div>
                <span>Harga Satuan: ${p.hargaSatuan > 0 ? fmtRp(p.hargaSatuan) : 'Belum diinput'} (${esc(p.referensiHarga || '-')})</span>
                <div style="font-size:0.74rem;color:#0F766E;">Volume ${p.volume} ${esc(p.satuan)}</div>
              </div>
              <strong>${subtotal > 0 ? fmtRp(subtotal) : 'Rp 0'}</strong>
            </div>
          ` : `
            <div class="field-help">
              <i data-lucide="info" width="15" height="15" style="flex-shrink:0;color:#0D9488;"></i>
              <span>Harga satuan dikelola secara terpusat oleh Admin Pengadaan UPTD Puskesmas Tanjung Puri.</span>
            </div>
          `}

          ${p.catatanAdmin ? `
            <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:11px;padding:11px 13px;font-size:0.84rem;color:#92400E;">
              <strong>Catatan Admin:</strong> ${esc(p.catatanAdmin)}
            </div>
          ` : ''}
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary btn-sm" data-close-modal>Tutup</button>
        </div>
      </div>
    `);
  }

  function openAdminPricingModal(item, onSaved) {
    const cfg = window.SIUSUL_CONFIG;
    const initPrice = Number(item.hargaSatuan || 0);
    openModal(`
      <div class="modal-dialog">
        <div class="modal-header">
          <h3><i data-lucide="badge-dollar-sign" width="20" height="20" style="color:#4F46E5;"></i> Input Harga &amp; Verifikasi (Admin)</h3>
          <button type="button" class="btn btn-secondary btn-icon" data-close-modal><i data-lucide="x" width="18" height="18"></i></button>
        </div>
        <form id="admin-pricing-form">
          <div class="modal-body" style="display:grid;gap:14px;">
            <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="item-code">${esc(item.nomorUsulan)}</span>
                <span class="badge ${item.kelompok === 'MODAL' ? 'badge-modal' : 'badge-barjas'}">${item.kelompok === 'MODAL' ? 'Belanja Modal' : 'Barjas'}</span>
              </div>
              <strong style="display:block;font-size:0.95rem;margin-top:4px;">${esc(item.namaBarang)}</strong>
              <span style="font-size:0.8rem;color:#475569;">${esc(item.poli)} • Volume: <strong>${item.volume} ${esc(item.satuan)}</strong></span>
            </div>

            <div class="form-group">
              <label for="m-harga" class="field-label">Harga Satuan Referensi (Rp) <span class="req-star">*</span></label>
              <input type="number" id="m-harga" class="form-control" min="0" step="100" value="${initPrice}" placeholder="Contoh: 150000" required />
              <div class="field-help">
                <i data-lucide="info" width="14" height="14" style="flex-shrink:0;color:#0D9488;"></i>
                <span><strong>Petunjuk:</strong> Masukkan angka harga satuan dalam Rupiah tanpa titik/koma (misal: <strong>75000</strong> untuk Rp 75.000). Total otomatis dikalikan volume (${item.volume} ${esc(item.satuan)}).</span>
              </div>
              <div class="price-calc-box">
                <span>Estimasi Total (${item.volume} ${esc(item.satuan)})</span>
                <strong id="m-total-preview">${fmtRp(initPrice * item.volume)}</strong>
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label for="m-ref" class="field-label">Sumber Referensi Harga</label>
                <select id="m-ref" class="form-select">
                  ${cfg.REFERENSI_HARGA_LIST.map((r) => `<option value="${esc(r)}" ${(item.referensiHarga || 'e-Katalog LKPP') === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
                </select>
                <div class="field-help"><span>Dasar penetapan HPS / harga satuan.</span></div>
              </div>

              <div class="form-group">
                <label for="m-status" class="field-label">Status Verifikasi <span class="req-star">*</span></label>
                <select id="m-status" class="form-select" required>
                  ${cfg.STATUS_LIST.map((s) => `<option value="${s}" ${(item.status === 'Menunggu' ? 'Disetujui' : item.status) === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
                <div class="field-help"><span>Poli akan mendapat notifikasi status ini.</span></div>
              </div>
            </div>

            <div class="form-group">
              <label for="m-catatan" class="field-label">Catatan Admin untuk Poli</label>
              <textarea id="m-catatan" class="form-textarea" style="min-height:74px;" placeholder="Contoh: Disetujui sesuai harga e-Katalog LKPP, masuk pengadaan Triwulan I.">${esc(item.catatanAdmin || '')}</textarea>
              <div class="field-help"><span><strong>Petunjuk:</strong> Jika memilih status Revisi/Ditolak, tuliskan alasan jelasnya agar poli tahu hal yang perlu diperbaiki.</span></div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Batal</button>
            <button type="submit" class="btn btn-success btn-sm" id="btn-save-pricing">
              <i data-lucide="check-circle-2" width="16" height="16"></i>
              <span>Simpan Harga &amp; Status</span>
            </button>
          </div>
        </form>
      </div>
    `);

    const hargaInput = document.getElementById('m-harga');
    hargaInput.addEventListener('input', () => {
      const val = Number(hargaInput.value || 0);
      document.getElementById('m-total-preview').textContent = fmtRp(val * Number(item.volume || 0));
    });

    document.getElementById('admin-pricing-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const hargaSatuan = Number(document.getElementById('m-harga').value || 0);
      const referensiHarga = document.getElementById('m-ref').value;
      const status = document.getElementById('m-status').value;
      const catatanAdmin = document.getElementById('m-catatan').value.trim();

      const btn = document.getElementById('btn-save-pricing');
      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader-2" width="15" height="15" class="spin"></i><span>Menyimpan...</span>`;
      refreshIcons();

      try {
        await window.DataService.updateProposal(item.id, {
          hargaSatuan, referensiHarga, status, catatanAdmin
        }, state.user);
        closeModal();
        showActionSuccess('Harga & Status Disimpan!', `${item.nomorUsulan} (${status}) — Total ${fmtRp(hargaSatuan * item.volume)}`, status === 'Disetujui');
        showToast('success', 'Verifikasi Berhasil', `Notifikasi telah dikirim ke ${item.poli}.`);
        updateBadges();
        if (onSaved) {
          onSaved();
          refreshIcons();
        }
      } catch (err) {
        showToast('error', 'Gagal Menyimpan Harga', err.message);
        btn.disabled = false;
      }
    });
  }

  function openConfirmDeleteModal(item, onConfirm) {
    openModal(`
      <div class="modal-dialog" style="max-width:440px;">
        <div class="modal-header">
          <h3 style="color:#DC2626;"><i data-lucide="alert-triangle" width="20" height="20"></i> Konfirmasi Hapus</h3>
          <button type="button" class="btn btn-secondary btn-icon" data-close-modal><i data-lucide="x" width="18" height="18"></i></button>
        </div>
        <div class="modal-body">
          <p style="margin:0;font-size:0.9rem;color:#334155;">Apakah Anda yakin ingin menghapus usulan <strong>${esc(item.namaBarang)}</strong> (${esc(item.nomorUsulan)})? Tindakan ini tidak dapat dibatalkan.</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Batal</button>
          <button type="button" class="btn btn-danger-solid btn-sm" id="btn-confirm-del">Ya, Hapus Usulan</button>
        </div>
      </div>
    `);
    document.getElementById('btn-confirm-del').addEventListener('click', async () => {
      closeModal();
      await onConfirm();
    });
  }

  // =========================================================================
  // VIEW 5: EXPORT EXCEL (.XLSX) & PDF RESMI
  // =========================================================================
  function renderExportView(container) {
    const allVisible = getVisibleProposals();
    const poliList = [...new Set(allVisible.map((p) => p.poli))].sort();

    function getFilteredExportData() {
      return allVisible.filter((p) => {
        if (state.exportFilters.kelompok !== 'ALL' && p.kelompok !== state.exportFilters.kelompok) return false;
        if (state.exportFilters.status !== 'ALL' && p.status !== state.exportFilters.status) return false;
        if (state.exportFilters.poli !== 'ALL' && p.poli !== state.exportFilters.poli) return false;
        return true;
      });
    }

    const data = getFilteredExportData();
    const barjasCnt = data.filter((p) => p.kelompok === 'BARJAS').length;
    const modalCnt = data.filter((p) => p.kelompok === 'MODAL').length;
    const totalRp = data.reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);

    container.innerHTML = `
      <div class="animate-view" style="max-width:980px;margin:0 auto;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3><i data-lucide="sliders-horizontal" width="18" height="18" style="color:#0D9488;"></i> Filter Data Sebelum Download</h3>
              <p>Atur cakupan data yang ingin dicetak ke dalam dokumen Excel (.xlsx) atau PDF ber-Kop Surat.</p>
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));">
              <div class="form-group">
                <label class="field-label">Kelompok Belanja</label>
                <select id="exp-kelompok" class="form-select">
                  <option value="ALL" ${state.exportFilters.kelompok === 'ALL' ? 'selected' : ''}>Semua (Barjas + Modal)</option>
                  <option value="BARJAS" ${state.exportFilters.kelompok === 'BARJAS' ? 'selected' : ''}>Hanya Barang &amp; Jasa (Barjas)</option>
                  <option value="MODAL" ${state.exportFilters.kelompok === 'MODAL' ? 'selected' : ''}>Hanya Belanja Modal</option>
                </select>
                <div class="field-help"><span>Sheet Barjas &amp; Modal tetap dipisah rapi secara otomatis.</span></div>
              </div>

              <div class="form-group">
                <label class="field-label">Filter Status</label>
                <select id="exp-status" class="form-select">
                  <option value="ALL" ${state.exportFilters.status === 'ALL' ? 'selected' : ''}>Semua Status</option>
                  ${window.SIUSUL_CONFIG.STATUS_LIST.map((s) => `<option value="${s}" ${state.exportFilters.status === s ? 'selected' : ''}>Hanya ${s}</option>`).join('')}
                </select>
                <div class="field-help"><span>Pilih "Disetujui" untuk dokumen final RKA/pengadaan.</span></div>
              </div>

              ${isAdmin() ? `
                <div class="form-group">
                  <label class="field-label">Filter Poli / Unit</label>
                  <select id="exp-poli" class="form-select">
                    <option value="ALL" ${state.exportFilters.poli === 'ALL' ? 'selected' : ''}>Seluruh Poli / Unit</option>
                    ${poliList.map((po) => `<option value="${esc(po)}" ${state.exportFilters.poli === po ? 'selected' : ''}>${esc(po)}</option>`).join('')}
                  </select>
                  <div class="field-help"><span>Cetak gabungan seluruh puskesmas atau per poli tertentu.</span></div>
                </div>
              ` : ''}
            </div>

            <div class="price-calc-box" style="margin-top:16px;">
              <div>
                <span>Pratinjau Data yang Akan Diexport:</span>
                <div style="font-size:0.84rem;color:#0F172A;font-weight:700;margin-top:2px;">
                  ${data.length} Total Item (${barjasCnt} Barjas • ${modalCnt} Modal)
                </div>
              </div>
              ${isAdmin() ? `<strong>${fmtRp(totalRp)}</strong>` : `<span class="badge badge-disetujui">Format Unit (Tanpa Harga)</span>`}
            </div>
          </div>
        </div>

        <div class="export-cards-grid">
          <!-- EXCEL .XLSX CARD -->
          <div class="export-card excel-card">
            <div>
              <div class="export-icon-lg excel"><i data-lucide="file-spreadsheet" width="30" height="30"></i></div>
              <h3 style="margin:0 0 6px;font-size:1.15rem;">Download Excel Rapi (.xlsx)</h3>
              <p style="margin:0;font-size:0.84rem;color:#475569;">File Microsoft Excel asli (<strong>bukan CSV</strong>) siap olah dan siap print, sudah dilengkapi desain tabel profesional.</p>
              <ul class="export-checklist">
                <li><i data-lucide="check" width="15" height="15" style="color:#059669;"></i> 4 Worksheet rapi: Rekapitulasi, Barjas, Modal, Semua Usulan</li>
                <li><i data-lucide="check" width="15" height="15" style="color:#059669;"></i> Kop Surat + Logo UPTD Puskesmas Tanjung Puri</li>
                <li><i data-lucide="check" width="15" height="15" style="color:#059669;"></i> Warna header, border rapi, wrap text &amp; blok tanda tangan</li>
                <li><i data-lucide="check" width="15" height="15" style="color:#059669;"></i> ${isAdmin() ? 'Rumus Excel otomatis (=SUM &amp; =Vol*Harga) format Rupiah' : 'Khusus poli: kolom harga disembunyikan sesuai aturan'}</li>
              </ul>
            </div>
            <button type="button" class="btn btn-success" id="btn-download-excel" ${!data.length ? 'disabled' : ''}>
              <i data-lucide="download" width="18" height="18"></i>
              <span>Download Excel (.xlsx)</span>
            </button>
          </div>

          <!-- PDF CARD -->
          <div class="export-card pdf-card">
            <div>
              <div class="export-icon-lg pdf"><i data-lucide="file-text" width="30" height="30"></i></div>
              <h3 style="margin:0 0 6px;font-size:1.15rem;">Download PDF Siap Cetak (.pdf)</h3>
              <p style="margin:0;font-size:0.84rem;color:#475569;">Dokumen resmi berformat Landscape A4 siap ditandatangani Kepala Puskesmas dan dilampirkan ke Dinas Kesehatan.</p>
              <ul class="export-checklist">
                <li><i data-lucide="check" width="15" height="15" style="color:#DC2626;"></i> Kop Surat resmi Pemkab Sintang &amp; Logo Puskesmas</li>
                <li><i data-lucide="check" width="15" height="15" style="color:#DC2626;"></i> Tabel terpisah jelas: Bagian I (Barjas) &amp; Bagian II (Modal)</li>
                <li><i data-lucide="check" width="15" height="15" style="color:#DC2626;"></i> Penomoran halaman otomatis &amp; ringkasan eksekutif</li>
                <li><i data-lucide="check" width="15" height="15" style="color:#DC2626;"></i> Blok tanda tangan Kepala Puskesmas &amp; Pengusul/Admin</li>
              </ul>
            </div>
            <button type="button" class="btn btn-danger-solid" id="btn-download-pdf" ${!data.length ? 'disabled' : ''}>
              <i data-lucide="printer" width="18" height="18"></i>
              <span>Download Dokumen PDF</span>
            </button>
          </div>
        </div>
      </div>
    `;

    ['exp-kelompok', 'exp-status', 'exp-poli'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', (e) => {
        if (id === 'exp-kelompok') state.exportFilters.kelompok = e.target.value;
        if (id === 'exp-status') state.exportFilters.status = e.target.value;
        if (id === 'exp-poli') state.exportFilters.poli = e.target.value;
        renderExportView(container);
        refreshIcons();
      });
    });

    const scopeLabel = [
      state.exportFilters.poli !== 'ALL' ? state.exportFilters.poli : (isAdmin() ? 'Seluruh Poli/Unit' : state.user.poli),
      state.exportFilters.status !== 'ALL' ? `Status ${state.exportFilters.status}` : 'Semua Status'
    ].join(' • ');

    document.getElementById('btn-download-excel').addEventListener('click', async () => {
      const btn = document.getElementById('btn-download-excel');
      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader-2" width="18" height="18" class="spin"></i><span>Menyusun Workbook .xlsx...</span>`;
      refreshIcons();
      try {
        const fname = await window.ExcelExporter.generateWorkbook(
          data,
          window.DataService.getSettings(),
          state.user,
          { scopeLabel, kelompokFilter: state.exportFilters.kelompok }
        );
        showActionSuccess('Excel (.xlsx) Siap!', `File ${fname} berhasil diunduh.`, true);
        showToast('success', 'Download Excel Berhasil', 'Workbook multi-sheet (.xlsx) siap dibuka di Microsoft Excel.');
      } catch (err) {
        showToast('error', 'Gagal Export Excel', err.message);
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="download" width="18" height="18"></i><span>Download Excel (.xlsx)</span>`;
        refreshIcons();
      }
    });

    document.getElementById('btn-download-pdf').addEventListener('click', async () => {
      const btn = document.getElementById('btn-download-pdf');
      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader-2" width="18" height="18" class="spin"></i><span>Membuat Dokumen PDF...</span>`;
      refreshIcons();
      try {
        const fname = await window.PdfExporter.generatePdf(
          data,
          window.DataService.getSettings(),
          state.user,
          { scopeLabel, kelompokFilter: state.exportFilters.kelompok }
        );
        showActionSuccess('PDF Resmi Diunduh!', `Dokumen ${fname} siap dicetak.`, true);
        showToast('success', 'Download PDF Berhasil', 'Dokumen PDF ber-Kop Surat Puskesmas Tanjung Puri selesai dibuat.');
      } catch (err) {
        showToast('error', 'Gagal Export PDF', err.message);
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="printer" width="18" height="18"></i><span>Download Dokumen PDF</span>`;
        refreshIcons();
      }
    });
  }

  // =========================================================================
  // VIEW 6: NOTIFIKASI
  // =========================================================================
  function renderNotificationsView(container) {
    const notifs = getUserNotifications();
    const unreadCnt = notifs.filter((n) => !n.read).length;

    container.innerHTML = `
      <div class="animate-view" style="max-width:860px;margin:0 auto;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3><i data-lucide="bell-ring" width="18" height="18" style="color:#0D9488;"></i> Notifikasi Sistem (${notifs.length})</h3>
              <p>${unreadCnt > 0 ? `${unreadCnt} notifikasi belum dibaca` : 'Semua notifikasi sudah dibaca'}</p>
            </div>
            ${unreadCnt > 0 ? `
              <button type="button" class="btn btn-soft btn-sm" id="btn-mark-all-read">
                <i data-lucide="check-check" width="16" height="16"></i>
                <span>Tandai Semua Dibaca</span>
              </button>
            ` : ''}
          </div>
          <div class="card-body">
            ${!notifs.length ? `
              <div class="empty-state">
                <div class="empty-state-icon"><i data-lucide="bell-off" width="28" height="28"></i></div>
                <h4>Belum Ada Notifikasi</h4>
                <p>Notifikasi otomatis akan muncul setiap kali ada usulan baru atau pembaruan harga/status dari Admin.</p>
              </div>
            ` : `
              <div class="notif-list">
                ${notifs.map((n) => `
                  <div class="notif-item ${n.read ? '' : 'unread'}">
                    <div class="notif-item-icon">
                      <i data-lucide="${n.type === 'success' ? 'check-circle-2' : n.type === 'warning' ? 'alert-triangle' : n.type === 'error' ? 'x-circle' : 'bell'}" width="18" height="18"></i>
                    </div>
                    <div class="notif-item-body">
                      <strong>${esc(n.title)} ${n.read ? '' : '<span class="badge badge-barjas" style="margin-left:6px;font-size:0.65rem;">Baru</span>'}</strong>
                      <p>${esc(n.message)}</p>
                      <span class="notif-time">${fmtRelativeTime(n.createdAt)}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    const markBtn = document.getElementById('btn-mark-all-read');
    if (markBtn) {
      markBtn.addEventListener('click', async () => {
        await window.DataService.markAllNotificationsRead(state.user);
        updateBadges();
        showToast('success', 'Notifikasi Diperbarui', 'Semua notifikasi ditandai sudah dibaca.');
        renderNotificationsView(container);
        refreshIcons();
      });
    }
  }

  // =========================================================================
  // VIEW 7: ADMIN - MANAJEMEN AKUN POLI & ADMIN
  // =========================================================================
  function renderUsersView(container) {
    const users = window.DataService.getUsers();
    container.innerHTML = `
      <div class="animate-view">
        <div class="card">
          <div class="card-header">
            <div>
              <h3><i data-lucide="users" width="18" height="18" style="color:#0D9488;"></i> Daftar Akun Poli &amp; Admin (${users.length})</h3>
              <p>Kelola akun login untuk setiap Poli/Unit Puskesmas Tanjung Puri.</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-user">
              <i data-lucide="user-plus" width="16" height="16"></i>
              <span>Tambah Akun Poli</span>
            </button>
          </div>
          <div class="card-body">
            <div class="table-responsive" style="display:block;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Poli / Unit</th>
                    <th>Username</th>
                    <th>Nama Penanggung Jawab</th>
                    <th>Hak Akses</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${users.map((u) => `
                    <tr>
                      <td><strong>${esc(u.poli)}</strong></td>
                      <td><span class="item-code">${esc(u.username)}</span></td>
                      <td>${esc(u.nama)}</td>
                      <td><span class="badge ${u.role === 'admin' ? 'badge-modal' : 'badge-barjas'}">${u.role === 'admin' ? 'Admin Pengadaan' : 'User Poli'}</span></td>
                      <td><span class="badge ${u.active !== false ? 'badge-disetujui' : 'badge-ditolak'}">${u.active !== false ? 'Aktif' : 'Nonaktif'}</span></td>
                      <td>
                        <div class="action-btns">
                          <button type="button" class="btn btn-soft btn-sm" data-edit-user="${esc(u.id)}"><i data-lucide="pencil" width="14" height="14"></i> Edit</button>
                          ${u.username !== 'admin' ? `<button type="button" class="btn btn-danger btn-sm" data-del-user="${esc(u.id)}"><i data-lucide="trash-2" width="14" height="14"></i></button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-add-user').addEventListener('click', () => openUserModal(null, () => renderUsersView(container)));
    container.querySelectorAll('[data-edit-user]').forEach((b) => {
      b.addEventListener('click', () => {
        const u = users.find((x) => x.id === b.dataset.editUser);
        if (u) openUserModal(u, () => renderUsersView(container));
      });
    });
    container.querySelectorAll('[data-del-user]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          await window.DataService.deleteUser(b.dataset.delUser);
          showToast('success', 'Akun Dihapus', 'Akun poli telah dihapus dari sistem.');
          renderUsersView(container);
          refreshIcons();
        } catch (err) {
          showToast('error', 'Gagal Menghapus', err.message);
        }
      });
    });
  }

  function openUserModal(existing, onSaved) {
    openModal(`
      <div class="modal-dialog">
        <div class="modal-header">
          <h3><i data-lucide="user-cog" width="19" height="19" style="color:#0D9488;"></i> ${existing ? 'Edit Akun' : 'Tambah Akun Baru'}</h3>
          <button type="button" class="btn btn-secondary btn-icon" data-close-modal><i data-lucide="x" width="18" height="18"></i></button>
        </div>
        <form id="user-modal-form">
          <div class="modal-body" style="display:grid;gap:14px;">
            <div class="form-group">
              <label class="field-label">Nama Poli / Unit Kerja <span class="req-star">*</span></label>
              <input type="text" id="u-poli" class="form-control" value="${esc(existing ? existing.poli : '')}" placeholder="Contoh: Poli Lansia / Pustu Sungai Ana" required />
              <div class="field-help"><span>Nama poli ini akan muncul otomatis di dokumen usulan PDF &amp; Excel.</span></div>
            </div>
            <div class="form-group">
              <label class="field-label">Nama Penanggung Jawab <span class="req-star">*</span></label>
              <input type="text" id="u-nama" class="form-control" value="${esc(existing ? existing.nama : '')}" placeholder="Contoh: Ns. Budi Santoso, S.Kep" required />
              <div class="field-help"><span>Nama petugas yang menandatangani usulan dari poli tersebut.</span></div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="field-label">Username Login <span class="req-star">*</span></label>
                <input type="text" id="u-username" class="form-control" value="${esc(existing ? existing.username : '')}" placeholder="Contoh: poli_lansia" required ${existing && existing.username === 'admin' ? 'readonly' : ''} />
                <div class="field-help"><span>Huruf kecil tanpa spasi (gunakan garis bawah _).</span></div>
              </div>
              <div class="form-group">
                <label class="field-label">Kata Sandi ${existing ? '(Kosongkan jika tetap)' : '<span class="req-star">*</span>'}</label>
                <input type="text" id="u-password" class="form-control" placeholder="${existing ? 'Biarkan kosong jika tidak diubah' : 'Minimal 6 karakter'}" ${existing ? '' : 'required'} />
                <div class="field-help"><span>Bagikan username &amp; sandi ke penanggung jawab poli.</span></div>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="field-label">Hak Akses (Role)</label>
                <select id="u-role" class="form-select" ${existing && existing.username === 'admin' ? 'disabled' : ''}>
                  <option value="poli" ${(!existing || existing.role === 'poli') ? 'selected' : ''}>User Poli (Hanya Usulkan Item)</option>
                  <option value="admin" ${existing && existing.role === 'admin' ? 'selected' : ''}>Admin Pengadaan (Input Harga &amp; Verifikasi)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="field-label">Status Akun</label>
                <select id="u-active" class="form-select">
                  <option value="true" ${(!existing || existing.active !== false) ? 'selected' : ''}>Aktif</option>
                  <option value="false" ${existing && existing.active === false ? 'selected' : ''}>Nonaktif</option>
                </select>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Batal</button>
            <button type="submit" class="btn btn-primary btn-sm">Simpan Akun</button>
          </div>
        </form>
      </div>
    `);

    document.getElementById('user-modal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await window.DataService.saveUser({
          id: existing ? existing.id : undefined,
          poli: document.getElementById('u-poli').value,
          nama: document.getElementById('u-nama').value,
          username: document.getElementById('u-username').value,
          password: document.getElementById('u-password').value,
          role: existing && existing.username === 'admin' ? 'admin' : document.getElementById('u-role').value,
          active: document.getElementById('u-active').value === 'true'
        });
        closeModal();
        showToast('success', 'Akun Tersimpan', 'Data akun login berhasil diperbarui.');
        onSaved();
        refreshIcons();
      } catch (err) {
        showToast('error', 'Gagal Menyimpan Akun', err.message);
      }
    });
  }

  // =========================================================================
  // VIEW 8: ADMIN - GOOGLE SHEETS, AUTOMATION, LOGO & KOP SURAT SETTINGS
  // =========================================================================
  function renderSettingsView(container) {
    const s = window.DataService.getSettings();
    const isOnline = window.DataService.isCloudConnected();

    container.innerHTML = `
      <div class="animate-view" style="max-width:960px;margin:0 auto;display:grid;gap:20px;">
        <!-- Card 1: Google Sheets Database & Automation -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3><i data-lucide="database" width="19" height="19" style="color:#0D9488;"></i> Koneksi Database Google Sheets &amp; Automasi</h3>
              <p>Hubungkan aplikasi GitHub Pages ini dengan Google Spreadsheet melalui Google Apps Script Web App.</p>
            </div>
            <span class="badge ${isOnline ? 'badge-disetujui' : 'badge-menunggu'}">${isOnline ? 'Terhubung Cloud' : 'Mode Lokal'}</span>
          </div>
          <div class="card-body">
            <form id="settings-cloud-form" style="display:grid;gap:16px;">
              <div class="form-group">
                <label for="s-gas-url" class="field-label">URL Web App Google Apps Script</label>
                <input type="url" id="s-gas-url" class="form-control" value="${esc(s.gasUrl || '')}" placeholder="https://script.google.com/macros/s/AKfycb.../exec" />
                <div class="field-help">
                  <i data-lucide="info" width="14" height="14" style="flex-shrink:0;color:#0D9488;"></i>
                  <span><strong>Petunjuk:</strong> Salin file <code>google-apps-script/Code.gs</code> ke Google Sheets → Extensions → Apps Script → Deploy Web App (Who has access: Anyone), lalu tempel URL-nya di sini.</span>
                </div>
              </div>

              <div class="form-grid">
                <div class="form-group">
                  <label for="s-auto-email" class="field-label">Email Admin (Automasi Notifikasi)</label>
                  <input type="email" id="s-auto-email" class="form-control" value="${esc(s.autoEmailAdmin || '')}" placeholder="Contoh: pengadaan.ptp@gmail.com" />
                  <div class="field-help"><span>Otomatis menerima email setiap ada usulan baru dari Poli &amp; ringkasan harian.</span></div>
                </div>

                <div class="form-group">
                  <label for="s-webhook" class="field-label">Webhook WhatsApp / n8n / Make (Opsional)</label>
                  <input type="url" id="s-webhook" class="form-control" value="${esc(s.webhookUrl || '')}" placeholder="https://hook.eu1.make.com/..." />
                  <div class="field-help"><span>Opsional: kirim event JSON otomatis ke Fonnte/Wablas/n8n setiap ada usulan baru.</span></div>
                </div>

                <div class="form-group">
                  <label for="s-tg-token" class="field-label">Telegram Bot Token (Opsional)</label>
                  <input type="text" id="s-tg-token" class="form-control" value="${esc(s.telegramBotToken || '')}" placeholder="123456:ABC-DEF..." />
                  <div class="field-help"><span>Otomatis kirim pesan ke grup Telegram Tim Pengadaan Puskesmas.</span></div>
                </div>

                <div class="form-group">
                  <label for="s-tg-chat" class="field-label">Telegram Chat ID (Opsional)</label>
                  <input type="text" id="s-tg-chat" class="form-control" value="${esc(s.telegramChatId || '')}" placeholder="-1001234567890" />
                  <div class="field-help"><span>ID grup/akun Telegram penerima notifikasi otomatis.</span></div>
                </div>
              </div>

              <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:6px;">
                <button type="button" class="btn btn-soft" id="btn-test-gas">
                  <i data-lucide="wifi" width="16" height="16"></i>
                  <span>Tes Koneksi Google Sheets</span>
                </button>
                <button type="submit" class="btn btn-primary">
                  <i data-lucide="save" width="16" height="16"></i>
                  <span>Simpan Pengaturan Cloud &amp; Automasi</span>
                </button>
              </div>
            </form>

            <!-- Instant Automation Actions -->
            <div style="margin-top:20px;padding-top:18px;border-top:1px dashed #CBD5E1;">
              <div style="font-size:0.84rem;font-weight:800;margin-bottom:10px;display:flex;align-items:center;gap:6px;color:#0F766E;">
                <i data-lucide="zap" width="16" height="16"></i> Jalankan Automasi Google Sheets (1 Klik)
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" data-run-auto="rebuild_summary">
                  <i data-lucide="table-2" width="15" height="15"></i> Perbarui Sheet Rekap Anggaran
                </button>
                <button type="button" class="btn btn-secondary btn-sm" data-run-auto="send_digest">
                  <i data-lucide="mail" width="15" height="15"></i> Kirim Rekap Email/Telegram Sekarang
                </button>
                <button type="button" class="btn btn-secondary btn-sm" data-run-auto="backup_sheet">
                  <i data-lucide="archive" width="15" height="15"></i> Buat Backup Spreadsheet
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Card 2: Identitas Kop Surat, Penandatangan & Custom Logo -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3><i data-lucide="building-2" width="19" height="19" style="color:#4F46E5;"></i> Identitas Kop Surat, Logo &amp; Tanda Tangan</h3>
              <p>Otomatis diterapkan pada header aplikasi, file PDF, dan file Excel (.xlsx).</p>
            </div>
          </div>
          <div class="card-body">
            <form id="settings-identity-form" class="form-grid">
              <div class="form-group">
                <label class="field-label">Nama Puskesmas</label>
                <input type="text" id="s-nama-pkm" class="form-control" value="${esc(s.namaPuskesmas)}" required />
                <div class="field-help"><span>Muncul di Kop Surat resmi PDF &amp; Excel.</span></div>
              </div>
              <div class="form-group">
                <label class="field-label">Tahun Anggaran</label>
                <input type="text" id="s-tahun" class="form-control" value="${esc(s.tahunAnggaran)}" required />
                <div class="field-help"><span>Digunakan untuk format nomor usulan otomatis (USL/PTP/TAHUN/...).</span></div>
              </div>
              <div class="form-group full">
                <label class="field-label">Alamat Lengkap Puskesmas</label>
                <input type="text" id="s-alamat" class="form-control" value="${esc(s.alamat)}" />
                <div class="field-help"><span>Alamat lengkap kelurahan, kecamatan, Kabupaten Sintang, Kalbar.</span></div>
              </div>
              <div class="form-group">
                <label class="field-label">Nama Kepala Puskesmas</label>
                <input type="text" id="s-kepala-nama" class="form-control" value="${esc(s.kepalaNama)}" />
                <div class="field-help"><span>Tercetak di blok tanda tangan sebelah kiri.</span></div>
              </div>
              <div class="form-group">
                <label class="field-label">NIP Kepala Puskesmas</label>
                <input type="text" id="s-kepala-nip" class="form-control" value="${esc(s.kepalaNip)}" />
              </div>
              <div class="form-group">
                <label class="field-label">Nama Pengurus Barang / Admin</label>
                <input type="text" id="s-admin-nama" class="form-control" value="${esc(s.adminNama)}" />
                <div class="field-help"><span>Tercetak di blok tanda tangan sebelah kanan (saat Admin mencetak).</span></div>
              </div>
              <div class="form-group">
                <label class="field-label">NIP Pengurus Barang / Admin</label>
                <input type="text" id="s-admin-nip" class="form-control" value="${esc(s.adminNip)}" />
              </div>

              <!-- Custom Logo Puskesmas Upload -->
              <div class="form-group full">
                <label class="field-label">Logo Puskesmas (Opsional Ganti Logo)</label>
                <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px;background:#F8FAFC;border-radius:12px;border:1px solid #E2E8F0;">
                  <img src="${s.customLogoDataUrl || './assets/logo-puskesmas.svg'}" alt="Preview Logo" id="logo-preview-img" style="width:56px;height:56px;object-fit:contain;background:#FFF;border-radius:10px;padding:4px;border:1px solid #CBD5E1;" />
                  <div style="flex:1;min-width:200px;">
                    <input type="file" id="s-logo-file" accept="image/png,image/jpeg,image/svg+xml" class="form-control" style="padding:8px;" />
                    <div style="font-size:0.74rem;color:#64748B;margin-top:4px;">Default sudah memakai Logo Puskesmas resmi segi enam hijau. Unggah PNG/JPG jika ingin mengganti.</div>
                  </div>
                  ${s.customLogoDataUrl ? `<button type="button" class="btn btn-danger btn-sm" id="btn-reset-logo">Pakai Logo Default</button>` : ''}
                </div>
              </div>

              <div class="form-group full" style="flex-direction:row;align-items:center;justify-content:space-between;padding:12px;background:#F8FAFC;border-radius:12px;">
                <div>
                  <strong style="font-size:0.88rem;display:block;">Efek Suara Notifikasi Halus</strong>
                  <span style="font-size:0.77rem;color:#64748B;">Bunyi lembut saat menyimpan usulan, input harga, atau download dokumen.</span>
                </div>
                <input type="checkbox" id="s-sound" ${s.soundEffects !== false ? 'checked' : ''} style="width:20px;height:20px;accent-color:#0D9488;cursor:pointer;" />
              </div>

              <div class="form-group full" style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">
                  <i data-lucide="save" width="16" height="16"></i>
                  <span>Simpan Identitas &amp; Kop Surat</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-test-gas').addEventListener('click', async () => {
      const url = document.getElementById('s-gas-url').value.trim();
      try {
        const res = await window.DataService.testCloudConnection(url);
        showToast('success', 'Koneksi Berhasil!', `Terhubung ke Google Sheets (${res.spreadsheetName || 'SI-USUL PTP'}).`);
      } catch (err) {
        showToast('error', 'Koneksi Gagal', err.message);
      }
    });

    document.getElementById('settings-cloud-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        gasUrl: document.getElementById('s-gas-url').value.trim(),
        autoEmailAdmin: document.getElementById('s-auto-email').value.trim(),
        webhookUrl: document.getElementById('s-webhook').value.trim(),
        telegramBotToken: document.getElementById('s-tg-token').value.trim(),
        telegramChatId: document.getElementById('s-tg-chat').value.trim()
      };
      try {
        await window.DataService.saveSettings(payload);
        applyBranding();
        if (window.DataService.isCloudConnected()) {
          await window.DataService.syncAllFromCloud();
        }
        showToast('success', 'Pengaturan Disimpan', 'Konfigurasi Google Sheets & Automasi berhasil diperbarui.');
        renderSettingsView(container);
        refreshIcons();
      } catch (err) {
        applyBranding();
        showToast('warning', 'Disimpan Lokal', `Pengaturan tersimpan di browser, namun sinkronisasi cloud gagal: ${err.message}`);
      }
    });

    container.querySelectorAll('[data-run-auto]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await window.DataService.triggerCloudAutomation(btn.dataset.runAuto);
          showToast('success', 'Automasi Berhasil', res.message || 'Automasi Google Sheets telah dijalankan.');
        } catch (err) {
          showToast('warning', 'Info Automasi', err.message);
        }
      });
    });

    let uploadedLogoDataUrl = s.customLogoDataUrl || '';
    document.getElementById('s-logo-file').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        uploadedLogoDataUrl = reader.result;
        document.getElementById('logo-preview-img').src = uploadedLogoDataUrl;
        showToast('info', 'Logo Dipilih', 'Klik "Simpan Identitas & Kop Surat" untuk menerapkan logo.');
      };
      reader.readAsDataURL(file);
    });

    const resetLogoBtn = document.getElementById('btn-reset-logo');
    if (resetLogoBtn) {
      resetLogoBtn.addEventListener('click', async () => {
        uploadedLogoDataUrl = '';
        await window.DataService.saveSettings({ customLogoDataUrl: '' }).catch(() => {});
        applyBranding();
        showToast('success', 'Logo Direset', 'Kembali menggunakan Logo Puskesmas resmi.');
        renderSettingsView(container);
        refreshIcons();
      });
    }

    document.getElementById('settings-identity-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await window.DataService.saveSettings({
          namaPuskesmas: document.getElementById('s-nama-pkm').value.trim(),
          tahunAnggaran: document.getElementById('s-tahun').value.trim(),
          alamat: document.getElementById('s-alamat').value.trim(),
          kepalaNama: document.getElementById('s-kepala-nama').value.trim(),
          kepalaNip: document.getElementById('s-kepala-nip').value.trim(),
          adminNama: document.getElementById('s-admin-nama').value.trim(),
          adminNip: document.getElementById('s-admin-nip').value.trim(),
          customLogoDataUrl: uploadedLogoDataUrl,
          soundEffects: document.getElementById('s-sound').checked
        });
      } catch (_) {}
      applyBranding();
      showActionSuccess('Identitas Disimpan!', 'Kop surat, logo, dan nama penandatangan telah diperbarui.', false);
      showToast('success', 'Berhasil Disimpan', 'Perubahan langsung berlaku di aplikasi, PDF, dan Excel.');
    });
  }

  // =========================================================================
  // INITIALIZATION & GLOBAL EVENT WIRING
  // =========================================================================
  function init() {
    window.DataService.ensureInitialized();
    applyBranding();
    refreshIcons();

    // Register Service Worker for Android PWA
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Login Form Events
    const togglePassBtn = document.getElementById('toggle-password-btn');
    const passInput = document.getElementById('login-password');
    togglePassBtn.addEventListener('click', () => {
      const show = passInput.type === 'password';
      passInput.type = show ? 'text' : 'password';
      togglePassBtn.innerHTML = `<i data-lucide="${show ? 'eye-off' : 'eye'}" width="18" height="18"></i>`;
      refreshIcons();
    });

    document.querySelectorAll('.demo-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.getElementById('login-username').value = chip.dataset.demoUser;
        document.getElementById('login-password').value = chip.dataset.demoPass;
        showToast('info', 'Akun Uji Coba Diisi', `Klik "Masuk Sekarang" untuk login sebagai ${chip.textContent.trim()}.`);
      });
    });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value;
      if (!username || !password) {
        showToast('warning', 'Data Belum Lengkap', 'Masukkan username dan kata sandi Anda.');
        return;
      }

      const btn = document.getElementById('login-submit-btn');
      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader-2" width="18" height="18" class="spin"></i><span>Memverifikasi Akun...</span>`;
      refreshIcons();

      try {
        const user = await window.DataService.login(username, password);
        showToast('success', 'Login Berhasil', `Selamat datang, ${user.role === 'admin' ? user.nama : user.poli}!`);
        enterApp(user);
      } catch (err) {
        showToast('error', 'Login Gagal', err.message || 'Username atau kata sandi salah.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="log-in" width="18" height="18"></i><span>Masuk Sekarang</span>`;
        refreshIcons();
      }
    });

    // Navigation Clicks (Sidebar & Android Bottom Nav)
    document.querySelectorAll('.nav-item[data-view], .bnav-btn[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.view));
    });

    // Mobile Drawer Toggle
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebar-overlay').classList.add('show');
    });
    document.getElementById('sidebar-overlay').addEventListener('click', closeMobileDrawer);

    // Topbar Notifications Button
    document.getElementById('topbar-notif-btn').addEventListener('click', () => navigate('notifikasi'));

    // Sync Now Button
    document.getElementById('sync-now-btn').addEventListener('click', async () => {
      const icon = document.getElementById('sync-icon');
      icon.classList.add('spin');
      try {
        const res = await window.DataService.syncAllFromCloud();
        applyBranding();
        navigate(state.view);
        showToast(
          res.mode === 'cloud' ? 'success' : 'info',
          res.mode === 'cloud' ? 'Sinkronisasi Google Sheets Selesai' : 'Mode Lokal Aktif',
          res.mode === 'cloud'
            ? 'Semua data usulan, harga, dan notifikasi terbaru berhasil dimuat.'
            : 'Saat ini menggunakan penyimpanan lokal. Hubungkan URL Google Apps Script di menu Pengaturan untuk sinkronisasi cloud.'
        );
      } catch (err) {
        showToast('error', 'Gagal Sinkronisasi', err.message);
      } finally {
        setTimeout(() => icon.classList.remove('spin'), 450);
      }
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
      window.DataService.logout();
      state.user = null;
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('login-screen').classList.remove('hidden');
      document.getElementById('login-password').value = '';
      showToast('info', 'Anda Telah Keluar', 'Sesi login berhasil ditutup dengan aman.');
    });

    // Restore Active Session if Logged In
    const existingSession = window.DataService.getSession();
    if (existingSession) {
      enterApp(existingSession);
    }
  }

  window.addEventListener('DOMContentLoaded', init);
})();
