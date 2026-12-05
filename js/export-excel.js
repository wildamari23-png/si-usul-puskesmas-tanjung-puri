/* ==========================================================================
   SI-USUL UPTD Puskesmas Tanjung Puri, Kabupaten Sintang
   Formatted Multi-Sheet Excel (.xlsx) Exporter using ExcelJS (NOT CSV!)
   ========================================================================== */

window.ExportHelpers = {
  formatDateIndo(dateObj = new Date()) {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  },

  formatRupiah(num) {
    const n = Number(num || 0);
    return 'Rp ' + n.toLocaleString('id-ID');
  },

  async getLogoPngDataUrl(customLogoDataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 240;
          canvas.height = 240;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, 240, 240);
          ctx.drawImage(img, 0, 0, 240, 240);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);

      if (customLogoDataUrl && customLogoDataUrl.startsWith('data:image/')) {
        img.src = customLogoDataUrl;
      } else {
        const svg = window.SIUSUL_CONFIG.DEFAULT_LOGO_SVG;
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      }
    });
  }
};

window.ExcelExporter = (() => {
  const THIN_BORDER = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
  };

  function colLetter(num) {
    let s = '';
    while (num > 0) {
      const m = (num - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      num = Math.floor((num - 1) / 26);
    }
    return s;
  }

  function addKopSurat(sheet, colCount, settings, docTitle, subTitle, logoId) {
    const lastCol = colLetter(colCount);

    if (logoId !== null) {
      sheet.addImage(logoId, {
        tl: { col: 0.25, row: 0.2 },
        ext: { width: 64, height: 64 }
      });
    }

    sheet.mergeCells(`A1:${lastCol}1`);
    const r1 = sheet.getCell('A1');
    r1.value = window.SIUSUL_CONFIG.INSTANSI_PEMDA;
    r1.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0F172A' } };
    r1.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 20;

    sheet.mergeCells(`A2:${lastCol}2`);
    const r2 = sheet.getCell('A2');
    r2.value = `${window.SIUSUL_CONFIG.INSTANSI_DINAS} — ${settings.namaPuskesmas || 'UPTD PUSKESMAS TANJUNG PURI'}`;
    r2.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F766E' } };
    r2.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(2).height = 24;

    sheet.mergeCells(`A3:${lastCol}3`);
    const r3 = sheet.getCell('A3');
    r3.value = settings.alamat || window.SIUSUL_CONFIG.ALAMAT_DEFAULT;
    r3.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF475569' } };
    r3.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(3).height = 18;

    // Double border line under Kop Surat
    for (let c = 1; c <= colCount; c++) {
      sheet.getCell(4, c).border = {
        top: { style: 'double', color: { argb: 'FF0F766E' } }
      };
    }
    sheet.getRow(4).height = 8;

    sheet.mergeCells(`A5:${lastCol}5`);
    const r5 = sheet.getCell('A5');
    r5.value = docTitle.toUpperCase();
    r5.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0F172A' } };
    r5.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(5).height = 22;

    sheet.mergeCells(`A6:${lastCol}6`);
    const r6 = sheet.getCell('A6');
    r6.value = subTitle;
    r6.font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };
    r6.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(6).height = 18;

    sheet.getRow(7).height = 10;
    return 8; // Next available row
  }

  function addSignatureBlock(sheet, startRow, colCount, settings, currentUser) {
    const r = startRow + 2;
    const rightStart = Math.max(4, colCount - 3);
    const rightEnd = colCount;
    const leftEnd = Math.min(4, rightStart - 1);

    const tgl = `${settings.kotaTtd || 'Sintang'}, ${window.ExportHelpers.formatDateIndo(new Date())}`;

    sheet.mergeCells(r, 1, r, leftEnd);
    sheet.getCell(r, 1).value = 'Mengetahui,';
    sheet.getCell(r, 1).alignment = { horizontal: 'center' };
    sheet.getCell(r, 1).font = { name: 'Calibri', size: 10.5 };

    sheet.mergeCells(r, rightStart, r, rightEnd);
    sheet.getCell(r, rightStart).value = tgl;
    sheet.getCell(r, rightStart).alignment = { horizontal: 'center' };
    sheet.getCell(r, rightStart).font = { name: 'Calibri', size: 10.5 };

    sheet.mergeCells(r + 1, 1, r + 1, leftEnd);
    sheet.getCell(r + 1, 1).value = `Kepala ${settings.namaPuskesmas || 'UPTD Puskesmas Tanjung Puri'}`;
    sheet.getCell(r + 1, 1).alignment = { horizontal: 'center' };
    sheet.getCell(r + 1, 1).font = { name: 'Calibri', size: 10.5, bold: true };

    const rightRoleTitle = currentUser.role === 'admin'
      ? 'Pengurus Barang / Tim Pengadaan'
      : `Penanggung Jawab ${currentUser.poli}`;
    sheet.mergeCells(r + 1, rightStart, r + 1, rightEnd);
    sheet.getCell(r + 1, rightStart).value = rightRoleTitle;
    sheet.getCell(r + 1, rightStart).alignment = { horizontal: 'center' };
    sheet.getCell(r + 1, rightStart).font = { name: 'Calibri', size: 10.5, bold: true };

    // Space for signature
    sheet.getRow(r + 2).height = 18;
    sheet.getRow(r + 3).height = 18;
    sheet.getRow(r + 4).height = 18;

    sheet.mergeCells(r + 5, 1, r + 5, leftEnd);
    sheet.getCell(r + 5, 1).value = settings.kepalaNama || 'Kepala Puskesmas';
    sheet.getCell(r + 5, 1).alignment = { horizontal: 'center' };
    sheet.getCell(r + 5, 1).font = { name: 'Calibri', size: 10.5, bold: true, underline: true };

    const rightSignerName = currentUser.role === 'admin'
      ? (settings.adminNama || currentUser.nama)
      : currentUser.nama;
    sheet.mergeCells(r + 5, rightStart, r + 5, rightEnd);
    sheet.getCell(r + 5, rightStart).value = rightSignerName;
    sheet.getCell(r + 5, rightStart).alignment = { horizontal: 'center' };
    sheet.getCell(r + 5, rightStart).font = { name: 'Calibri', size: 10.5, bold: true, underline: true };

    sheet.mergeCells(r + 6, 1, r + 6, leftEnd);
    sheet.getCell(r + 6, 1).value = `NIP. ${settings.kepalaNip || '-'}`;
    sheet.getCell(r + 6, 1).alignment = { horizontal: 'center' };
    sheet.getCell(r + 6, 1).font = { name: 'Calibri', size: 10 };

    if (currentUser.role === 'admin') {
      sheet.mergeCells(r + 6, rightStart, r + 6, rightEnd);
      sheet.getCell(r + 6, rightStart).value = `NIP. ${settings.adminNip || '-'}`;
      sheet.getCell(r + 6, rightStart).alignment = { horizontal: 'center' };
      sheet.getCell(r + 6, rightStart).font = { name: 'Calibri', size: 10 };
    }
  }

  function populateGroupSheet(workbook, sheetName, items, themeColor, zebraColor, title, settings, currentUser, logoId, includeKelompokCol = false) {
    const isAdmin = currentUser.role === 'admin';
    const sheet = workbook.addWorksheet(sheetName, {
      pageSetup: {
        paperSize: 9, // A4
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0
      },
      views: [{ state: 'frozen', ySplit: 8 }]
    });

    const columns = [
      { header: 'No', width: 5, align: 'center' },
      { header: 'No. Usulan', width: 22, align: 'center' },
      { header: 'Unit / Poli', width: 22, align: 'left' }
    ];
    if (includeKelompokCol) {
      columns.push({ header: 'Kelompok', width: 16, align: 'center' });
    }
    columns.push(
      { header: 'Sub-Kategori', width: 25, align: 'left' },
      { header: 'Nama Barang / Jasa', width: 32, align: 'left' },
      { header: 'Spesifikasi Teknis', width: 36, align: 'left' },
      { header: 'Vol', width: 8, align: 'center' },
      { header: 'Satuan', width: 11, align: 'center' }
    );
    if (isAdmin) {
      columns.push(
        { header: 'Harga Satuan (Rp)', width: 19, align: 'right' },
        { header: 'Jumlah Harga (Rp)', width: 21, align: 'right' },
        { header: 'Referensi Harga', width: 19, align: 'left' }
      );
    }
    columns.push(
      { header: 'Prioritas', width: 11, align: 'center' },
      { header: 'Waktu', width: 19, align: 'center' },
      { header: 'Justifikasi / Alasan', width: 34, align: 'left' },
      { header: 'Status', width: 13, align: 'center' },
      { header: 'Catatan Admin', width: 26, align: 'left' }
    );

    columns.forEach((col, i) => {
      sheet.getColumn(i + 1).width = col.width;
    });

    const subTitle = `Tahun Anggaran ${settings.tahunAnggaran || '2026'} • Dicetak pada ${window.ExportHelpers.formatDateIndo(new Date())}${isAdmin ? ' • Lengkap Estimasi Harga (Admin)' : ' • Pengajuan Unit: ' + currentUser.poli}`;
    const headerRowIdx = addKopSurat(sheet, columns.length, settings, title, subTitle, logoId);

    // Header Row Styling
    const headerRow = sheet.getRow(headerRowIdx);
    headerRow.height = 30;
    columns.forEach((col, i) => {
      const cell = headerRow.getCell(i + 1);
      cell.value = col.header;
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: themeColor } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = THIN_BORDER;
    });

    // Data Rows
    const dataStartRow = headerRowIdx + 1;
    let curRow = dataStartRow;

    const volColIdx = columns.findIndex((c) => c.header === 'Vol') + 1;
    const hargaColIdx = columns.findIndex((c) => c.header === 'Harga Satuan (Rp)') + 1;
    const totalColIdx = columns.findIndex((c) => c.header === 'Jumlah Harga (Rp)') + 1;

    if (!items.length) {
      sheet.mergeCells(curRow, 1, curRow, columns.length);
      const emptyCell = sheet.getCell(curRow, 1);
      emptyCell.value = 'Belum ada usulan pada kelompok ini.';
      emptyCell.alignment = { horizontal: 'center', vertical: 'middle' };
      emptyCell.font = { name: 'Calibri', size: 10.5, italic: true, color: { argb: 'FF64748B' } };
      emptyCell.border = THIN_BORDER;
      sheet.getRow(curRow).height = 26;
      curRow++;
    } else {
      items.forEach((item, idx) => {
        const values = [
          idx + 1,
          item.nomorUsulan || '-',
          item.poli || '-'
        ];
        if (includeKelompokCol) {
          values.push(item.kelompok === 'MODAL' ? 'Belanja Modal' : 'Barang & Jasa');
        }
        values.push(
          item.subKategori || '-',
          item.namaBarang || '-',
          item.spesifikasi || '-',
          Number(item.volume || 0),
          item.satuan || '-'
        );
        if (isAdmin) {
          const vLetter = colLetter(volColIdx);
          const hLetter = colLetter(hargaColIdx);
          values.push(
            Number(item.hargaSatuan || 0),
            { formula: `${vLetter}${curRow}*${hLetter}${curRow}`, result: Number(item.volume || 0) * Number(item.hargaSatuan || 0) },
            item.referensiHarga || (item.hargaSatuan > 0 ? 'Input Admin' : 'Belum Diinput')
          );
        }
        values.push(
          item.prioritas || 'Normal',
          item.waktuDibutuhkan || '-',
          item.justifikasi || '-',
          item.status || 'Menunggu',
          item.catatanAdmin || '-'
        );

        const row = sheet.getRow(curRow);
        const longestText = Math.max(
          String(item.spesifikasi || '').length,
          String(item.justifikasi || '').length,
          String(item.namaBarang || '').length
        );
        row.height = Math.max(24, Math.min(82, Math.ceil(longestText / 34) * 15 + 10));

        values.forEach((val, cIdx) => {
          const cell = row.getCell(cIdx + 1);
          cell.value = val;
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
          cell.alignment = {
            horizontal: columns[cIdx].align || 'left',
            vertical: 'top',
            wrapText: true
          };
          cell.border = THIN_BORDER;

          if (idx % 2 === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraColor } };
          }
          if (isAdmin && (cIdx + 1 === hargaColIdx || cIdx + 1 === totalColIdx)) {
            cell.numFmt = '"Rp "#,##0';
            if (cIdx + 1 === totalColIdx) {
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
            }
          }
        });
        curRow++;
      });

      // Subtotal Row (Admin gets total amount formula; Poli gets total item summary)
      const dataEndRow = curRow - 1;
      const sumRow = sheet.getRow(curRow);
      sumRow.height = 26;

      if (isAdmin) {
        sheet.mergeCells(curRow, 1, curRow, totalColIdx - 1);
        const lbl = sheet.getCell(curRow, 1);
        lbl.value = `TOTAL ${sheetName.toUpperCase()} (${items.length} ITEM)`;
        lbl.alignment = { horizontal: 'right', vertical: 'middle' };

        const totalColLtr = colLetter(totalColIdx);
        const totalCell = sheet.getCell(curRow, totalColIdx);
        const sumVal = items.reduce((acc, it) => acc + Number(it.volume || 0) * Number(it.hargaSatuan || 0), 0);
        totalCell.value = { formula: `SUM(${totalColLtr}${dataStartRow}:${totalColLtr}${dataEndRow})`, result: sumVal };
        totalCell.numFmt = '"Rp "#,##0';
        totalCell.alignment = { horizontal: 'right', vertical: 'middle' };

        for (let c = 1; c <= columns.length; c++) {
          const cell = sumRow.getCell(c);
          cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
          cell.border = THIN_BORDER;
        }
      } else {
        sheet.mergeCells(curRow, 1, curRow, columns.length);
        const lbl = sheet.getCell(curRow, 1);
        lbl.value = `JUMLAH ITEM USULAN ${sheetName.toUpperCase()}: ${items.length} ITEM (Harga Satuan akan diisi oleh Admin Pengadaan)`;
        lbl.alignment = { horizontal: 'center', vertical: 'middle' };
        lbl.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F766E' } };
        lbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDFA' } };
        lbl.border = THIN_BORDER;
      }
      curRow++;
    }

    addSignatureBlock(sheet, curRow, columns.length, settings, currentUser);
    return { totalRow: curRow - 1, totalColLetter: totalColIdx > 0 ? colLetter(totalColIdx) : null };
  }

  async function generateWorkbook(proposals, settings, currentUser, options = {}) {
    if (typeof window.ExcelJS === 'undefined') {
      throw new Error('Library ExcelJS belum termuat. Periksa koneksi internet Anda lalu muat ulang halaman.');
    }

    const isAdmin = currentUser.role === 'admin';
    const workbook = new window.ExcelJS.Workbook();
    workbook.creator = `${settings.namaPuskesmas || 'UPTD Puskesmas Tanjung Puri'} - SI-USUL`;
    workbook.created = new Date();

    const logoPng = await window.ExportHelpers.getLogoPngDataUrl(settings.customLogoDataUrl);
    const logoId = logoPng ? workbook.addImage({ base64: logoPng, extension: 'png' }) : null;

    const barjasItems = proposals.filter((p) => p.kelompok === 'BARJAS');
    const modalItems = proposals.filter((p) => p.kelompok === 'MODAL');

    // =========================================================================
    // SHEET 1: REKAPITULASI
    // =========================================================================
    const rekap = workbook.addWorksheet('Rekapitulasi', {
      pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    const rekapCols = isAdmin ? 6 : 5;
    const widths = isAdmin ? [6, 34, 14, 15, 16, 24] : [6, 36, 15, 16, 18];
    widths.forEach((w, idx) => (rekap.getColumn(idx + 1).width = w));

    let rRow = addKopSurat(
      rekap,
      rekapCols,
      settings,
      'REKAPITULASI USULAN PENGADAAN BARANG & JASA DAN BELANJA MODAL',
      `Tahun Anggaran ${settings.tahunAnggaran || '2026'} • ${options.scopeLabel || 'Semua Data Terfilter'} • Dicetak ${window.ExportHelpers.formatDateIndo(new Date())}`,
      logoId
    );

    // Table 1: Rekap per Kelompok Belanja
    rekap.mergeCells(rRow, 1, rRow, rekapCols);
    rekap.getCell(rRow, 1).value = 'A. RINGKASAN PER KELOMPOK BELANJA';
    rekap.getCell(rRow, 1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F766E' } };
    rekap.getRow(rRow).height = 22;
    rRow++;

    const rHeaders = isAdmin
      ? ['No', 'Kelompok Belanja', 'Jumlah Item', 'Disetujui', 'Menunggu', 'Estimasi Anggaran (Rp)']
      : ['No', 'Kelompok Belanja', 'Jumlah Item', 'Disetujui', 'Menunggu / Proses'];

    const rhRow = rekap.getRow(rRow);
    rhRow.height = 26;
    rHeaders.forEach((h, i) => {
      const c = rhRow.getCell(i + 1);
      c.value = h;
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = THIN_BORDER;
    });
    rRow++;

    const barjasTotal = barjasItems.reduce((s, x) => s + Number(x.volume || 0) * Number(x.hargaSatuan || 0), 0);
    const modalTotal = modalItems.reduce((s, x) => s + Number(x.volume || 0) * Number(x.hargaSatuan || 0), 0);

    const summaryRows = [
      {
        no: 1,
        label: 'Belanja Barang dan Jasa (Barjas)',
        count: barjasItems.length,
        approved: barjasItems.filter((x) => x.status === 'Disetujui').length,
        pending: barjasItems.filter((x) => x.status !== 'Disetujui' && x.status !== 'Ditolak').length,
        total: barjasTotal
      },
      {
        no: 2,
        label: 'Belanja Modal',
        count: modalItems.length,
        approved: modalItems.filter((x) => x.status === 'Disetujui').length,
        pending: modalItems.filter((x) => x.status !== 'Disetujui' && x.status !== 'Ditolak').length,
        total: modalTotal
      }
    ];

    const sumStartRow = rRow;
    summaryRows.forEach((sr, i) => {
      const row = rekap.getRow(rRow);
      row.height = 24;
      const vals = isAdmin
        ? [sr.no, sr.label, sr.count, sr.approved, sr.pending, sr.total]
        : [sr.no, sr.label, sr.count, sr.approved, sr.pending];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 10.5, bold: cIdx === 1 };
        cell.border = THIN_BORDER;
        cell.alignment = { horizontal: cIdx === 1 ? 'left' : cIdx === 5 ? 'right' : 'center', vertical: 'middle' };
        if (i === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        if (isAdmin && cIdx === 5) cell.numFmt = '"Rp "#,##0';
      });
      rRow++;
    });

    // Grand Total Row
    const gtRow = rekap.getRow(rRow);
    gtRow.height = 26;
    const gtVals = isAdmin
      ? [
          '',
          'TOTAL KESELURUHAN USULAN',
          { formula: `SUM(C${sumStartRow}:C${rRow - 1})`, result: proposals.length },
          { formula: `SUM(D${sumStartRow}:D${rRow - 1})`, result: summaryRows[0].approved + summaryRows[1].approved },
          { formula: `SUM(E${sumStartRow}:E${rRow - 1})`, result: summaryRows[0].pending + summaryRows[1].pending },
          { formula: `SUM(F${sumStartRow}:F${rRow - 1})`, result: barjasTotal + modalTotal }
        ]
      : [
          '',
          'TOTAL KESELURUHAN USULAN',
          { formula: `SUM(C${sumStartRow}:C${rRow - 1})`, result: proposals.length },
          { formula: `SUM(D${sumStartRow}:D${rRow - 1})`, result: summaryRows[0].approved + summaryRows[1].approved },
          { formula: `SUM(E${sumStartRow}:E${rRow - 1})`, result: summaryRows[0].pending + summaryRows[1].pending }
        ];
    gtVals.forEach((v, cIdx) => {
      const cell = gtRow.getCell(cIdx + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } };
      cell.border = THIN_BORDER;
      cell.alignment = { horizontal: cIdx === 1 ? 'left' : cIdx === 5 ? 'right' : 'center', vertical: 'middle' };
      if (isAdmin && cIdx === 5) cell.numFmt = '"Rp "#,##0';
    });
    rRow += 2;

    // Table 2: Rekap per Poli / Unit
    rekap.mergeCells(rRow, 1, rRow, rekapCols);
    rekap.getCell(rRow, 1).value = 'B. REKAPITULASI PER POLI / UNIT KERJA';
    rekap.getCell(rRow, 1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F766E' } };
    rekap.getRow(rRow).height = 22;
    rRow++;

    const pHeaders = isAdmin
      ? ['No', 'Poli / Unit Pengusul', 'Item Barjas', 'Item Modal', 'Total Item', 'Estimasi Total (Rp)']
      : ['No', 'Poli / Unit Pengusul', 'Item Barjas', 'Item Modal', 'Total Item'];
    const phRow = rekap.getRow(rRow);
    phRow.height = 25;
    pHeaders.forEach((h, i) => {
      const c = phRow.getCell(i + 1);
      c.value = h;
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = THIN_BORDER;
    });
    rRow++;

    const byPoli = {};
    proposals.forEach((p) => {
      const k = p.poli || 'Lainnya';
      if (!byPoli[k]) byPoli[k] = { barjas: 0, modal: 0, total: 0, rupiah: 0 };
      if (p.kelompok === 'MODAL') byPoli[k].modal++;
      else byPoli[k].barjas++;
      byPoli[k].total++;
      byPoli[k].rupiah += Number(p.volume || 0) * Number(p.hargaSatuan || 0);
    });

    const poliEntries = Object.entries(byPoli);
    poliEntries.forEach(([poliName, st], i) => {
      const row = rekap.getRow(rRow);
      row.height = 22;
      const vals = isAdmin
        ? [i + 1, poliName, st.barjas, st.modal, st.total, st.rupiah]
        : [i + 1, poliName, st.barjas, st.modal, st.total];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 10 };
        cell.border = THIN_BORDER;
        cell.alignment = { horizontal: cIdx === 1 ? 'left' : cIdx === 5 ? 'right' : 'center', vertical: 'middle' };
        if (i % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        if (isAdmin && cIdx === 5) cell.numFmt = '"Rp "#,##0';
      });
      rRow++;
    });

    addSignatureBlock(rekap, rRow, rekapCols, settings, currentUser);

    // =========================================================================
    // SHEET 2, 3, 4: DETAIL SHEETS
    // =========================================================================
    populateGroupSheet(
      workbook,
      'Belanja Barang & Jasa',
      barjasItems,
      'FF0F766E',
      'FFF0FDFA',
      'DAFTAR USULAN BELANJA BARANG DAN JASA (BARJAS)',
      settings,
      currentUser,
      logoId,
      false
    );

    populateGroupSheet(
      workbook,
      'Belanja Modal',
      modalItems,
      'FF3730A3',
      'FFEEF2FF',
      'DAFTAR USULAN BELANJA MODAL',
      settings,
      currentUser,
      logoId,
      false
    );

    populateGroupSheet(
      workbook,
      'Semua Usulan',
      proposals,
      'FF0F172A',
      'FFF8FAFC',
      'DAFTAR GABUNGAN SELURUH USULAN PENGADAAN',
      settings,
      currentUser,
      logoId,
      true
    );

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeDate = new Date().toISOString().slice(0, 10);
    const unitTag = isAdmin ? 'Semua_Poli' : currentUser.poli.replace(/[^a-zA-Z0-9]+/g, '_');
    a.href = url;
    a.download = `Usulan_Pengadaan_PKM_Tanjung_Puri_${unitTag}_${settings.tahunAnggaran || '2026'}_${safeDate}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return a.download;
  }

  return { generateWorkbook };
})();
