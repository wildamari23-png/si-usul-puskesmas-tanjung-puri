/* ==========================================================================
   SI-USUL UPTD Puskesmas Tanjung Puri, Kabupaten Sintang
   Official Government-Styled PDF Generator using jsPDF + jsPDF-AutoTable
   ========================================================================== */

window.PdfExporter = (() => {
  async function generatePdf(proposals, settings, currentUser, options = {}) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('Library jsPDF belum termuat. Periksa koneksi internet Anda lalu muat ulang halaman.');
    }

    const { jsPDF } = window.jspdf;
    const isAdmin = currentUser.role === 'admin';
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const marginX = 14;

    const logoPng = await window.ExportHelpers.getLogoPngDataUrl(settings.customLogoDataUrl);

    // =========================================================================
    // KOP SURAT RESMI UPTD PUSKESMAS TANJUNG PURI
    // =========================================================================
    if (logoPng) {
      doc.addImage(logoPng, 'PNG', marginX + 2, 9, 20, 20);
    }

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.text(window.SIUSUL_CONFIG.INSTANSI_PEMDA, pageW / 2, 13, { align: 'center' });

    doc.setFontSize(12);
    doc.text(window.SIUSUL_CONFIG.INSTANSI_DINAS, pageW / 2, 18.5, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(15, 118, 110);
    doc.text((settings.namaPuskesmas || 'UPTD PUSKESMAS TANJUNG PURI').toUpperCase(), pageW / 2, 24.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(settings.alamat || window.SIUSUL_CONFIG.ALAMAT_DEFAULT, pageW / 2, 29.2, { align: 'center' });

    // Double official line
    doc.setDrawColor(15, 118, 110);
    doc.setLineWidth(0.9);
    doc.line(marginX, 32, pageW - marginX, 32);
    doc.setLineWidth(0.3);
    doc.line(marginX, 33.2, pageW - marginX, 33.2);

    // Document Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('DAFTAR USULAN PENGADAAN BARANG & JASA DAN BELANJA MODAL', pageW / 2, 40, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const metaLine = `Tahun Anggaran ${settings.tahunAnggaran || '2026'}  •  Cakupan: ${options.scopeLabel || (isAdmin ? 'Seluruh Poli/Unit' : currentUser.poli)}  •  Tanggal Cetak: ${window.ExportHelpers.formatDateIndo(new Date())}`;
    doc.text(metaLine, pageW / 2, 45, { align: 'center' });

    // Summary Strip Box
    const barjasItems = proposals.filter((p) => p.kelompok === 'BARJAS');
    const modalItems = proposals.filter((p) => p.kelompok === 'MODAL');
    const barjasSum = barjasItems.reduce((s, x) => s + Number(x.volume || 0) * Number(x.hargaSatuan || 0), 0);
    const modalSum = modalItems.reduce((s, x) => s + Number(x.volume || 0) * Number(x.hargaSatuan || 0), 0);

    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, 48.5, pageW - marginX * 2, 13, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 118, 110);
    doc.text(`Total Usulan: ${proposals.length} Item`, marginX + 5, 54);
    doc.setTextColor(14, 116, 144);
    doc.text(`Belanja Barang & Jasa (Barjas): ${barjasItems.length} Item`, marginX + 60, 54);
    doc.setTextColor(67, 56, 202);
    doc.text(`Belanja Modal: ${modalItems.length} Item`, marginX + 145, 54);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    if (isAdmin) {
      doc.text(
        `Estimasi Barjas: ${window.ExportHelpers.formatRupiah(barjasSum)}   |   Estimasi Modal: ${window.ExportHelpers.formatRupiah(modalSum)}   |   Grand Total: ${window.ExportHelpers.formatRupiah(barjasSum + modalSum)}`,
        marginX + 5,
        59
      );
    } else {
      doc.text(
        `Catatan: Dokumen usulan unit (${currentUser.poli}) — Harga satuan barang diinput & diverifikasi oleh Admin Pengadaan.`,
        marginX + 5,
        59
      );
    }

    let cursorY = 67;

    function renderGroupSection(sectionTitle, items, headRgb, totalLabel) {
      if (cursorY > pageH - 42) {
        doc.addPage();
        cursorY = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(headRgb[0], headRgb[1], headRgb[2]);
      doc.text(sectionTitle, marginX, cursorY);
      cursorY += 3;

      const head = isAdmin
        ? [['No', 'No. Usulan & Poli', 'Nama Barang / Jasa & Spesifikasi', 'Sub-Kategori', 'Vol', 'Harga Satuan', 'Jumlah Harga', 'Prioritas & Waktu', 'Status']]
        : [['No', 'No. Usulan & Poli', 'Nama Barang / Jasa & Spesifikasi', 'Sub-Kategori', 'Vol & Satuan', 'Prioritas & Waktu', 'Justifikasi / Alasan', 'Status']];

      const body = items.length
        ? items.map((item, idx) => {
            const specFull = `${item.namaBarang}\nSpek: ${item.spesifikasi || '-'}`;
            const poliCode = `${item.nomorUsulan}\n${item.poli}`;
            const prioTime = `${item.prioritas}\n${item.waktuDibutuhkan}`;
            if (isAdmin) {
              const subtotal = Number(item.volume || 0) * Number(item.hargaSatuan || 0);
              return [
                idx + 1,
                poliCode,
                specFull,
                item.subKategori || '-',
                `${item.volume} ${item.satuan}`,
                item.hargaSatuan > 0 ? window.ExportHelpers.formatRupiah(item.hargaSatuan) : 'Belum diisi',
                subtotal > 0 ? window.ExportHelpers.formatRupiah(subtotal) : '-',
                prioTime,
                item.status
              ];
            }
            return [
              idx + 1,
              poliCode,
              specFull,
              item.subKategori || '-',
              `${item.volume} ${item.satuan}`,
              prioTime,
              item.justifikasi || '-',
              item.status
            ];
          })
        : [
            isAdmin
              ? ['', '', 'Belum ada usulan pada kelompok ini.', '', '', '', '', '', '']
              : ['', '', 'Belum ada usulan pada kelompok ini.', '', '', '', '', '']
          ];

      if (isAdmin && items.length) {
        const groupSum = items.reduce((s, x) => s + Number(x.volume || 0) * Number(x.hargaSatuan || 0), 0);
        body.push([
          { content: `${totalLabel} (${items.length} Item)`, colSpan: 6, styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
          { content: window.ExportHelpers.formatRupiah(groupSum), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [6, 95, 70] } },
          { content: '', colSpan: 2, styles: { fillColor: [241, 245, 249] } }
        ]);
      }

      doc.autoTable({
        startY: cursorY,
        head,
        body,
        theme: 'grid',
        margin: { left: marginX, right: marginX },
        styles: {
          font: 'helvetica',
          fontSize: 7.7,
          cellPadding: 2.4,
          overflow: 'linebreak',
          lineColor: [203, 213, 225],
          lineWidth: 0.2,
          valign: 'top'
        },
        headStyles: {
          fillColor: headRgb,
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          halign: 'center',
          valign: 'middle',
          fontSize: 7.8
        },
        columnStyles: isAdmin
          ? {
              0: { halign: 'center', cellWidth: 8 },
              1: { cellWidth: 33 },
              2: { cellWidth: 65 },
              3: { cellWidth: 34 },
              4: { halign: 'center', cellWidth: 18 },
              5: { halign: 'right', cellWidth: 26 },
              6: { halign: 'right', cellWidth: 28 },
              7: { cellWidth: 32 },
              8: { halign: 'center', cellWidth: 20 }
            }
          : {
              0: { halign: 'center', cellWidth: 9 },
              1: { cellWidth: 36 },
              2: { cellWidth: 66 },
              3: { cellWidth: 36 },
              4: { halign: 'center', cellWidth: 22 },
              5: { cellWidth: 32 },
              6: { cellWidth: 48 },
              7: { halign: 'center', cellWidth: 20 }
            }
      });

      cursorY = doc.lastAutoTable.finalY + 9;
    }

    if (options.kelompokFilter !== 'MODAL') {
      renderGroupSection(
        'I. KELOMPOK BELANJA BARANG DAN JASA (BARJAS)',
        barjasItems,
        [15, 118, 110],
        'SUBTOTAL BELANJA BARANG & JASA'
      );
    }

    if (options.kelompokFilter !== 'BARJAS') {
      renderGroupSection(
        'II. KELOMPOK BELANJA MODAL',
        modalItems,
        [55, 48, 163],
        'SUBTOTAL BELANJA MODAL'
      );
    }

    // Grand Total Banner for Admin
    if (isAdmin && proposals.length) {
      if (cursorY > pageH - 52) {
        doc.addPage();
        cursorY = 18;
      }
      doc.setFillColor(15, 118, 110);
      doc.roundedRect(marginX, cursorY - 2, pageW - marginX * 2, 11, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`TOTAL KESELURUHAN ESTIMASI ANGGARAN (${proposals.length} ITEM)`, marginX + 5, cursorY + 5);
      doc.text(window.ExportHelpers.formatRupiah(barjasSum + modalSum), pageW - marginX - 5, cursorY + 5, { align: 'right' });
      cursorY += 16;
    }

    // =========================================================================
    // BLOK TANDA TANGAN RESMI
    // =========================================================================
    if (cursorY > pageH - 44) {
      doc.addPage();
      cursorY = 22;
    }

    const leftX = marginX + 42;
    const rightX = pageW - marginX - 48;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('Mengetahui,', leftX, cursorY, { align: 'center' });
    doc.text(`${settings.kotaTtd || 'Sintang'}, ${window.ExportHelpers.formatDateIndo(new Date())}`, rightX, cursorY, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.text(`Kepala ${settings.namaPuskesmas || 'UPTD Puskesmas Tanjung Puri'}`, leftX, cursorY + 5, { align: 'center' });
    doc.text(
      isAdmin ? 'Pengurus Barang / Tim Pengadaan' : `Penanggung Jawab ${currentUser.poli}`,
      rightX,
      cursorY + 5,
      { align: 'center' }
    );

    const signY = cursorY + 24;
    doc.text(settings.kepalaNama || 'Kepala Puskesmas', leftX, signY, { align: 'center' });
    doc.text(isAdmin ? (settings.adminNama || currentUser.nama) : currentUser.nama, rightX, signY, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`NIP. ${settings.kepalaNip || '-'}`, leftX, signY + 4.5, { align: 'center' });
    if (isAdmin) {
      doc.text(`NIP. ${settings.adminNip || '-'}`, rightX, signY + 4.5, { align: 'center' });
    }

    // Running Footer on every page
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `SI-USUL UPTD Puskesmas Tanjung Puri, Kab. Sintang • Dicetak otomatis oleh sistem`,
        marginX,
        pageH - 7
      );
      doc.text(`Halaman ${i} dari ${totalPages}`, pageW - marginX, pageH - 7, { align: 'right' });
    }

    const safeDate = new Date().toISOString().slice(0, 10);
    const unitTag = isAdmin ? 'Semua_Poli' : currentUser.poli.replace(/[^a-zA-Z0-9]+/g, '_');
    const filename = `Usulan_Pengadaan_PKM_Tanjung_Puri_${unitTag}_${settings.tahunAnggaran || '2026'}_${safeDate}.pdf`;
    doc.save(filename);
    return filename;
  }

  return { generatePdf };
})();
