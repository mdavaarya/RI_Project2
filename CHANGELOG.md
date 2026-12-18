# CHANGELOG — SIMKOPDES

Semua catatan perubahan, perbaikan bug, dan penambahan fitur aplikasi **SIMKOPDES (Sistem Informasi Koperasi Desa)** didokumentasikan di sini secara kronologis pada berkas terpisah dari `README.md`.

---

### [v1.2.1] - 2026-12-18
* Penambahan komponen `Pagination` (`src/components/ui/Pagination.tsx`) yang diterapkan pada seluruh tabel di Portal Pengurus (`ManageMembersPage`, `ManageShoppingPage`, `ManageRequestsPage`, tab Riwayat Belanja `MemberDetailPage`) dan Portal Anggota (`SavingsHistoryPage`, `MemberShoppingPage`) lengkap dengan reset otomatis ke halaman 1 saat filter/pencarian berubah.
* Perbaikan bug urutan React Hook (*Rendered more hooks than during the previous render*) pada halaman ber-pagination (`ManageShoppingPage`, `ManageMembersPage`, `ManageRequestsPage`, `MemberShoppingPage`) dengan memindahkan `useEffect` sebelum `if (loading)` sehingga rute `/pengurus/transaksi-belanja` dan halaman terkait tampil normal.
* Penyempurnaan integrasi Supabase Cloud pada `authService.ts`, `shoppingService.ts`, `accountActionService.ts`, dan `helpdeskService.ts` agar sesi login riil langsung mengambil data dari tabel Supabase dan menghindari error demo non-UUID.
* Pembaruan skrip seed `src/supabase/migrations/005_seed_demo_data.sql` menjadi **52 akun** (1 pengurus + 51 anggota) dengan data variatif multi-bulan (6 bulan terakhir) untuk simpanan, transaksi belanja, permohonan pindah domisili/hapus akun, dan tiket helpdesk.
* Perapian tampilan `Sidebar.tsx` dengan menghapus label teks `"Menu Pengurus Koperasi"` dan `"Menu Layanan Anggota"`.
* Penambahan dokumentasi lengkap alur dan fitur aplikasi pada [`docs/PANDUAN_ALUR_DAN_FITUR.md`](docs/PANDUAN_ALUR_DAN_FITUR.md).

### [v1.2.0] - 2026-12-16
* Implementasi sistem caching client-side terpusat (`src/utils/dataCache.ts`) dengan mekanisme *Stale-While-Revalidate* & *in-flight deduplication* pada seluruh service (`memberService`, `savingsService`, `helpService`, `helpdeskService`, `accountActionService`, `shoppingService`) sehingga perpindahan antar halaman tampil instan tanpa loading spinner berulang.
* Perombakan UI menyeluruh **Portal Pengurus** dengan palet warna `#C8102E` / `#FDEAEC` dan AppShell baru (`AppLayout`, `Sidebar` collapsible dengan animasi transisi lebar, `Navbar` dengan breadcrumb dinamis):
  - `ManagerDashboardPage`: Hero banner operasional, 4 kartu metrik anggota, tabel pendaftar terbaru, dan grafik batang aktivitas 6 bulan terakhir.
  - `ManageMembersPage` & `MemberDetailPage`: Daftar anggota dengan filter tab & modal tambah anggota, halaman detail anggota (`/pengurus/anggota/:id`), **Modal Dokumen Verifikasi Identitas** (e-KTP & hasil scan wajah), serta tab **Riwayat Belanja**.
  - `ManageShoppingPage` (`/pengurus/transaksi-belanja`): Rekapitulasi omzet, total transaksi, rata-rata belanja, filter status, dan modal detail transaksi.
  - `ManageRequestsPage` & `ManagerHelpdeskPage`: Tata letak baru verifikasi pindah domisili/hapus akun dan split-view chat tiket pengaduan.
* Perombakan UI menyeluruh **Portal Anggota** agar seragam dengan konsep & palet warna Admin (`#C8102E`):
  - `MemberDashboardPage`, `SavingsHistoryPage`, `ProfilePage` (perbaikan keseimbangan grid form), `HelpdeskPage`, `HelpPage`, serta halaman baru `MemberShoppingPage` (`/belanja`) lengkap dengan **Modal Detail Struk Belanja** & tombol cetak struk.
* Pembaruan halaman autentikasi `LoginPage` dan `RegisterPage` (termasuk penyesuaian ukuran card pendaftaran).
* Perbaikan bug routing & console: penambahan `end` pada `NavLink` `/bantuan`, pencegahan pengiriman ID demo non-UUID ke Supabase (`isUuid` guard), penghapusan request 404 ke tabel yang belum dibuat, serta penambahan future flags React Router v7.
* Penambahan skrip seed siap pakai `src/supabase/migrations/005_seed_demo_data.sql` untuk inisialisasi akun demo, simpanan, transaksi belanja, permohonan layanan, dan tiket helpdesk langsung di Supabase SQL Editor.

### [v1.1.3] - 2026-11-24
* Pembaruan formulir profil keanggotaan (`ProfilePage.tsx`): field **Alamat Domisili Terdaftar** kini dapat diubah secara langsung oleh anggota melalui mode Ubah Profil.
* Pembaruan `memberService.ts`: penambahan kapabilitas pembaruan field `alamat` pada tabel `members` yang terintegrasi secara sinkron pada Supabase Cloud maupun penyimpanan fallback lokal.
* Pembaruan kebijakan Row Level Security (RLS) PostgreSQL pada berkas `002_rls_policies.sql` dan `all_in_one_setup.sql` agar anggota memiliki hak izin memperbarui alamat tempat tinggal mereka secara aman.
* Optimalisasi autentikasi pada `authService.ts`: penambahan fallback instan untuk kredensial pengujian (`admin` & `anggota`) sehingga akun demo dapat langsung login tanpa terhambat respons 401 saat remote Supabase terhubung.

### [v1.1.2] - 2026-11-24
* Penambahan skrip migrasi database komprehensif `src/supabase/migrations/all_in_one_setup.sql` agar pengguna dapat melakukan inisialisasi basis data Supabase (tabel, relasi, RLS, trigger, seed data) hanya dengan satu kali klik di Supabase SQL Editor.
* Penambahan berkas migrasi `004_v1_1_features.sql` untuk modul perpindahan domisili, pengajuan hapus akun, dan helpdesk chat.

### [v1.1.1] - 2026-11-24
* Penambahan berkas konfigurasi `vercel.json` dengan aturan rewrite URL untuk Single Page Application (SPA), memastikan tidak ada kendala *page not found* (404) ketika pengguna merefresh rute atau membuka tautan langsung di Vercel.
* Penambahan panduan langkah-demi-langkah penerapan (*deployment*) ke platform Vercel pada `README.md`.
* Verifikasi kesiapan build produksi untuk hosting cloud.

### [v1.1.0] - 2026-11-23
* Perapian struktur direktori proyek: seluruh dokumen spesifikasi dan analisis (`PRD_SIMKOPDES_v1.1.md`, `UX-SPEC.md`, `INTERACTION-SPEC.md`, `DESIGN-SYSTEM.md`, `FEATURE-LIST-DATA-MODEL.md`, `ACCEPTANCE-CRITERIA.md`, `AGENTS.md`, `DECISIONS.md`) dipindahkan ke direktori khusus [`docs/`](docs/) agar repositori lebih tertata rapi.
* Implementasi fitur pemilihan domisili unit koperasi desa pada formulir pendaftaran anggota (`RegisterPage`).
* Implementasi fitur pengajuan perpindahan domisili koperasi desa pada halaman profil anggota (`ProfilePage`) beserta riwayat status pengajuan.
* Implementasi fitur pengajuan penghapusan akun keanggotaan pada halaman profil (`ProfilePage`) dengan dialog penjelasan konsekuensi hak simpanan dan konfirmasi persetujuan pengurus.
* Implementasi modul layanan Helpdesk & Chat internal (`/bantuan/chat`) dengan fitur percakapan langsung dengan pengurus, konfirmasi bot otomatis, dan pemantauan tiket tanpa perlu keluar ke aplikasi eksternal.
* Penambahan tautan kontak WhatsApp sebagai opsi komunikasi sekunder pelengkap chat internal.
* Penambahan kartu ringkasan riwayat pengaduan dan tautan cepat chat bantuan pada Beranda Anggota (`MemberDashboardPage`).
* Implementasi halaman peninjauan permohonan anggota untuk pengurus (`/pengurus/permohonan`) untuk menyetujui/menolak perpindahan domisili dan penutupan akun.
* Implementasi halaman manajemen Helpdesk & Chat Pengurus (`/pengurus/helpdesk`) untuk membaca dan membalas keluhan anggota secara langsung serta memperbarui status tiket.
* Pembaruan menu bilah samping (*Sidebar*) dan rute aplikasi (*App Routes*) untuk mendukung navigasi modul baru.

### [v1.0.1] - 2026-11-23
* Penyesuaian fleksibilitas identitas masuk akun admin/pengurus: mendukung alias `admin`, `admin@simkopdes.id`, `pengurus`, dan `pengurus@simkopdes.id`.
* Penambahan variasi kata sandi demo pengujian (`password123`, `admin123`, `admin`) agar penguji tidak terkunci saat pengujian lokal.
* Penambahan tombol pintas 1-klik pengisian kredensial demo pada formulir login untuk kemudahan verifikasi mandiri pengguna.
* Penambahan logika pengalihan otomatis (*auto-redirect*) setelah login: pengguna dengan peran pengurus langsung diarahkan ke `/pengurus/dashboard`.
* Perubahan tipe input identitas login menjadi teks agar peramban tidak memblokir input username tanpa format domain email.

### [v1.0.0] - 2026-11-23
* Inisialisasi proyek SIMKOPDES dari awal menggunakan React 18, Vite, TypeScript, dan Tailwind CSS.
* Implementasi Design System lengkap sesuai `DESIGN-SYSTEM.md` dengan warna primer `#176B52` dan token aksesibilitas.
* Implementasi integrasi Supabase (skema migrasi tabel, RLS policies, seed data panduan, dan service layer).
* Implementasi alur penanganan akses & pemulihan kegagalan (FR-01, LoadingState, ErrorState, ErrorBoundary).
* Implementasi login terproteksi, pengelolaan sesi, dan lupa kata sandi via email (FR-02).
* Implementasi formulir pendaftaran anggota dengan validasi NIK 16 digit dan pencegahan submit ganda (FR-03).
* Implementasi fitur utama anggota: Beranda Anggota, ringkasan saldo simpanan riil, riwayat simpanan, dan profil terlindungi (FR-04).
* Implementasi area pengurus koperasi: Ringkasan Pengurus, statistik operasional, dan pengelolaan/verifikasi status anggota (US-05).
* Implementasi Pusat Bantuan & FAQ interaktif serta bantuan kontekstual (FR-05).
* Implementasi batasan scope jujur untuk modul pinjaman (`LoanPlaceholderPage`).
* Validasi seluruh Acceptance Criteria (AC-001 hingga AC-042).
