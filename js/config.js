/* ==========================================================================
   SI-USUL UPTD Puskesmas Tanjung Puri, Kabupaten Sintang
   Configuration, Master Data, Poli Directory & Helper Metadata
   ========================================================================== */

window.SIUSUL_CONFIG = {
  APP_NAME: 'SI-USUL PTP',
  INSTANSI_PEMDA: 'PEMERINTAH KABUPATEN SINTANG',
  INSTANSI_DINAS: 'DINAS KESEHATAN',
  INSTANSI_UNIT: 'UPTD PUSKESMAS TANJUNG PURI',
  ALAMAT_DEFAULT: 'Jl. Kesehatan, Kelurahan Tanjung Puri, Kec. Sintang, Kab. Sintang, Kalimantan Barat 78611',
  EMAIL_DEFAULT: 'puskesmas.tanjungpuri@sintang.go.id',

  // Embedded inline SVG Logo Puskesmas (Guaranteed offline rendering in UI, PDF & Excel)
  DEFAULT_LOGO_SVG: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <defs>
      <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#10B981"/><stop offset="55%" stop-color="#059669"/><stop offset="100%" stop-color="#047857"/>
      </linearGradient>
    </defs>
    <polygon points="60,4 110,32 110,88 60,116 10,88 10,32" fill="url(#g1)" stroke="#065F46" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="60,11 103,35.5 103,84.5 60,109 17,84.5 17,35.5" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round" opacity="0.92"/>
    <rect x="51" y="31" width="18" height="58" rx="3.5" fill="#FFFFFF"/>
    <rect x="31" y="51" width="58" height="18" rx="3.5" fill="#FFFFFF"/>
    <polyline points="36,60 48,60 53,52 58,69 64,49 69,60 84,60" fill="none" stroke="#059669" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  // Daftar Kelompok Belanja & Sub-Kategori Resmi Puskesmas (BLUD / APBD)
  KELOMPOK: {
    BARJAS: {
      code: 'BARJAS',
      shortCode: 'BJ',
      label: 'Belanja Barang dan Jasa',
      shortLabel: 'Barjas',
      description: 'Bahan habis pakai (BMHP), obat, reagen lab, ATK, cetakan rekam medis, pemeliharaan, kalibrasi alkes, jasa kebersihan/keamanan (masa manfaat < 1 tahun).',
      subCategories: [
        'Bahan Medis Habis Pakai (BMHP)',
        'Obat-Obatan & Vaksin',
        'Reagen & Bahan Laboratorium',
        'Bahan Habis Pakai Poli Gigi',
        'Alat Tulis Kantor (ATK) & Kertas',
        'Cetak Formulir & Rekam Medis',
        'Pemeliharaan & Kalibrasi Alkes',
        'Pemeliharaan Gedung & AC',
        'Bahan Kebersihan & Sanitasi',
        'Jasa Pelayanan / Konsumsi / Operasional Lainnya'
      ],
      examples: {
        nama: 'Contoh: Sarung Tangan Nitril Non-Steril Size M, Strip Cek Gula Darah, Kertas HVS A4 75gr, Jasa Kalibrasi Tensimeter',
        spek: 'Contoh: Powder-free, isi 100 pcs/box, izin edar Kemenkes RI AKD/AKL, masa kadaluarsa minimal 2 tahun'
      }
    },
    MODAL: {
      code: 'MODAL',
      shortCode: 'MD',
      label: 'Belanja Modal',
      shortLabel: 'Modal',
      description: 'Pengadaan aset tetap bernilai kapitalisasi (masa manfaat > 1 tahun): alat kesehatan, komputer/printer, meubelair, AC, renovasi bangunan.',
      subCategories: [
        'Belanja Modal Alat Kesehatan (Alkes)',
        'Belanja Modal Peralatan Laboratorium',
        'Belanja Modal Peralatan Poli Gigi',
        'Belanja Modal Komputer, Laptop & Printer',
        'Belanja Modal Meubelair & Peralatan Kantor',
        'Belanja Modal Pendingin Ruangan (AC) & Elektronik',
        'Belanja Modal Gedung, Ruang Pelayanan & Renovasi',
        'Belanja Modal Kendaraan Operasional / Pusling'
      ],
      examples: {
        nama: 'Contoh: Tensimeter Digital Standing, Dental Unit Elektrik, Komputer All-in-One Pendaftaran, Lemari Obat Kaca 2 Pintu',
        spek: 'Contoh: Merk referensi Omron/Riester, garansi resmi min. 2 tahun, bersertifikat AKL/TKDN, termasuk instalasi & uji fungsi'
      }
    }
  },

  SATUAN_LIST: [
    'Unit', 'Set', 'Buah', 'Pcs', 'Box', 'Kotak', 'Botol', 'Tube', 'Strip',
    'Pack', 'Rim', 'Lusin', 'Roll', 'Meter', 'Liter', 'Kg', 'Paket', 'Kegiatan', 'Kali'
  ],

  PRIORITAS_LIST: [
    { value: 'Tinggi', label: 'Tinggi (Cito / Mendesak)', desc: 'Sangat vital untuk pelayanan pasien harian / alat rusak total.' },
    { value: 'Sedang', label: 'Sedang (Penting)', desc: 'Mendukung kelancaran mutu & standar akreditasi Puskesmas.' },
    { value: 'Normal', label: 'Normal (Rutin / Penunjang)', desc: 'Kebutuhan rutin tahunan atau peningkatan kenyamanan layanan.' }
  ],

  WAKTU_LIST: [
    'Triwulan I (Jan - Mar)',
    'Triwulan II (Apr - Jun)',
    'Triwulan III (Jul - Sep)',
    'Triwulan IV (Okt - Des)',
    'Segera / Awal Tahun'
  ],

  STATUS_LIST: ['Menunggu', 'Disetujui', 'Revisi', 'Ditolak'],

  REFERENSI_HARGA_LIST: [
    'e-Katalog LKPP',
    'SSH Kabupaten Sintang',
    'Survey Harga Pasar / Distributor',
    'HPS Tahun Sebelumnya (+Inflasi)',
    'Kontrak Payung Kemenkes'
  ],

  // Daftar Akun Default (Admin + Poli-poli Puskesmas Tanjung Puri)
  DEFAULT_USERS: [
    { id: 'u-admin', username: 'admin', password: 'admin123', nama: 'Admin Pengadaan & Bendahara', poli: 'Tim Pengadaan / Tata Usaha', role: 'admin', active: true },
    { id: 'u-umum', username: 'poli_umum', password: 'poli123', nama: 'Penanggung Jawab Poli Umum', poli: 'Poli Umum', role: 'poli', active: true },
    { id: 'u-gigi', username: 'poli_gigi', password: 'poli123', nama: 'Penanggung Jawab Poli Gigi', poli: 'Poli Gigi & Mulut', role: 'poli', active: true },
    { id: 'u-kia', username: 'poli_kia', password: 'poli123', nama: 'Penanggung Jawab Poli KIA/KB', poli: 'Poli KIA & KB', role: 'poli', active: true },
    { id: 'u-ugd', username: 'ugd', password: 'poli123', nama: 'Penanggung Jawab UGD / Tindakan', poli: 'Ruang UGD / Tindakan', role: 'poli', active: true },
    { id: 'u-farmasi', username: 'farmasi', password: 'poli123', nama: 'Penanggung Jawab Farmasi', poli: 'Ruang Farmasi / Apotek', role: 'poli', active: true },
    { id: 'u-lab', username: 'laboratorium', password: 'poli123', nama: 'Penanggung Jawab Laboratorium', poli: 'Laboratorium', role: 'poli', active: true },
    { id: 'u-mtbs', username: 'poli_mtbs', password: 'poli123', nama: 'Penanggung Jawab Poli MTBS/Anak', poli: 'Poli MTBS & Imunisasi', role: 'poli', active: true },
    { id: 'u-gizi', username: 'poli_gizi', password: 'poli123', nama: 'Penanggung Jawab Gizi & Kesling', poli: 'Gizi, Kesling & Promkes', role: 'poli', active: true },
    { id: 'u-rm', username: 'rekam_medis', password: 'poli123', nama: 'Penanggung Jawab Pendaftaran & RM', poli: 'Pendaftaran & Rekam Medis', role: 'poli', active: true }
  ],

  DEFAULT_SETTINGS: {
    tahunAnggaran: '2026',
    namaPuskesmas: 'UPTD PUSKESMAS TANJUNG PURI',
    alamat: 'Jl. Kesehatan, Kel. Tanjung Puri, Kec. Sintang, Kab. Sintang, Kalimantan Barat 78611',
    telepon: '(0565) 21xxx • Email: pkm.tanjungpuri@sintangkab.go.id',
    kepalaNama: 'dr. H. Nama Kepala Puskesmas, M.Kes',
    kepalaNip: '19780512 200604 1 008',
    adminNama: 'Nama Pengurus Barang / PPK',
    adminNip: '19860921 201101 2 012',
    kotaTtd: 'Sintang',
    gasUrl: '', // Diisi URL Web App Google Apps Script setelah deploy
    autoEmailAdmin: '',
    telegramBotToken: '',
    telegramChatId: '',
    webhookUrl: '',
    customLogoDataUrl: '',
    soundEffects: true
  },

  // Data Contoh Realistis Puskesmas Tanjung Puri (untuk langsung dicoba sebelum konek Google Sheet)
  SAMPLE_PROPOSALS: [
    {
      id: 'USL-001',
      nomorUsulan: 'USL/PTP/2026/BJ/001',
      tanggal: '2026-12-01',
      poli: 'Poli Umum',
      pengusul: 'Penanggung Jawab Poli Umum',
      username: 'poli_umum',
      kelompok: 'BARJAS',
      subKategori: 'Bahan Medis Habis Pakai (BMHP)',
      namaBarang: 'Sarung Tangan Pemeriksaan Nitril Non-Steril (Size M)',
      spesifikasi: 'Bahan nitril powder-free, warna biru/ungu, isi 100 pcs/box, memiliki izin edar Kemenkes RI AKD, ED min. 2 tahun',
      volume: 40,
      satuan: 'Box',
      prioritas: 'Tinggi',
      waktuDibutuhkan: 'Triwulan I (Jan - Mar)',
      justifikasi: 'Kebutuhan wajib APD pemeriksaan pasien harian Poli Umum (rata-rata 95 kunjungan/hari). Stok sisa hanya cukup 2 minggu.',
      hargaSatuan: 68000,
      totalHarga: 2720000,
      referensiHarga: 'e-Katalog LKPP',
      status: 'Disetujui',
      catatanAdmin: 'Harga sesuai e-Katalog LKPP aktif. Disetujui untuk pengadaan TW I.',
      updatedAt: '2026-12-03T09:15:00+07:00'
    },
    {
      id: 'USL-002',
      nomorUsulan: 'USL/PTP/2026/MD/001',
      tanggal: '2026-12-02',
      poli: 'Poli Umum',
      pengusul: 'Penanggung Jawab Poli Umum',
      username: 'poli_umum',
      kelompok: 'MODAL',
      subKategori: 'Belanja Modal Alat Kesehatan (Alkes)',
      namaBarang: 'Tensimeter Digital Standing Mobile (Beroda)',
      spesifikasi: 'Layar LCD besar, manset dewasa & obesitas, baterai isi ulang + adaptor, sertifikat AKL, garansi resmi min. 2 tahun',
      volume: 2,
      satuan: 'Unit',
      prioritas: 'Tinggi',
      waktuDibutuhkan: 'Triwulan I (Jan - Mar)',
      justifikasi: 'Mengganti 2 unit tensimeter lama di meja skrining Poli Umum yang hasil pengukurannya sudah tidak stabil pasca uji kalibrasi.',
      hargaSatuan: 0,
      totalHarga: 0,
      referensiHarga: '',
      status: 'Menunggu',
      catatanAdmin: '',
      updatedAt: '2026-12-02T14:20:00+07:00'
    },
    {
      id: 'USL-003',
      nomorUsulan: 'USL/PTP/2026/BJ/002',
      tanggal: '2026-12-02',
      poli: 'Poli Gigi & Mulut',
      pengusul: 'Penanggung Jawab Poli Gigi',
      username: 'poli_gigi',
      kelompok: 'BARJAS',
      subKategori: 'Bahan Habis Pakai Poli Gigi',
      namaBarang: 'Glass Ionomer Cement (GIC) Tambalan Gigi Set',
      spesifikasi: 'Powder 15g + Liquid 10g, warna A2/A3, merk referensi GC Fuji IX / setara, izin edar AKL Kemenkes',
      volume: 12,
      satuan: 'Set',
      prioritas: 'Sedang',
      waktuDibutuhkan: 'Triwulan I (Jan - Mar)',
      justifikasi: 'Bahan tambalan rutin untuk layanan konservasi gigi pasien BPJS dan umum di Poli Gigi Tanjung Puri.',
      hargaSatuan: 745000,
      totalHarga: 8940000,
      referensiHarga: 'e-Katalog LKPP',
      status: 'Disetujui',
      catatanAdmin: 'Telah diverifikasi sesuai usulan RUK Poli Gigi.',
      updatedAt: '2026-12-03T11:30:00+07:00'
    },
    {
      id: 'USL-004',
      nomorUsulan: 'USL/PTP/2026/MD/002',
      tanggal: '2026-12-03',
      poli: 'Laboratorium',
      pengusul: 'Penanggung Jawab Laboratorium',
      username: 'laboratorium',
      kelompok: 'MODAL',
      subKategori: 'Belanja Modal Peralatan Laboratorium',
      namaBarang: 'Hematology Analyzer 3-Diff Otomatis',
      spesifikasi: 'Throughput min. 60 sampel/jam, layar sentuh berwarna, printer thermal internal, garansi & instalasi + pelatihan operator',
      volume: 1,
      satuan: 'Unit',
      prioritas: 'Tinggi',
      waktuDibutuhkan: 'Triwulan II (Apr - Jun)',
      justifikasi: 'Meningkatkan kapasitas pemeriksaan darah lengkap pasien rawat jalan dan ibu hamil K1/K4 tanpa rujukan eksternal.',
      hargaSatuan: 68500000,
      totalHarga: 68500000,
      referensiHarga: 'e-Katalog LKPP',
      status: 'Disetujui',
      catatanAdmin: 'Masuk prioritas Belanja Modal BLUD/DAK Fisik Puskesmas.',
      updatedAt: '2026-12-04T08:40:00+07:00'
    },
    {
      id: 'USL-005',
      nomorUsulan: 'USL/PTP/2026/BJ/003',
      tanggal: '2026-12-04',
      poli: 'Ruang Farmasi / Apotek',
      pengusul: 'Penanggung Jawab Farmasi',
      username: 'farmasi',
      kelompok: 'BARJAS',
      subKategori: 'Cetak Formulir & Rekam Medis',
      namaBarang: 'Plastik Klip Obat Cetak Logo Puskesmas (Uk. 7x10 cm & 10x15 cm)',
      spesifikasi: 'Plastik klip tebal, sablon etiket aturan pakai & identitas UPTD Puskesmas Tanjung Puri, 1 pack isi 100 lembar',
      volume: 150,
      satuan: 'Pack',
      prioritas: 'Sedang',
      waktuDibutuhkan: 'Triwulan I (Jan - Mar)',
      justifikasi: 'Mendukung ketepatan informasi etiket obat pasien sesuai standar keselamatan pasien (Patient Safety) akreditasi.',
      hargaSatuan: 0,
      totalHarga: 0,
      referensiHarga: '',
      status: 'Menunggu',
      catatanAdmin: '',
      updatedAt: '2026-12-04T13:10:00+07:00'
    },
    {
      id: 'USL-006',
      nomorUsulan: 'USL/PTP/2026/MD/003',
      tanggal: '2026-12-04',
      poli: 'Pendaftaran & Rekam Medis',
      pengusul: 'Penanggung Jawab Pendaftaran & RM',
      username: 'rekam_medis',
      kelompok: 'MODAL',
      subKategori: 'Belanja Modal Komputer, Laptop & Printer',
      namaBarang: 'Komputer All-in-One (AIO) Loket Rekam Medis Elektronik (RME)',
      spesifikasi: 'Prosesor Core i5/Ryzen 5, RAM 8GB/16GB, SSD 512GB, Layar 23.8 inch FHD, Windows 11 Original, TKDN, garansi resmi',
      volume: 2,
      satuan: 'Unit',
      prioritas: 'Sedang',
      waktuDibutuhkan: 'Triwulan II (Apr - Jun)',
      justifikasi: 'Percepatan antrean pendaftaran PCare BPJS & implementasi penuh Rekam Medis Elektronik (RME) SatuSehat.',
      hargaSatuan: 0,
      totalHarga: 0,
      referensiHarga: '',
      status: 'Menunggu',
      catatanAdmin: '',
      updatedAt: '2026-12-04T15:45:00+07:00'
    }
  ],

  SAMPLE_NOTIFICATIONS: [
    {
      id: 'NTF-1',
      targetRole: 'all',
      targetUser: 'poli_umum',
      type: 'success',
      title: 'Usulan Barjas Disetujui Admin',
      message: 'Usulan USL/PTP/2026/BJ/001 (Sarung Tangan Nitril) telah diverifikasi dan diinput harga oleh Admin Pengadaan.',
      createdAt: '2026-12-03T09:15:00+07:00',
      read: false
    },
    {
      id: 'NTF-2',
      targetRole: 'admin',
      targetUser: 'admin',
      type: 'warning',
      title: '3 Usulan Menunggu Input Harga',
      message: 'Terdapat usulan baru dari Poli Umum, Ruang Farmasi, dan Pendaftaran & Rekam Medis yang memerlukan input harga satuan.',
      createdAt: '2026-12-04T15:50:00+07:00',
      read: false
    },
    {
      id: 'NTF-3',
      targetRole: 'all',
      targetUser: 'laboratorium',
      type: 'info',
      title: 'Belanja Modal Masuk Prioritas',
      message: 'Usulan Hematology Analyzer (USL/PTP/2026/MD/002) telah disetujui dengan estimasi harga e-Katalog LKPP.',
      createdAt: '2026-12-04T08:45:00+07:00',
      read: true
    }
  ]
};
