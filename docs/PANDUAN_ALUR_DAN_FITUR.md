# Dokumentasi Lengkap Alur & Fitur Aplikasi SIMKOPDES

Dokumen ini menjelaskan secara menyeluruh arsitektur, alur pengguna (*user flow*), serta seluruh fitur yang tersedia pada aplikasi **SIMKOPDES (Sistem Informasi Koperasi Desa)** untuk peran **Anggota Koperasi** maupun **Pengurus / Admin Koperasi**.

---

## 1. Gambaran Umum & Arsitektur Sistem

**SIMKOPDES** adalah portal web koperasi berbasis desa yang dibangun dengan:
* **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, dan Lucide React Icons.
* **Backend & Database:** Supabase (PostgreSQL, Supabase Auth, PostgREST API, dan Row Level Security / RLS).
* **Desain & Tata Letak:** Antarmuka terpadu dengan palet utama merah marun (`#C8102E` / `#FDEAEC`), *collapsible sidebar* full-height (`w-64` <-> `w-[72px]`), dan *sticky header* dengan *breadcrumb* dinamis.

### Mekanisme Penyimpanan & Performa
1. **Mode Cloud (Supabase):** Aktif otomatis saat `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dikonfigurasi. Seluruh autentikasi menggunakan JWT Supabase Auth dan akses data diawasi oleh kebijakan **Row Level Security (RLS)**.
2. **Mode Fallback Lokal (`localStorage`):** Jika variabel lingkungan belum diisi atau koneksi cloud tidak tersedia, aplikasi tetap dapat diuji menggunakan penyimpanan lokal browser dan kredensial demo bawaan.
3. **Caching Client-Side (`src/utils/dataCache.ts`):**
   * Menggunakan pola *Stale-While-Revalidate* dengan masa segar bawaan **2 menit** dan *in-flight request deduplication* (mencegah request ganda bersamaan).
   * Saat berpindah halaman dan kembali lagi, data langsung dirender dari cache tanpa memunculkan spinner loading berulang.
   * Cache otomatis dibersihkan (*invalidate*) setiap kali terjadi perubahan data (ubah status, edit profil, kirim pesan chat, dll.) dan seluruh cache dihapus saat `logout`.

---

## 2. Alur Akses, Autentikasi & Pendaftaran

### 2.1. Halaman Masuk (`/login` — `LoginPage.tsx`)
1. Pengguna memasukkan **Email / Identitas Akun** dan **Kata Sandi** (tersedia tombol *show/hide password*).
2. Sistem mendukung:
   * **Akun Riil Supabase:** Login dengan email dan kata sandi yang terdaftar di Supabase Auth.
   * **Identitas Demo & Alias:** Mendukung pintasan `admin` / `pengurus` (`admin@simkopdes.id`) dan `anggota` (`anggota@simkopdes.id`), serta tombol pengisian otomatis 1-klik di kotak **Kredensial Demo untuk Pengujian**.
3. **Lupa Kata Sandi:** Modal pemulihan kata sandi mengirim tautan reset ke email terdaftar melalui `authService.resetPassword`.
4. **Pengalihan Otomatis (*Auto-Redirect*):**
   * Pengguna dengan `role === 'pengurus'` diarahkan ke `/pengurus/dashboard`.
   * Pengguna dengan `role === 'anggota'` diarahkan ke `/dashboard`.

### 2.2. Pendaftaran Anggota Baru (`/daftar` — `RegisterPage.tsx`)
1. Calon anggota mengisi formulir dengan validasi *inline*:
   * **Nama Lengkap (sesuai KTP)**
   * **NIK** (wajib tepat 16 digit angka)
   * **Pilihan Domisili Unit Koperasi Desa** (6 pilihan desa: *Desa Sukamaju, Desa Sukamakmur, Desa Karanganyar, Desa Wanasari, Desa Mekarjaya, Desa Tanjungwangi*)
   * **Alamat Domisili Lengkap**
   * **Nomor HP / WhatsApp** (minimal 9 digit)
   * **Alamat Email** & **Kata Sandi Akun** (minimal 6 karakter)
2. Setelah formulir dikirim, sistem menerbitkan nomor anggota dan mencatat status awal keanggotaan sebagai **`pending` (Menunggu Verifikasi)** agar ditinjau oleh pengurus koperasi.

### 2.3. Proteksi Rute (`App.tsx`)
* `ProtectedRoute`: Memastikan pengguna sudah login sebelum mengakses area anggota (`/dashboard`, `/simpanan`, `/belanja`, `/profil`, `/bantuan/chat`).
* `PengurusRoute`: Memastikan pengguna sudah login **dan** memiliki `role === 'pengurus'` untuk seluruh rute `/pengurus/*`. Jika anggota biasa mencoba mengakses rute pengurus, sistem otomatis mengarahkan kembali ke `/dashboard`.

---

## 3. Alur & Fitur Portal Anggota

### 3.1. Beranda Anggota (`/dashboard` — `MemberDashboardPage.tsx`)
* **Banner Sambutan:** Menampilkan nama lengkap, nomor anggota, tanggal bergabung, badge status keanggotaan (`Aktif`, `Menunggu`, atau `Nonaktif`), serta tombol pintas **Lihat Profil**.
* **Ringkasan Simpanan & Belanja:**
  * 4 kartu simpanan: **Total Saldo Simpanan**, **Simpanan Pokok**, **Simpanan Wajib**, dan **Simpanan Sukarela**.
  * 2 kartu belanja: **Total Belanja Bulan Ini** dan **Poin SHU Diperoleh** (dengan tautan ke `/belanja`).
* **Aktivitas Simpanan Terbaru:** Menampilkan 3 transaksi simpanan terakhir beserta status verifikasinya.
* **Layanan Bantuan & Riwayat Pengaduan:** Menampilkan pratinjau tiket pengaduan terakhir dan tombol **Buka Ruang Chat** menuju `/bantuan/chat`.

### 3.2. Riwayat Simpanan (`/simpanan` — `SavingsHistoryPage.tsx`)
* Filter transaksi berdasarkan jenis simpanan: **Semua**, **Pokok**, **Wajib**, dan **Sukarela**.
* Kartu sorotan **Total Simpanan** sesuai filter yang dipilih.
* Tabel daftar transaksi (*No. Referensi, Tanggal, Jenis Simpanan, Nominal, Status, Keterangan*) yang bersifat *read-only* bagi anggota, dilengkapi **Pagination** (10 data/halaman).

### 3.3. Riwayat Belanja Anggota (`/belanja` — `MemberShoppingPage.tsx`)
* 3 kartu ringkasan: **Total Belanja**, **Jumlah Transaksi**, dan **Poin SHU Diperoleh**.
* Pencarian berdasarkan nomor struk/nama item dan filter status (**Semua**, **Selesai**, **Diproses**, **Dibatalkan**).
* Tabel daftar transaksi belanja ber-pagination (10 data/halaman) yang menampilkan poin SHU per transaksi.
* **Modal Detail Struk Belanja:** Klik **Detail** untuk melihat rincian nomor struk, metode pembayaran, daftar item, perolehan poin SHU, total bayar, serta tombol **Cetak / Unduh Struk**.

### 3.4. Profil Saya & Pengaturan Akun (`/profil` — `ProfilePage.tsx`)
* **Kartu Ringkasan Kiri:** Inisial nama, email, nomor anggota, badge domisili kopdes, status keanggotaan, dan tanggal terdaftar.
* **Informasi Akun (Kanan):**
  * Klik **Ubah Profil** untuk mengedit **Nama Lengkap**, **Nomor HP / WhatsApp**, dan **Alamat Domisili Terdaftar**.
  * Field resmi seperti **Email**, **NIK** (disamarkan / *masked*), dan **Nomor Anggota Koperasi** bersifat *read-only* untuk keamanan data.
* **Perpindahan Domisili Unit Koperasi Desa:** Anggota dapat mengajukan pindah unit desa koperasi tanpa kehilangan riwayat simpanan melalui modal **Ajukan Pindah Domisili**, sekaligus memantau riwayat status pengajuannya (*Menunggu Verifikasi / Disetujui / Ditolak*).
* **Pengajuan Penghapusan Akun:** Opsi pengajuan penutupan akun yang mewajibkan konfirmasi pemahaman konsekuensi hak simpanan sebelum ditinjau pengurus.

### 3.5. Layanan Bantuan & Chat Pengurus (`/bantuan/chat` — `HelpdeskPage.tsx`)
* Anggota dapat membuat tiket pengaduan baru (**+ Buat Pengaduan Baru**) dengan memilih kategori (*Akun, Simpanan, Domisili, Layanan, Lainnya*).
* Setiap tiket baru otomatis mendapatkan pesan konfirmasi dari **Asisten Layanan SIMKOPDES** (bot).
* Ruang obrolan 2 arah di dalam portal untuk berkomunikasi langsung dengan pengurus, dilengkapi opsi sekunder **Kontak WhatsApp**.

### 3.6. Pusat Bantuan & FAQ (`/bantuan` — `HelpPage.tsx`) & Pinjaman (`/pinjaman`)
* **Pusat Bantuan & FAQ:** Daftar panduan akordeon interaktif mengenai cara login, pendaftaran, simpanan, dan profil, serta informasi layanan sekretariat koperasi.
* **Pinjaman (Segera):** Menu dinonaktifkan (*placeholder*) sesuai batasan ruang lingkup PRD saat ini.

---

## 4. Alur & Fitur Portal Pengurus (Admin)

### 4.1. Ringkasan Pengurus (`/pengurus/dashboard` — `ManagerDashboardPage.tsx`)
* **Hero Banner Operasional:** Menampilkan jumlah pengajuan baru yang menunggu verifikasi dan tombol pintas **Kelola Seluruh Anggota**.
* **4 Kartu Metrik:** **Total Anggota** (+ pendaftar bulan ini), **Menunggu Verifikasi**, **Anggota Aktif** (beserta rasio persentase), dan **Nonaktif**.
* **Pendaftaran Anggota Terbaru:** Tabel 5 pendaftar terakhir dengan tombol **Tinjau** (untuk status `pending`) atau **Detail** yang langsung mengarah ke `/pengurus/anggota/:id`.
* **Aktivitas & Pertumbuhan:** Grafik batang dinamis 6 bulan terakhir berdasarkan data `tanggal_daftar` anggota, serta ringkasan rasio keaktifan, jumlah permohonan layanan baru, dan waktu pembukuan terakhir.

### 4.2. Kelola Anggota (`/pengurus/anggota` — `ManageMembersPage.tsx`)
* Pencarian berdasarkan nama atau nomor anggota.
* Filter status dengan jumlah per kategori: **Semua**, **Pending**, **Aktif**, dan **Nonaktif**.
* Tombol **+ Tambah Anggota** untuk mendaftarkan anggota baru secara langsung oleh pengurus melalui modal formulir.
* Tabel anggota ber-pagination (10 data/halaman) dengan aksi cepat **Setujui** / **Tolak** bagi pendaftar `pending`, dan tombol **Detail** menuju halaman detail anggota.

### 4.3. Detail Anggota (`/pengurus/anggota/:id` — `MemberDetailPage.tsx`)
* **Header & Aksi Cepat:** Tombol **Edit Data** (mengubah nama, no. HP, dan alamat anggota) serta tombol **Nonaktifkan Anggota / Aktifkan Anggota**.
* **Tab 1 — Profil & Simpanan:**
  * Kartu **Informasi Pribadi** (NIK, Nomor HP, Domisili Kopdes, Alamat, Pekerjaan).
  * Kartu **Ringkasan Keanggotaan & Simpanan** (Simpanan Pokok + badge `Lunas`, Wajib, Sukarela, Total Simpanan, serta Status Verifikasi KTP).
  * **Modal Dokumen Verifikasi Identitas (`Lihat Dokumen`):** Menampilkan pratinjau kartu e-KTP dengan NIK anggota, hasil *scan* wajah dengan indikator `Liveness OK`, persentase kecocokan wajah, dan tanggal verifikasi.
* **Tab 2 — Riwayat Belanja:**
  * 3 kartu ringkasan belanja milik anggota tersebut + tabel riwayat belanja ber-pagination (5 data/halaman) + modal detail struk.

### 4.4. Transaksi Belanja (`/pengurus/transaksi-belanja` — `ManageShoppingPage.tsx`)
* 3 kartu rekapitulasi: **Total Omzet Bulan Ini**, **Total Transaksi**, dan **Rata-Rata Belanja**.
* Pencarian nama anggota / nomor struk / kategori item dan filter status (**Semua**, **Selesai**, **Diproses**, **Dibatalkan**).
* Tabel seluruh transaksi belanja anggota ber-pagination (10 data/halaman) dengan modal detail struk.

### 4.5. Permohonan Layanan Anggota (`/pengurus/permohonan` — `ManageRequestsPage.tsx`)
* Terdiri dari 2 tab utama dengan indikator jumlah pengajuan:
  1. **Pindah Domisili:** Menampilkan anggota, desa asal -> desa tujuan, tanggal, status, dan aksi **Setujui** / **Tolak** / **Detail**. Jika disetujui, domisili desa anggota ikut diperbarui.
  2. **Penghapusan Akun:** Menampilkan anggota, alasan penghapusan, tanggal, status, dan aksi **Setujui** / **Tolak** / **Detail**. Jika disetujui, status anggota otomatis diubah menjadi `nonaktif`.
* Dilengkapi filter status, pencarian, dan pagination (10 data/halaman).

### 4.6. Helpdesk & Pengaduan Masuk (`/pengurus/helpdesk` — `ManagerHelpdeskPage.tsx`)
* Filter status tiket (**Semua**, **Menunggu**, **Ditangani**, **Selesai**) dengan jumlah masing-masing.
* Tampilan *split-panel*: daftar tiket masuk beserta pencarian di sebelah kiri, dan ruang percakapan aktif di sebelah kanan.
* Pengurus dapat membalas pesan anggota secara langsung, mengubah status tiket menjadi **Tandai Ditangani**, atau menutup tiket dengan **Selesaikan Tiket**.

---

## 5. Struktur Basis Data & Migrasi SQL (`src/supabase/migrations/`)

Seluruh tabel pada schema `public` telah diamankan dengan **Row Level Security (RLS)** agar anggota hanya dapat melihat data miliknya sendiri, sedangkan pengurus memiliki akses operasional penuh:

| Berkas Migrasi | Fungsi |
| :--- | :--- |
| `all_in_one_setup.sql` | Instalasi 1-klik seluruh tabel dasar, relasi, trigger, RLS, FAQ, dan tabel fitur v1.1. |
| `001_initial_schema.sql` | Tabel `profiles`, `members`, `savings`, `loans`, `help_contents`, dan `audit_logs`. |
| `002_rls_policies.sql` | Kebijakan RLS untuk seluruh tabel dasar dan fungsi helper `is_pengurus()`. |
| `003_seed_help_contents.sql` | Data awal panduan dan FAQ SIMKOPDES. |
| `004_v1_1_features.sql` | Tabel & RLS untuk `domisili_transfer_requests`, `account_deletion_requests`, `helpdesk_tickets`, dan `helpdesk_messages`. |
| `005_seed_demo_data.sql` | Ekstensi tabel `shopping_transactions` + kolom profil lengkap, serta **seed 52 akun** (1 pengurus + 51 anggota multi-bulan), simpanan, transaksi belanja, permohonan layanan, dan tiket helpdesk. |
