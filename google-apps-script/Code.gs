/**
 * ============================================================================
 * SI-USUL UPTD PUSKESMAS TANJUNG PURI, KABUPATEN SINTANG
 * Google Apps Script Backend + Database Google Sheets + Full Automation
 * ============================================================================
 * Cara pasang:
 * 1. Buat Google Spreadsheet baru (misal: "DB_SI_USUL_PKM_Tanjung_Puri").
 * 2. Klik menu Extensions -> Apps Script.
 * 3. Hapus kode lama, tempel seluruh kode ini, lalu klik Save (Ctrl+S).
 * 4. Reload Google Sheet -> muncul menu "SI-USUL Puskesmas" -> klik "1. Setup Otomatis Semua Sheet".
 * 5. Klik Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Salin URL Web App -> tempel di menu Admin "Google Sheet & Automasi" pada aplikasi web.
 */

const SHEETS = {
  USULAN: 'Usulan',
  USERS: 'Users',
  NOTIF: 'Notifikasi',
  SETTINGS: 'Pengaturan',
  REKAP: 'Rekap_Anggaran',
  LOG: 'Log_Aktivitas'
};

const USULAN_HEADERS = [
  'id', 'nomorUsulan', 'tanggal', 'poli', 'pengusul', 'username',
  'kelompok', 'subKategori', 'namaBarang', 'spesifikasi', 'volume',
  'satuan', 'prioritas', 'waktuDibutuhkan', 'justifikasi',
  'hargaSatuan', 'totalHarga', 'referensiHarga', 'status',
  'catatanAdmin', 'updatedAt'
];

const USER_HEADERS = ['id', 'username', 'password', 'nama', 'poli', 'role', 'active'];
const NOTIF_HEADERS = ['id', 'targetRole', 'targetUser', 'type', 'title', 'message', 'createdAt', 'read'];
const SETTINGS_HEADERS = ['key', 'value'];
const LOG_HEADERS = ['timestamp', 'actor', 'action', 'detail'];

// ============================================================================
// CUSTOM MENU DI GOOGLE SHEETS
// ============================================================================
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('SI-USUL Puskesmas')
    .addItem('1. Setup Otomatis Semua Sheet & Akun', 'setupSpreadsheet')
    .addItem('2. Perbarui Rekap Anggaran (Barjas & Modal)', 'rebuildSummarySheet')
    .addSeparator()
    .addItem('3. Aktifkan Automasi Harian & Backup Mingguan', 'installAutomations')
    .addItem('4. Kirim Rekap Harian ke Admin Sekarang', 'sendDailyDigestToAdmin')
    .addItem('5. Buat Backup Data Usulan Sekarang', 'backupProposalsSheet')
    .addToUi();
}

// ============================================================================
// 1. AUTO-SETUP SPREADSHEET
// ============================================================================
function setupSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  ensureSheetWithHeaders(ss, SHEETS.USULAN, USULAN_HEADERS, '#0F766E');
  ensureSheetWithHeaders(ss, SHEETS.USERS, USER_HEADERS, '#1E293B');
  ensureSheetWithHeaders(ss, SHEETS.NOTIF, NOTIF_HEADERS, '#0891B2');
  ensureSheetWithHeaders(ss, SHEETS.SETTINGS, SETTINGS_HEADERS, '#4F46E5');
  ensureSheetWithHeaders(ss, SHEETS.LOG, LOG_HEADERS, '#475569');

  // Seed default users if empty
  const userSheet = ss.getSheetByName(SHEETS.USERS);
  if (userSheet.getLastRow() <= 1) {
    const defaultUsers = [
      ['u-admin', 'admin', 'admin123', 'Admin Pengadaan & Bendahara', 'Tim Pengadaan / Tata Usaha', 'admin', true],
      ['u-umum', 'poli_umum', 'poli123', 'Penanggung Jawab Poli Umum', 'Poli Umum', 'poli', true],
      ['u-gigi', 'poli_gigi', 'poli123', 'Penanggung Jawab Poli Gigi', 'Poli Gigi & Mulut', 'poli', true],
      ['u-kia', 'poli_kia', 'poli123', 'Penanggung Jawab Poli KIA/KB', 'Poli KIA & KB', 'poli', true],
      ['u-ugd', 'ugd', 'poli123', 'Penanggung Jawab UGD / Tindakan', 'Ruang UGD / Tindakan', 'poli', true],
      ['u-farmasi', 'farmasi', 'poli123', 'Penanggung Jawab Farmasi', 'Ruang Farmasi / Apotek', 'poli', true],
      ['u-lab', 'laboratorium', 'poli123', 'Penanggung Jawab Laboratorium', 'Laboratorium', 'poli', true],
      ['u-mtbs', 'poli_mtbs', 'poli123', 'Penanggung Jawab Poli MTBS/Anak', 'Poli MTBS & Imunisasi', 'poli', true],
      ['u-gizi', 'poli_gizi', 'poli123', 'Penanggung Jawab Gizi & Kesling', 'Gizi, Kesling & Promkes', 'poli', true],
      ['u-rm', 'rekam_medis', 'poli123', 'Penanggung Jawab Pendaftaran & RM', 'Pendaftaran & Rekam Medis', 'poli', true]
    ];
    userSheet.getRange(2, 1, defaultUsers.length, USER_HEADERS.length).setValues(defaultUsers);
  }

  // Seed default settings if empty
  const setSheet = ss.getSheetByName(SHEETS.SETTINGS);
  if (setSheet.getLastRow() <= 1) {
    const defaults = [
      ['tahunAnggaran', '2026'],
      ['namaPuskesmas', 'UPTD PUSKESMAS TANJUNG PURI'],
      ['alamat', 'Jl. Kesehatan, Kel. Tanjung Puri, Kec. Sintang, Kab. Sintang, Kalimantan Barat 78611'],
      ['kepalaNama', 'dr. H. Nama Kepala Puskesmas, M.Kes'],
      ['kepalaNip', '19780512 200604 1 008'],
      ['adminNama', 'Nama Pengurus Barang / PPK'],
      ['adminNip', '19860921 201101 2 012'],
      ['kotaTtd', 'Sintang'],
      ['autoEmailAdmin', Session.getActiveUser().getEmail() || ''],
      ['telegramBotToken', ''],
      ['telegramChatId', ''],
      ['webhookUrl', '']
    ];
    setSheet.getRange(2, 1, defaults.length, 2).setValues(defaults);
  }

  // Currency formatting on Usulan sheet
  const usulanSheet = ss.getSheetByName(SHEETS.USULAN);
  usulanSheet.getRange('P2:Q1000').setNumberFormat('"Rp "#,##0');

  rebuildSummarySheet();
  appendLog('SYSTEM', 'SETUP', 'Setup otomatis semua sheet berhasil.');

  try {
    SpreadsheetApp.getUi().alert('Setup Berhasil! Semua sheet database SI-USUL UPTD Puskesmas Tanjung Puri siap digunakan.');
  } catch (_) {}
}

function ensureSheetWithHeaders(ss, name, headers, headerColor) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    const hRange = sh.getRange(1, 1, 1, headers.length);
    hRange.setBackground(headerColor).setFontColor('#FFFFFF').setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.autoResizeColumns(1, headers.length);
  }
  return sh;
}

// ============================================================================
// HTTP ENDPOINTS (WEB APP REST API)
// ============================================================================
function doGet(e) {
  return jsonOut({
    ok: true,
    app: 'SI-USUL UPTD Puskesmas Tanjung Puri, Kabupaten Sintang',
    spreadsheetName: SpreadsheetApp.getActiveSpreadsheet().getName(),
    timestamp: new Date().toISOString()
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(15000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action || '';
    const payload = body.payload || {};

    let result = { ok: true };

    if (action === 'ping') {
      result.spreadsheetName = SpreadsheetApp.getActiveSpreadsheet().getName();
    } else if (action === 'login') {
      result = handleLogin(payload);
    } else if (action === 'getAllData') {
      result = handleGetAllData();
    } else if (action === 'createProposal') {
      result = handleCreateProposal(payload);
    } else if (action === 'updateProposal') {
      result = handleUpdateProposal(payload);
    } else if (action === 'deleteProposal') {
      result = handleDeleteProposal(payload);
    } else if (action === 'saveUser') {
      result = handleSaveUser(payload);
    } else if (action === 'deleteUser') {
      result = handleDeleteUser(payload);
    } else if (action === 'saveSettings') {
      result = handleSaveSettings(payload);
    } else if (action === 'addNotification') {
      result = handleAddNotification(payload);
    } else if (action === 'markNotifsRead') {
      result = handleMarkNotifsRead(payload);
    } else if (action === 'runAutomation') {
      result = handleRunAutomation(payload);
    } else {
      throw new Error('Action tidak dikenali: ' + action);
    }

    return jsonOut(result);
  } catch (err) {
    return jsonOut({ ok: false, error: err.message || String(err) });
  } finally {
    lock.releaseLock();
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================================
// CORE DATA HANDLERS
// ============================================================================
function readTable(sheetName, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ensureSheetWithHeaders(ss, sheetName, headers, '#0F766E');
  const lastRow = sh.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sh.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return rows
    .filter((r) => String(r[0] || '').trim() !== '')
    .map((r) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = r[i];
      });
      return obj;
    });
}

function getSettingsMap() {
  const rows = readTable(SHEETS.SETTINGS, SETTINGS_HEADERS);
  const map = {};
  rows.forEach((r) => {
    if (r.key) map[r.key] = r.value;
  });
  return map;
}

function handleLogin(payload) {
  const users = readTable(SHEETS.USERS, USER_HEADERS);
  const uClean = String(payload.username || '').trim().toLowerCase();
  const pClean = String(payload.password || '').trim();
  const found = users.find(
    (u) => String(u.username).toLowerCase() === uClean && String(u.password) === pClean && u.active !== false && String(u.active) !== 'false'
  );
  if (!found) {
    throw new Error('Username atau kata sandi salah, atau akun tidak aktif.');
  }
  const safeUser = Object.assign({}, found);
  delete safeUser.password;
  appendLog(safeUser.username, 'LOGIN', `Login berhasil (${safeUser.poli})`);
  return { ok: true, user: safeUser };
}

function handleGetAllData() {
  const users = readTable(SHEETS.USERS, USER_HEADERS).map((u) => {
    const copy = Object.assign({}, u);
    copy.active = copy.active !== false && String(copy.active) !== 'false';
    return copy;
  });
  const proposals = readTable(SHEETS.USULAN, USULAN_HEADERS).map((p) => {
    p.volume = Number(p.volume || 0);
    p.hargaSatuan = Number(p.hargaSatuan || 0);
    p.totalHarga = Number(p.totalHarga || p.volume * p.hargaSatuan);
    return p;
  }).reverse();
  const notifications = readTable(SHEETS.NOTIF, NOTIF_HEADERS).map((n) => {
    n.read = n.read === true || String(n.read) === 'true';
    return n;
  }).reverse();
  const settings = getSettingsMap();
  return { ok: true, users, proposals, notifications, settings };
}

function generateServerNomorUsulan(kelompok) {
  const settings = getSettingsMap();
  const tahun = settings.tahunAnggaran || String(new Date().getFullYear());
  const code = kelompok === 'MODAL' ? 'MD' : 'BJ';
  const prefix = `USL/PTP/${tahun}/${code}/`;
  const existing = readTable(SHEETS.USULAN, USULAN_HEADERS);
  const nums = existing
    .filter((p) => String(p.nomorUsulan || '').startsWith(prefix))
    .map((p) => parseInt(String(p.nomorUsulan).split('/').pop(), 10))
    .filter((n) => !isNaN(n));
  const next = (nums.length ? Math.max.apply(null, nums) : 0) + 1;
  return prefix + String(next).padStart(3, '0');
}

function handleCreateProposal(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ensureSheetWithHeaders(ss, SHEETS.USULAN, USULAN_HEADERS, '#0F766E');

  const record = Object.assign({}, payload);
  record.id = record.id || 'USL-' + Date.now();
  record.nomorUsulan = generateServerNomorUsulan(record.kelompok);
  record.volume = Number(record.volume || 1);
  record.hargaSatuan = Number(record.hargaSatuan || 0);
  record.totalHarga = record.volume * record.hargaSatuan;
  record.status = record.status || 'Menunggu';
  record.updatedAt = new Date().toISOString();

  const row = USULAN_HEADERS.map((h) => record[h] !== undefined ? record[h] : '');
  sh.appendRow(row);
  const lastRow = sh.getLastRow();
  sh.getRange(lastRow, 16, 1, 2).setNumberFormat('"Rp "#,##0');

  rebuildSummarySheet();
  appendLog(record.username || record.poli, 'CREATE_USULAN', `${record.nomorUsulan} - ${record.namaBarang}`);

  // AUTOMATION: Notify Admin immediately via Email / Telegram / Webhook
  dispatchExternalNotifications(
    `[SI-USUL PTP] Usulan ${record.kelompok === 'MODAL' ? 'Belanja Modal' : 'Barjas'} Baru: ${record.nomorUsulan}`,
    `Usulan pengadaan baru telah masuk:\n` +
    `- Nomor: ${record.nomorUsulan}\n` +
    `- Poli/Unit: ${record.poli}\n` +
    `- Kelompok: ${record.kelompok === 'MODAL' ? 'Belanja Modal' : 'Belanja Barang & Jasa (Barjas)'}\n` +
    `- Nama Barang: ${record.namaBarang}\n` +
    `- Volume: ${record.volume} ${record.satuan}\n` +
    `- Prioritas: ${record.prioritas}\n` +
    `- Justifikasi: ${record.justifikasi}\n\n` +
    `Silakan buka aplikasi SI-USUL UPTD Puskesmas Tanjung Puri untuk menginput harga satuan & verifikasi.`,
    { event: 'proposal_created', proposal: record }
  );

  return { ok: true, proposal: record };
}

function handleUpdateProposal(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ensureSheetWithHeaders(ss, SHEETS.USULAN, USULAN_HEADERS, '#0F766E');
  const lastRow = sh.getLastRow();
  if (lastRow <= 1) throw new Error('Data usulan kosong.');

  const ids = sh.getRange(2, 1, lastRow - 1, 1).getValues().map((r) => String(r[0]));
  const idx = ids.indexOf(String(payload.id));
  if (idx === -1) throw new Error('ID usulan tidak ditemukan.');

  const record = Object.assign({}, payload);
  record.volume = Number(record.volume || 1);
  record.hargaSatuan = Number(record.hargaSatuan || 0);
  record.totalHarga = record.volume * record.hargaSatuan;
  record.updatedAt = new Date().toISOString();

  const rowValues = USULAN_HEADERS.map((h) => record[h] !== undefined ? record[h] : '');
  sh.getRange(idx + 2, 1, 1, USULAN_HEADERS.length).setValues([rowValues]);
  sh.getRange(idx + 2, 16, 1, 2).setNumberFormat('"Rp "#,##0');

  rebuildSummarySheet();
  appendLog('UPDATE', 'UPDATE_USULAN', `${record.nomorUsulan} | Status: ${record.status} | Harga: Rp ${record.hargaSatuan}`);

  dispatchExternalNotifications(
    `[SI-USUL PTP] Update Usulan ${record.nomorUsulan} (${record.status})`,
    `Usulan ${record.nomorUsulan} (${record.namaBarang} - ${record.poli}) diperbarui:\n` +
    `- Status: ${record.status}\n` +
    `- Harga Satuan: Rp ${record.hargaSatuan.toLocaleString('id-ID')}\n` +
    `- Total Harga: Rp ${record.totalHarga.toLocaleString('id-ID')}\n` +
    `- Catatan Admin: ${record.catatanAdmin || '-'}`,
    { event: 'proposal_updated', proposal: record }
  );

  return { ok: true, proposal: record };
}

function handleDeleteProposal(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEETS.USULAN);
  if (!sh || sh.getLastRow() <= 1) return { ok: true };
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((r) => String(r[0]));
  const idx = ids.indexOf(String(payload.id));
  if (idx >= 0) {
    sh.deleteRow(idx + 2);
    rebuildSummarySheet();
    appendLog('USER', 'DELETE_USULAN', `Menghapus ID ${payload.id}`);
  }
  return { ok: true };
}

function handleSaveUser(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ensureSheetWithHeaders(ss, SHEETS.USERS, USER_HEADERS, '#1E293B');
  const lastRow = sh.getLastRow();
  const ids = lastRow > 1 ? sh.getRange(2, 1, lastRow - 1, 1).getValues().map((r) => String(r[0])) : [];
  const idx = ids.indexOf(String(payload.id));
  const rowValues = USER_HEADERS.map((h) => payload[h] !== undefined ? payload[h] : '');

  if (idx >= 0) {
    sh.getRange(idx + 2, 1, 1, USER_HEADERS.length).setValues([rowValues]);
  } else {
    sh.appendRow(rowValues);
  }
  appendLog('admin', 'SAVE_USER', `Akun ${payload.username} (${payload.poli})`);
  return { ok: true };
}

function handleDeleteUser(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEETS.USERS);
  if (!sh || sh.getLastRow() <= 1) return { ok: true };
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((r) => String(r[0]));
  const idx = ids.indexOf(String(payload.id));
  if (idx >= 0) {
    sh.deleteRow(idx + 2);
    appendLog('admin', 'DELETE_USER', `Menghapus user ID ${payload.id}`);
  }
  return { ok: true };
}

function handleSaveSettings(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ensureSheetWithHeaders(ss, SHEETS.SETTINGS, SETTINGS_HEADERS, '#4F46E5');
  const current = getSettingsMap();
  const merged = Object.assign({}, current, payload);
  // Avoid storing giant base64 image in a single cell if > 45000 chars
  if (merged.customLogoDataUrl && String(merged.customLogoDataUrl).length > 45000) {
    delete merged.customLogoDataUrl;
  }

  sh.clearContents();
  sh.getRange(1, 1, 1, 2).setValues([SETTINGS_HEADERS]).setBackground('#4F46E5').setFontColor('#FFFFFF').setFontWeight('bold');
  const entries = Object.keys(merged).map((k) => [k, merged[k]]);
  if (entries.length) {
    sh.getRange(2, 1, entries.length, 2).setValues(entries);
  }
  appendLog('admin', 'SAVE_SETTINGS', 'Pengaturan sistem diperbarui.');
  return { ok: true };
}

function handleAddNotification(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ensureSheetWithHeaders(ss, SHEETS.NOTIF, NOTIF_HEADERS, '#0891B2');
  sh.appendRow(NOTIF_HEADERS.map((h) => payload[h] !== undefined ? payload[h] : ''));
  return { ok: true };
}

function handleMarkNotifsRead(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEETS.NOTIF);
  if (!sh || sh.getLastRow() <= 1) return { ok: true };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, NOTIF_HEADERS.length).getValues();
  rows.forEach((r, i) => {
    const targetRole = String(r[1]);
    const targetUser = String(r[2]);
    const match = payload.role === 'admin'
      ? (targetRole === 'admin' || targetRole === 'all' || targetUser === payload.username)
      : (targetUser === payload.username || targetRole === 'all');
    if (match) sh.getRange(i + 2, 8).setValue(true);
  });
  return { ok: true };
}

function handleRunAutomation(payload) {
  if (payload.type === 'rebuild_summary') {
    rebuildSummarySheet();
    return { ok: true, message: 'Sheet Rekap_Anggaran (Barjas & Modal) berhasil diperbarui otomatis.' };
  }
  if (payload.type === 'send_digest') {
    sendDailyDigestToAdmin();
    return { ok: true, message: 'Rekap harian telah dikirim ke Email/Telegram Admin.' };
  }
  if (payload.type === 'backup_sheet') {
    const name = backupProposalsSheet();
    return { ok: true, message: 'Backup otomatis dibuat pada tab: ' + name };
  }
  throw new Error('Jenis automasi tidak dikenal.');
}

// ============================================================================
// AUTOMATION ENGINE: REKAP OTOMATIS, EMAIL, TELEGRAM, WEBHOOK, BACKUP, TRIGGERS
// ============================================================================
function rebuildSummarySheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEETS.REKAP);
  if (!sh) sh = ss.insertSheet(SHEETS.REKAP);
  sh.clear();

  const proposals = readTable(SHEETS.USULAN, USULAN_HEADERS);
  const barjas = proposals.filter((p) => p.kelompok === 'BARJAS');
  const modal = proposals.filter((p) => p.kelompok === 'MODAL');

  const barjasSum = barjas.reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);
  const modalSum = modal.reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);

  sh.getRange('A1:F1').merge().setValue('REKAPITULASI OTOMATIS USULAN PENGADAAN — UPTD PUSKESMAS TANJUNG PURI KAB. SINTANG')
    .setFontWeight('bold').setFontSize(12).setBackground('#0F766E').setFontColor('#FFFFFF');
  sh.getRange('A2:F2').merge().setValue('Terakhir diperbarui otomatis: ' + new Date().toLocaleString('id-ID'));

  sh.getRange('A4:F4').setValues([['No', 'Kelompok Belanja', 'Jumlah Item', 'Disetujui', 'Belum Ada Harga', 'Total Estimasi (Rp)']])
    .setFontWeight('bold').setBackground('#1E293B').setFontColor('#FFFFFF');

  const rows = [
    [1, 'Belanja Barang dan Jasa (Barjas)', barjas.length, barjas.filter((p) => p.status === 'Disetujui').length, barjas.filter((p) => Number(p.hargaSatuan || 0) <= 0).length, barjasSum],
    [2, 'Belanja Modal', modal.length, modal.filter((p) => p.status === 'Disetujui').length, modal.filter((p) => Number(p.hargaSatuan || 0) <= 0).length, modalSum],
    ['', 'TOTAL KESELURUHAN', proposals.length, proposals.filter((p) => p.status === 'Disetujui').length, proposals.filter((p) => Number(p.hargaSatuan || 0) <= 0).length, barjasSum + modalSum]
  ];
  sh.getRange(5, 1, rows.length, 6).setValues(rows);
  sh.getRange('F5:F7').setNumberFormat('"Rp "#,##0');
  sh.getRange('A7:F7').setFontWeight('bold').setBackground('#CCFBF1');

  // Breakdown per Poli
  const byPoli = {};
  proposals.forEach((p) => {
    const k = p.poli || 'Lainnya';
    if (!byPoli[k]) byPoli[k] = { bj: 0, md: 0, total: 0, rp: 0 };
    if (p.kelompok === 'MODAL') byPoli[k].md++;
    else byPoli[k].bj++;
    byPoli[k].total++;
    byPoli[k].rp += Number(p.volume || 0) * Number(p.hargaSatuan || 0);
  });

  sh.getRange('A10:F10').setValues([['No', 'Poli / Unit', 'Item Barjas', 'Item Modal', 'Total Item', 'Estimasi Total (Rp)']])
    .setFontWeight('bold').setBackground('#0F766E').setFontColor('#FFFFFF');
  const poliKeys = Object.keys(byPoli);
  if (poliKeys.length) {
    const pRows = poliKeys.map((k, idx) => [idx + 1, k, byPoli[k].bj, byPoli[k].md, byPoli[k].total, byPoli[k].rp]);
    sh.getRange(11, 1, pRows.length, 6).setValues(pRows);
    sh.getRange(11, 6, pRows.length, 1).setNumberFormat('"Rp "#,##0');
  }
  sh.autoResizeColumns(1, 6);
}

function dispatchExternalNotifications(subject, textBody, webhookPayload) {
  const s = getSettingsMap();

  // 1. Email Automation
  if (s.autoEmailAdmin && String(s.autoEmailAdmin).includes('@')) {
    try {
      MailApp.sendEmail({
        to: String(s.autoEmailAdmin).trim(),
        subject: subject,
        body: textBody
      });
    } catch (e) {
      appendLog('AUTOMATION', 'EMAIL_ERROR', String(e));
    }
  }

  // 2. Telegram Bot Automation
  if (s.telegramBotToken && s.telegramChatId) {
    try {
      UrlFetchApp.fetch(`https://api.telegram.org/bot${String(s.telegramBotToken).trim()}/sendMessage`, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({
          chat_id: String(s.telegramChatId).trim(),
          text: `${subject}\n\n${textBody}`
        }),
        muteHttpExceptions: true
      });
    } catch (e) {
      appendLog('AUTOMATION', 'TELEGRAM_ERROR', String(e));
    }
  }

  // 3. Generic Webhook Automation (WhatsApp gateway / n8n / Make)
  if (s.webhookUrl && String(s.webhookUrl).startsWith('http')) {
    try {
      UrlFetchApp.fetch(String(s.webhookUrl).trim(), {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(Object.assign({ subject, message: textBody, timestamp: new Date().toISOString() }, webhookPayload || {})),
        muteHttpExceptions: true
      });
    } catch (e) {
      appendLog('AUTOMATION', 'WEBHOOK_ERROR', String(e));
    }
  }
}

function sendDailyDigestToAdmin() {
  const proposals = readTable(SHEETS.USULAN, USULAN_HEADERS);
  const barjas = proposals.filter((p) => p.kelompok === 'BARJAS');
  const modal = proposals.filter((p) => p.kelompok === 'MODAL');
  const unpriced = proposals.filter((p) => Number(p.hargaSatuan || 0) <= 0 && p.status !== 'Ditolak');
  const pending = proposals.filter((p) => p.status === 'Menunggu');

  const barjasSum = barjas.reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);
  const modalSum = modal.reduce((s, p) => s + Number(p.volume || 0) * Number(p.hargaSatuan || 0), 0);

  const msg =
    `Ringkasan Harian Usulan Pengadaan — UPTD Puskesmas Tanjung Puri, Kab. Sintang\n` +
    `Tanggal: ${new Date().toLocaleDateString('id-ID')}\n\n` +
    `- Total Usulan Masuk: ${proposals.length} item\n` +
    `- Belanja Barang & Jasa (Barjas): ${barjas.length} item (Rp ${barjasSum.toLocaleString('id-ID')})\n` +
    `- Belanja Modal: ${modal.length} item (Rp ${modalSum.toLocaleString('id-ID')})\n` +
    `- Grand Total Estimasi: Rp ${(barjasSum + modalSum).toLocaleString('id-ID')}\n\n` +
    `Perlu Tindak Lanjut Admin:\n` +
    `- Belum diinput harga satuan: ${unpriced.length} item\n` +
    `- Berstatus Menunggu Verifikasi: ${pending.length} item`;

  dispatchExternalNotifications('[REKAP HARIAN] SI-USUL UPTD Puskesmas Tanjung Puri', msg, {
    event: 'daily_digest',
    total: proposals.length,
    unpriced: unpriced.length,
    pending: pending.length
  });
  appendLog('AUTOMATION', 'DAILY_DIGEST', `Rekap dikirim (${proposals.length} item).`);
}

function backupProposalsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const src = ss.getSheetByName(SHEETS.USULAN);
  if (!src) return '-';
  const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmm');
  const backupName = 'Backup_' + stamp;
  const copy = src.copyTo(ss);
  copy.setName(backupName);

  // Keep only latest 4 backup tabs to keep spreadsheet tidy
  const backups = ss.getSheets().filter((s) => s.getName().startsWith('Backup_'));
  if (backups.length > 4) {
    for (let i = 0; i < backups.length - 4; i++) {
      ss.deleteSheet(backups[i]);
    }
  }
  appendLog('AUTOMATION', 'BACKUP', 'Backup dibuat: ' + backupName);
  return backupName;
}

function installAutomations() {
  // Remove old duplicate triggers
  ScriptApp.getProjectTriggers().forEach((t) => {
    const fn = t.getHandlerFunction();
    if (fn === 'sendDailyDigestToAdmin' || fn === 'backupProposalsSheet') {
      ScriptApp.deleteTrigger(t);
    }
  });

  // Trigger 1: Daily Digest at 08:00 WIB
  ScriptApp.newTrigger('sendDailyDigestToAdmin')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();

  // Trigger 2: Weekly Backup every Sunday 23:00 WIB
  ScriptApp.newTrigger('backupProposalsSheet')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(23)
    .create();

  appendLog('AUTOMATION', 'INSTALL_TRIGGERS', 'Trigger rekap harian (08:00) & backup mingguan aktif.');
  try {
    SpreadsheetApp.getUi().alert('Automasi Aktif!\n1. Rekap Harian ke Admin setiap jam 08:00.\n2. Backup Otomatis Spreadsheet setiap hari Minggu jam 23:00.');
  } catch (_) {}
}

function appendLog(actor, action, detail) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ensureSheetWithHeaders(ss, SHEETS.LOG, LOG_HEADERS, '#475569');
  sh.appendRow([new Date().toISOString(), actor, action, detail]);
}
