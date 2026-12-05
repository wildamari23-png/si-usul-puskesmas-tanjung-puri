/* ==========================================================================
   SI-USUL UPTD Puskesmas Tanjung Puri
   Dual-Mode Data Service (Google Sheets via Apps Script + Instant Local Mode)
   ========================================================================== */

window.DataService = (() => {
  const KEYS = {
    USERS: 'siusul_ptp_users_v1',
    PROPOSALS: 'siusul_ptp_proposals_v1',
    NOTIFS: 'siusul_ptp_notifs_v1',
    SETTINGS: 'siusul_ptp_settings_v1',
    SESSION: 'siusul_ptp_session_v1'
  };

  function safeParse(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(fallback));
    } catch {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function saveLocal(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function ensureInitialized() {
    if (!localStorage.getItem(KEYS.USERS)) {
      saveLocal(KEYS.USERS, window.SIUSUL_CONFIG.DEFAULT_USERS);
    }
    if (!localStorage.getItem(KEYS.PROPOSALS)) {
      saveLocal(KEYS.PROPOSALS, window.SIUSUL_CONFIG.SAMPLE_PROPOSALS);
    }
    if (!localStorage.getItem(KEYS.NOTIFS)) {
      saveLocal(KEYS.NOTIFS, window.SIUSUL_CONFIG.SAMPLE_NOTIFICATIONS);
    }
    if (!localStorage.getItem(KEYS.SETTINGS)) {
      saveLocal(KEYS.SETTINGS, window.SIUSUL_CONFIG.DEFAULT_SETTINGS);
    }
  }

  function getSettings() {
    ensureInitialized();
    return Object.assign({}, window.SIUSUL_CONFIG.DEFAULT_SETTINGS, safeParse(KEYS.SETTINGS, window.SIUSUL_CONFIG.DEFAULT_SETTINGS));
  }

  function isCloudConnected() {
    const s = getSettings();
    return Boolean(s.gasUrl && s.gasUrl.trim().startsWith('https://script.google.com/'));
  }

  async function callGasApi(action, payload = {}) {
    const settings = getSettings();
    if (!isCloudConnected()) {
      return null;
    }
    const res = await fetch(settings.gasUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, payload })
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Gagal menghubungi Google Apps Script`);
    }
    const json = await res.json();
    if (json && json.ok === false) {
      throw new Error(json.error || 'Terjadi kesalahan pada Google Sheets backend');
    }
    return json;
  }

  function generateProposalNumber(kelompok, existingList, tahun) {
    const code = kelompok === 'MODAL' ? 'MD' : 'BJ';
    const prefix = `USL/PTP/${tahun || '2026'}/${code}/`;
    const nums = existingList
      .filter((p) => (p.nomorUsulan || '').startsWith(prefix))
      .map((p) => parseInt((p.nomorUsulan || '').split('/').pop(), 10))
      .filter((n) => !Number.isNaN(n));
    const nextNum = (nums.length ? Math.max(...nums) : 0) + 1;
    return `${prefix}${String(nextNum).padStart(3, '0')}`;
  }

  // Local + Cloud Sync
  async function syncAllFromCloud() {
    ensureInitialized();
    if (!isCloudConnected()) {
      return {
        mode: 'local',
        users: safeParse(KEYS.USERS, window.SIUSUL_CONFIG.DEFAULT_USERS),
        proposals: safeParse(KEYS.PROPOSALS, window.SIUSUL_CONFIG.SAMPLE_PROPOSALS),
        notifications: safeParse(KEYS.NOTIFS, window.SIUSUL_CONFIG.SAMPLE_NOTIFICATIONS),
        settings: getSettings()
      };
    }

    const data = await callGasApi('getAllData');
    if (data) {
      if (Array.isArray(data.users) && data.users.length) saveLocal(KEYS.USERS, data.users);
      if (Array.isArray(data.proposals)) saveLocal(KEYS.PROPOSALS, data.proposals);
      if (Array.isArray(data.notifications)) saveLocal(KEYS.NOTIFS, data.notifications);
      if (data.settings && typeof data.settings === 'object') {
        const merged = Object.assign({}, getSettings(), data.settings);
        saveLocal(KEYS.SETTINGS, merged);
      }
    }
    return {
      mode: 'cloud',
      users: safeParse(KEYS.USERS, []),
      proposals: safeParse(KEYS.PROPOSALS, []),
      notifications: safeParse(KEYS.NOTIFS, []),
      settings: getSettings()
    };
  }

  async function login(username, password) {
    ensureInitialized();
    const uClean = String(username || '').trim().toLowerCase();
    const pClean = String(password || '').trim();

    if (isCloudConnected()) {
      try {
        const res = await callGasApi('login', { username: uClean, password: pClean });
        if (res && res.user) {
          saveLocal(KEYS.SESSION, res.user);
          await syncAllFromCloud();
          return res.user;
        }
      } catch (err) {
        throw err;
      }
    }

    const users = safeParse(KEYS.USERS, window.SIUSUL_CONFIG.DEFAULT_USERS);
    const found = users.find(
      (u) => u.username.toLowerCase() === uClean && u.password === pClean && u.active !== false
    );
    if (!found) {
      throw new Error('Username atau kata sandi tidak sesuai, atau akun sedang dinonaktifkan.');
    }
    const sessionUser = { ...found };
    delete sessionUser.password;
    saveLocal(KEYS.SESSION, sessionUser);
    return sessionUser;
  }

  function getSession() {
    ensureInitialized();
    try {
      const raw = localStorage.getItem(KEYS.SESSION);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function logout() {
    localStorage.removeItem(KEYS.SESSION);
  }

  function getUsers() {
    ensureInitialized();
    return safeParse(KEYS.USERS, window.SIUSUL_CONFIG.DEFAULT_USERS);
  }

  function getProposals() {
    ensureInitialized();
    return safeParse(KEYS.PROPOSALS, window.SIUSUL_CONFIG.SAMPLE_PROPOSALS);
  }

  function getNotifications() {
    ensureInitialized();
    return safeParse(KEYS.NOTIFS, window.SIUSUL_CONFIG.SAMPLE_NOTIFICATIONS);
  }

  async function addNotification(notif) {
    const list = getNotifications();
    const entry = {
      id: 'NTF-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      targetRole: notif.targetRole || 'all',
      targetUser: notif.targetUser || '',
      type: notif.type || 'info',
      title: notif.title,
      message: notif.message,
      createdAt: new Date().toISOString(),
      read: false
    };
    list.unshift(entry);
    saveLocal(KEYS.NOTIFS, list.slice(0, 120));
    if (isCloudConnected()) {
      try { await callGasApi('addNotification', entry); } catch (_) {}
    }
    return entry;
  }

  async function markAllNotificationsRead(user) {
    const list = getNotifications().map((n) => {
      const match =
        user.role === 'admin'
          ? n.targetRole === 'admin' || n.targetRole === 'all' || n.targetUser === user.username
          : n.targetUser === user.username || n.targetRole === 'all';
      return match ? { ...n, read: true } : n;
    });
    saveLocal(KEYS.NOTIFS, list);
    if (isCloudConnected()) {
      try { await callGasApi('markNotifsRead', { username: user.username, role: user.role }); } catch (_) {}
    }
    return list;
  }

  async function createProposal(payload, currentUser) {
    const list = getProposals();
    const settings = getSettings();
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);

    // Ensure Poli user CANNOT inject price directly
    const isAdmin = currentUser.role === 'admin';
    const hargaSatuan = isAdmin ? Number(payload.hargaSatuan || 0) : 0;
    const volume = Number(payload.volume || 1);

    const record = {
      id: 'USL-' + Date.now(),
      nomorUsulan: generateProposalNumber(payload.kelompok, list, settings.tahunAnggaran),
      tanggal: today,
      poli: isAdmin && payload.poli ? payload.poli : currentUser.poli,
      pengusul: currentUser.nama,
      username: currentUser.username,
      kelompok: payload.kelompok, // 'BARJAS' or 'MODAL'
      subKategori: payload.subKategori,
      namaBarang: payload.namaBarang.trim(),
      spesifikasi: payload.spesifikasi.trim(),
      volume,
      satuan: payload.satuan,
      prioritas: payload.prioritas,
      waktuDibutuhkan: payload.waktuDibutuhkan,
      justifikasi: payload.justifikasi.trim(),
      hargaSatuan,
      totalHarga: hargaSatuan * volume,
      referensiHarga: isAdmin ? (payload.referensiHarga || '') : '',
      status: 'Menunggu',
      catatanAdmin: '',
      updatedAt: nowIso
    };

    if (isCloudConnected()) {
      const res = await callGasApi('createProposal', record);
      if (res && res.proposal) {
        Object.assign(record, res.proposal);
      }
    }

    list.unshift(record);
    saveLocal(KEYS.PROPOSALS, list);

    await addNotification({
      targetRole: 'admin',
      targetUser: 'admin',
      type: 'info',
      title: `Usulan ${record.kelompok === 'MODAL' ? 'Modal' : 'Barjas'} Baru dari ${record.poli}`,
      message: `${record.namaBarang} (${record.volume} ${record.satuan}) — Nomor ${record.nomorUsulan}. Silakan tinjau & input harga satuan.`
    });

    return record;
  }

  async function updateProposal(id, updates, currentUser) {
    const list = getProposals();
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Data usulan tidak ditemukan.');

    const existing = list[idx];
    const isAdmin = currentUser.role === 'admin';

    // Poli users cannot edit price or status
    const safeUpdates = { ...updates };
    if (!isAdmin) {
      delete safeUpdates.hargaSatuan;
      delete safeUpdates.totalHarga;
      delete safeUpdates.referensiHarga;
      delete safeUpdates.status;
      delete safeUpdates.catatanAdmin;
      // If editing a Revisi item, reset back to Menunggu for admin review
      if (existing.status === 'Revisi') {
        safeUpdates.status = 'Menunggu';
      }
    }

    const updated = {
      ...existing,
      ...safeUpdates,
      volume: Number(safeUpdates.volume !== undefined ? safeUpdates.volume : existing.volume),
      hargaSatuan: Number(safeUpdates.hargaSatuan !== undefined ? safeUpdates.hargaSatuan : existing.hargaSatuan || 0),
      updatedAt: new Date().toISOString()
    };
    updated.totalHarga = updated.volume * updated.hargaSatuan;

    if (isCloudConnected()) {
      await callGasApi('updateProposal', updated);
    }

    list[idx] = updated;
    saveLocal(KEYS.PROPOSALS, list);

    if (isAdmin && (updates.hargaSatuan !== undefined || updates.status !== undefined)) {
      const statusLabel = updated.status;
      const hargaInfo = updated.hargaSatuan > 0
        ? ` | Harga Satuan: Rp ${updated.hargaSatuan.toLocaleString('id-ID')}`
        : '';
      await addNotification({
        targetRole: 'poli',
        targetUser: updated.username,
        type: statusLabel === 'Disetujui' ? 'success' : statusLabel === 'Ditolak' ? 'error' : 'warning',
        title: `Update Usulan ${updated.nomorUsulan} (${statusLabel})`,
        message: `${updated.namaBarang}${hargaInfo}${updated.catatanAdmin ? ' — Catatan: ' + updated.catatanAdmin : ''}`
      });
    } else if (!isAdmin) {
      await addNotification({
        targetRole: 'admin',
        targetUser: 'admin',
        type: 'info',
        title: `Usulan Diperbarui oleh ${updated.poli}`,
        message: `${updated.nomorUsulan} (${updated.namaBarang}) telah diperbarui oleh pengusul.`
      });
    }

    return updated;
  }

  async function deleteProposal(id) {
    const list = getProposals();
    const target = list.find((p) => p.id === id);
    if (!target) throw new Error('Data usulan tidak ditemukan.');

    if (isCloudConnected()) {
      await callGasApi('deleteProposal', { id });
    }

    const next = list.filter((p) => p.id !== id);
    saveLocal(KEYS.PROPOSALS, next);
    return target;
  }

  async function saveUser(userObj) {
    const list = getUsers();
    const cleanUser = {
      id: userObj.id || 'u-' + Date.now(),
      username: userObj.username.trim().toLowerCase(),
      password: userObj.password,
      nama: userObj.nama.trim(),
      poli: userObj.poli.trim(),
      role: userObj.role || 'poli',
      active: userObj.active !== false
    };

    const existingIdx = list.findIndex((u) => u.id === cleanUser.id);
    const duplicateUsername = list.find(
      (u) => u.username.toLowerCase() === cleanUser.username && u.id !== cleanUser.id
    );
    if (duplicateUsername) {
      throw new Error(`Username "${cleanUser.username}" sudah digunakan.`);
    }

    if (existingIdx >= 0) {
      if (!cleanUser.password) cleanUser.password = list[existingIdx].password;
      list[existingIdx] = cleanUser;
    } else {
      if (!cleanUser.password) throw new Error('Kata sandi wajib diisi untuk akun baru.');
      list.push(cleanUser);
    }

    if (isCloudConnected()) {
      await callGasApi('saveUser', cleanUser);
    }

    saveLocal(KEYS.USERS, list);
    return cleanUser;
  }

  async function deleteUser(id) {
    const list = getUsers();
    const target = list.find((u) => u.id === id);
    if (!target) return;
    if (target.username === 'admin') {
      throw new Error('Akun admin utama tidak dapat dihapus.');
    }
    if (isCloudConnected()) {
      await callGasApi('deleteUser', { id });
    }
    saveLocal(KEYS.USERS, list.filter((u) => u.id !== id));
  }

  async function saveSettings(newSettings) {
    const merged = Object.assign({}, getSettings(), newSettings);
    saveLocal(KEYS.SETTINGS, merged);
    if (merged.gasUrl && merged.gasUrl.trim().startsWith('https://script.google.com/')) {
      try {
        await callGasApi('saveSettings', merged);
      } catch (err) {
        // Still keep saved locally so user can test URL
        throw err;
      }
    }
    return merged;
  }

  async function testCloudConnection(url) {
    const clean = String(url || '').trim();
    if (!clean.startsWith('https://script.google.com/')) {
      throw new Error('URL harus dimulai dengan https://script.google.com/macros/s/...');
    }
    const res = await fetch(clean, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'ping', payload: {} })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: URL tidak merespons dengan benar.`);
    const json = await res.json();
    if (!json || !json.ok) throw new Error(json?.error || 'Respons Apps Script tidak valid.');
    return json;
  }

  async function triggerCloudAutomation(automationType) {
    if (!isCloudConnected()) {
      throw new Error('Hubungkan Google Apps Script terlebih dahulu di menu Pengaturan untuk menjalankan automasi cloud.');
    }
    return await callGasApi('runAutomation', { type: automationType });
  }

  return {
    ensureInitialized,
    isCloudConnected,
    syncAllFromCloud,
    login,
    getSession,
    logout,
    getUsers,
    getProposals,
    getNotifications,
    addNotification,
    markAllNotificationsRead,
    createProposal,
    updateProposal,
    deleteProposal,
    saveUser,
    deleteUser,
    getSettings,
    saveSettings,
    testCloudConnection,
    triggerCloudAutomation
  };
})();
