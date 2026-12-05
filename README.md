# SI-USUL — UPTD Puskesmas Tanjung Puri, Kabupaten Sintang

Aplikasi web modern bertema kesehatan untuk **Usulan Pengadaan Barang & Jasa (Barjas)** dan **Belanja Modal** bagi **UPTD Puskesmas Tanjung Puri, Kabupaten Sintang**, berbasis **GitHub Pages** + **Database Google Sheets (Google Apps Script)** + **Automasi** + **Export Excel (.xlsx) & PDF Kop Surat Resmi**.

## Fitur Utama
- **Desain Modern Bertema Kesehatan & Kompatibel Android (PWA)**: Tampilan responsif dengan *Bottom Navigation Bar* khas Android, tombol sentuh lebar, bisa di-*install* ke layar utama HP Android (*Add to Home Screen*).
- **Terkelompok Otomatis Barjas & Belanja Modal**:
  - **Belanja Barang & Jasa (Barjas)**: BMHP, obat, reagen lab, ATK, cetakan rekam medis, kalibrasi, pemeliharaan, dll.
  - **Belanja Modal**: Alat kesehatan (alkes), komputer/printer, meubelair, AC, renovasi, dll.
- **Hak Akses Terpisah (Sistem Login)**:
  - **User per Poli/Unit**: Cukup mengusulkan item barang, spesifikasi, volume, satuan, prioritas, dan alasan kebutuhan — **tanpa kolom harga barang**.
  - **Admin Pengadaan**: Menginput harga satuan referensi (e-Katalog LKPP / SSH Kab. Sintang), perhitungan total otomatis, verifikasi (`Disetujui` / `Revisi` / `Ditolak`), manajemen akun poli, dan pengaturan Kop Surat/Logo.
- **Petunjuk Pengisian di Setiap Field**: Setiap kolom input dilengkapi petunjuk dan contoh pengisian dinamis yang berubah sesuai pilihan Barjas atau Modal.
- **Notifikasi & Animasi di Setiap Tindakan**: Toast ber-progress bar, animasi konfirmasi centang, ripple tombol, efek suara lembut, dan pusat notifikasi real-time.
- **Export Rapi PDF & Excel Asli (`.xlsx`, BUKAN CSV)**:
  - **Excel `.xlsx` (ExcelJS)**: 4 worksheet terformat rapi (`Rekapitulasi`, `Belanja Barang & Jasa`, `Belanja Modal`, `Semua Usulan`) lengkap Kop Surat, Logo Puskesmas, warna header, border, wrap text, rumus `=SUM` & `=Vol*Harga`, serta blok tanda tangan.
  - **PDF Resmi (jsPDF + AutoTable)**: Landscape A4 ber-Kop Surat Pemerintah Kabupaten Sintang — Dinas Kesehatan — UPTD Puskesmas Tanjung Puri, logo Puskesmas, tabel terpisah Barjas & Modal, penomoran halaman, dan blok tanda tangan.
- **Database Google Sheets + Automasi**:
  - Auto-setup seluruh sheet & akun default (1 klik).
  - Auto-generate nomor usulan (`USL/PTP/2026/BJ/001` & `USL/PTP/2026/MD/001`).
  - Auto-update sheet `Rekap_Anggaran` setiap ada usulan/input harga.
  - Automasi notifikasi Email, Telegram Bot, dan Webhook WhatsApp/n8n.
  - Automasi Rekap Harian ke Admin (jam 08:00 WIB) & Backup Mingguan Spreadsheet.
  - Automasi Deploy ke GitHub Pages lewat GitHub Actions (`.github/workflows/deploy.yml`).

---

## Akun Login Default
| Peran | Username | Kata Sandi |
|---|---|---|
| **Admin Pengadaan** | `admin` | `admin123` |
| Poli Umum | `poli_umum` | `poli123` |
| Poli Gigi & Mulut | `poli_gigi` | `poli123` |
| Poli KIA & KB | `poli_kia` | `poli123` |
| Ruang UGD / Tindakan | `ugd` | `poli123` |
| Ruang Farmasi / Apotek | `farmasi` | `poli123` |
| Laboratorium | `laboratorium` | `poli123` |
| Poli MTBS & Imunisasi | `poli_mtbs` | `poli123` |
| Gizi, Kesling & Promkes | `poli_gizi` | `poli123` |
| Pendaftaran & Rekam Medis | `rekam_medis` | `poli123` |

*(Segera ubah kata sandi melalui menu **Akun Poli & Admin** setelah aktif digunakan.)*

---

## Langkah 1: Setup Database Google Sheets & Automasi
1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru (misalnya: `DB_SI_USUL_PKM_Tanjung_Puri`).
2. Klik menu **Extensions → Apps Script**.
3. Hapus seluruh isi editor, lalu salin-tempel seluruh isi file `google-apps-script/Code.gs` dan klik **Save**.
4. Kembali ke tab Google Sheets, tekan **F5 (Refresh)**. Akan muncul menu baru **`SI-USUL Puskesmas`**.
5. Klik **`SI-USUL Puskesmas` → `1. Setup Otomatis Semua Sheet & Akun`** dan izinkan akses Google.
6. Klik **`SI-USUL Puskesmas` → `3. Aktifkan Automasi Harian & Backup Mingguan`**.
7. Kembali ke tab **Apps Script**, klik **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
   - Klik **Deploy**, lalu salin **Web App URL** (`https://script.google.com/macros/s/.../exec`).

## Langkah 2: Upload ke GitHub & Aktifkan GitHub Pages (Otomatis)
1. Buat repository baru di GitHub (misalnya `si-usul-puskesmas-tanjung-puri`).
2. Upload seluruh isi folder proyek ini ke branch `main`.
3. Buka **Settings → Pages** pada repository GitHub, pada bagian **Source** pilih **GitHub Actions**.
4. Workflow `.github/workflows/deploy.yml` akan otomatis mempublikasikan aplikasi ke `https://<username-github>.github.io/si-usul-puskesmas-tanjung-puri/`.

## Langkah 3: Hubungkan Web App dengan Google Sheets
1. Buka aplikasi web Anda, login sebagai **Admin** (`admin` / `admin123`).
2. Masuk ke menu **Google Sheet & Automasi**.
3. Tempel **URL Web App Google Apps Script**, isi Email Admin / Telegram Bot (opsional), lalu klik **Tes Koneksi Google Sheets** dan **Simpan**.
4. Selesai! Seluruh poli dapat langsung membuka link di HP Android (klik menu browser → **Tambahkan ke layar utama / Install app**).
