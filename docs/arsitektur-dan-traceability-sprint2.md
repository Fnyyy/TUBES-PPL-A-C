# Arsitektur Sistem, Matriks RBAC, dan Traceability Matrix Sprint 2 — YouthHeal

Dokumen ini merangkum arsitektur perangkat lunak, pemodelan basis data relasional, aturan isolasi multi-institusi (multi-tenant routing), matriks kendali akses berbasis peran (RBAC), serta pemetaan ketertelusuran kebutuhan (*Requirement Traceability Matrix*) dari **PBI-01** hingga **PBI-22** pada platform **YouthHeal**.

---

## 1. Gambaran Umum Arsitektur Decoupled

YouthHeal menerapkan pemisahan tegas (*decoupled client-server architecture*) antara antarmuka pengguna berbasis **Next.js 15 App Router (TypeScript)** dan layanan REST API berbasis **Laravel 11**:

```mermaid
flowchart LR
  subgraph Client["Frontend — Next.js 15 (Port 3000)"]
    PublicUI["Beranda, Lapor Anonim, Lacak Tiket, Kuis, Mood, FAQ"]
    StaffUI["Portal Dashboard Konselor, Guru BK & Super Admin"]
  end
  subgraph API["Backend — Laravel 11 REST API (Port 8000)"]
    Throttle["Rate Limiter & Input Validator"]
    Auth["Sanctum Bearer Auth + EnsurePermission RBAC"]
    Domain["Controllers & Domain Services"]
    Audit["ActivityLogger Audit Trail"]
  end
  subgraph Storage["Persistensi & Penyimpanan"]
    DB[("PostgreSQL / SQLite Relational DB")]
    Vault[("Private Evidence Disk Storage")]
  end
  PublicUI -->|"JSON / Multipart via /api/*"| Throttle
  StaffUI -->|"Authorization: Bearer <token>"| Auth
  Throttle --> Domain
  Auth --> Domain
  Domain --> DB
  Domain --> Vault
  Domain --> Audit
  Audit --> DB
```

### Keputusan Arsitektural Utama
1. **Zero-Identity Anonymous Reporting**: Pengiriman laporan (`POST /api/reports`), pelacakan kode tiket (`GET /api/reports/track/{code}`), pengiriman kuis deteksi dini (`POST /api/kuis/submit`), dan pencatatan emosi harian (`POST /api/mood-logs`) tidak menyimpan cookie sesi pelapor, alamat email siswa, maupun NISN.
2. **Private Evidence Vault**: Lampiran bukti laporan disimpan pada disk `local` privat (`storage/app/private/evidence`), bukan `public/storage`, sehingga URL berkas tidak pernah bisa ditebak atau diakses langsung tanpa melewati verifikasi token dan kepemilikan institusi di `ReportController::evidence`.
3. **Multi-Tenant Case Routing**:
   - Laporan **Umum / Independen** (`institution_id = NULL`) diarahkan ke **Konselor Publik YouthHeal** (`reports.public.view` / `reports.public.manage`).
   - Laporan **Afiliasi Sekolah/Kampus Mitra** (`institution_id = <ID>`) diisolasi sehingga hanya dapat dilihat dan ditindaklanjuti oleh **Admin/Guru BK Sekolah Mitra terkait** (`reports.school.view` dengan pencocokan `user.institution_id === report.institution_id`) atau `super_admin`.
4. **Confidential Internal Memos & Append-Only Counseling Records**:
   - Tanggapan laporan dengan `is_internal = true` hanya dikembalikan pada endpoint konselor (`GET /api/reports/{id}`) dan disaring keluar dari endpoint pelapor (`GET /api/reports/track/{code}`).
   - Catatan sesi konseling (`counseling_notes`) menerapkan sifat *append-only* melalui daftar `addendums` berstempel waktu tanpa mengizinkan penghapusan maupun perubahan isi sesi asli.

---

## 2. Pemodelan Entitas Basis Data (ERD)

```mermaid
erDiagram
  INSTITUTIONS ||--o{ USERS : "menaungi"
  INSTITUTIONS ||--o{ REPORTS : "menerima afiliasi"
  ROLES ||--o{ USERS : "memberi peran"
  ROLES ||--o{ ROLE_PERMISSIONS : "memiliki"
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : "terdaftar pada"
  USERS ||--o| COUNSELOR_PROFILES : "profil konselor"
  USERS ||--o{ ACTIVITY_LOGS : "mencatat aksi"
  CATEGORIES ||--o{ REPORTS : "mengklasifikasi"
  REPORTS ||--o{ REPORT_RESPONSES : "ditindaklanjuti"
  USERS ||--o{ REPORT_RESPONSES : "menulis tanggapan"
  MOOD_OPTIONS ||--o{ MOOD_LOGS : "direfleksikan"
  USERS ||--o{ COUNSELING_NOTES : "mencatat sesi"
  USERS ||--o{ ANNOUNCEMENTS : "mempublikasikan"
  USERS ||--o{ TESTIMONIALS : "mengkurasi"
```

### Kamus Tabel Inti
| Nama Tabel | Kunci Utama | Kolom Penting | Fungsi Modul |
| :--- | :--- | :--- | :--- |
| `reports` | `id` | `tracking_code` (unik 6 karakter), `category_id`, `institution_id`, `severity`, `status`, `evidence_path` | Penyimpanan laporan perundungan anonim & routing kanal (PBI-01, PBI-02) |
| `report_responses` | `id` | `report_id`, `user_id`, `message`, `is_internal` | Balasan resmi ke pelapor & memo rujukan internal konselor (PBI-03) |
| `institutions` | `id` | `name`, `code` (unik), `institution_type`, `is_active` | Master institusi sekolah/kampus mitra aktif & nonaktif (PBI-01) |
| `categories` | `id` | `name`, `slug` (unik), `description`, `is_active` | Master kategori perundungan (PBI-04) |
| `severity_levels` | `id` | `name`, `code`, `color`, `sla_hours`, `level_order`, `is_active` | Master tingkat keparahan & batas SLA penanganan (PBI-05) |
| `emergency_contacts` | `id` | `name`, `institution_name`, `phone_number`, `whatsapp_number`, `operational_hours`, `is_active` | Direktori layanan hotline darurat nasional (PBI-06) |
| `users` & `counselor_profiles` | `id` | `email`, `role`, `role_id`, `institution_id`, `account_type`, `availability` | Akun konselor publik, Guru BK mitra, & Super Admin (PBI-07) |
| `roles`, `permissions`, `role_permissions` | `id` | `name`, `display_name`, `role_id`, `permission_id` | Matriks hak akses granular berbasis permission (PBI-08) |
| `activity_logs` | `id` | `user_id`, `action`, `subject_type`, `subject_id`, `old_values`, `new_values`, `ip_address` | Rekam jejak audit seluruh perubahan sensitif sistem (PBI-09) |
| `articles` & `tags` | `id` | `title`, `excerpt`, `content`, `name`, `slug` | Artikel edukasi anti-perundungan & pengelompokan topik (PBI-10, PBI-11) |
| `faqs` | `id` | `question`, `answer`, `category`, `sort_order`, `is_active` | Basis pengetahuan pertanyaan umum pengguna (PBI-12) |
| `soal_kuis`, `hasil_kuis`, `rekomendasi_kuis` | `id` | `pertanyaan`, `bobot_a`, `bobot_b`, `skor_total`, `kategori_hasil`, `pesan`, `cta_url` | Kuis deteksi dini, analitik hasil, & rekomendasi tindakan (PBI-13..15) |
| `mood_options` & `mood_logs` | `id` | `label`, `emoji`, `color`, `is_active`, `mood_option_id` | Pemantauan kondisi emosional siswa secara agregat (PBI-16) |
| `counseling_notes` | `id` | `record_code`, `student_name`, `session_date`, `content`, `addendums` (JSON) | Rekam sesi konseling rahasia bersifat append-only (PBI-17) |
| `announcements` | `id` | `title`, `content`, `category`, `partner_name`, `start_date`, `end_date`, `is_active` | Pengumuman publik & kampanye sekolah mitra (PBI-19) |
| `testimonials` | `id` | `author_alias`, `content`, `is_featured`, `is_draft`, `publish_at`, `deleted_at` | Cerita keberhasilan pemulihan penyintas terjadwal (PBI-20) |
| `peer_supporters` | `id` | `full_name`, `email`, `institution`, `verification_status`, `is_active` | Pendaftaran & verifikasi Duta Sebaya / Peer Supporter (PBI-22) |

---

## 3. Matriks Kendali Akses Role & Permission (RBAC)

| Kode Permission | Deskripsi Wewenang | `super_admin` | `public_counselor` | `school_admin` (Guru BK Mitra) |
| :--- | :--- | :---: | :---: | :---: |
| `accounts.manage` | Kelola akun konselor, staf mitra, & verifikasi Peer Supporter | Ya | Tidak | Tidak |
| `roles.manage` | Ubah pemetaan permission pada setiap role | Ya | Tidak | Tidak |
| `institutions.manage` | Tambah, ubah, & nonaktifkan institusi sekolah/kampus mitra | Ya | Tidak | Tidak |
| `reports.public.view` | Lihat daftar, detail, bukti, ringkasan, & ekspor laporan publik | Ya | Ya | Tidak |
| `reports.public.manage` | Ubah status, kirim tanggapan, & tulis memo pada laporan publik | Ya | Ya | Tidak |
| `reports.school.view` | Lihat laporan sekolah mitra (terbatas pada `institution_id` sendiri bagi `school_admin`) | Ya (Semua) | Tidak | Ya (Institusinya) |
| `reports.school.manage` | Tindak lanjuti laporan sekolah mitra (`institution_id` sendiri bagi `school_admin`) | Ya (Semua) | Tidak | Ya (Institusinya) |
| `activity_logs.view` | Tinjau riwayat aktivitas & jejak audit operasional | Ya | Tidak | Tidak |

---

## 4. Requirement Traceability Matrix (RTM) Sprint 1 & Sprint 2

| Kode PBI | Nama Fitur / Kebutuhan Produk | Komponen Backend Utama | Komponen Frontend Utama | Berkas Pengujian Otomatis |
| :--- | :--- | :--- | :--- | :--- |
| **PBI-01** | Pelaporan Anonim, Lacak Tiket, Pagination, Statistik, Sort Darurat, Institusi Mitra & Ekspor CSV | `ReportController`, `InstitutionController` | `app/report/page.tsx`, `app/track/page.tsx`, `app/dashboard/page.tsx`, `app/dashboard/institutions/page.tsx` | `ReportSubmissionTest`, `ReportDashboardFilterTest`, `ReportPaginationTest`, `ReportSummaryTest`, `ReportPrioritySortTest`, `ReportExportTest`, `InstitutionManagementTest`, `ReportSubmitTest` (Dusk), `TrackReportFoundTest` (Dusk) |
| **PBI-02** | Lampiran Bukti Laporan Privat (JPG/PNG/WebP/PDF maks. 5 MB) & Penampil Terautentikasi | `ReportController@store`, `ReportController@evidence` | Drag-and-drop & preview di `app/report/page.tsx`, blob viewer di `app/dashboard/page.tsx` | `ReportEvidenceTest`, `ReportLifecycleTest` |
| **PBI-03** | Tindak Lanjut Konselor, Pembaruan Status, Memo Rujukan Internal & Integrasi Audit | `ReportController@show`, `updateStatus`, `respond`, `ActivityLogger` | Modal detail & form tindak lanjut di `app/dashboard/page.tsx`, label audit di `app/dashboard/activity-logs/page.tsx` | `ReportFollowUpTest`, `ReportLifecycleTest` |
| **PBI-04** | CRUD Master Kategori Perundungan | `CategoryController`, `MasterDataService`, `CategorySeeder` | `components/pbi4/CategoryManager.tsx`, `app/pbi-456/page.tsx` | `PbiMasterDataTest` |
| **PBI-05** | CRUD Master Tingkat Keparahan & Urutan SLA | `SeverityLevelController`, `SeverityLevelSeeder` | `components/pbi5/SeverityManager.tsx`, `app/pbi-456/page.tsx` | `PbiMasterDataTest` |
| **PBI-06** | CRUD Kontak Darurat Nasional & Widget Beranda + Panic Exit | `EmergencyContactController`, `EmergencyContactSeeder` | `components/pbi6/EmergencyContactManager.tsx`, `components/EmergencyContactsWidget.tsx` | `PbiMasterDataTest` |
| **PBI-07** | Manajemen Akun Konselor Publik & Staf Mitra Sekolah | `AuthController`, `CounselorController` | `app/login/page.tsx`, `app/dashboard/accounts/page.tsx` | `docs/pengujian-pbi-07-09.md` |
| **PBI-08** | Manajemen Role & Hak Akses Granular (RBAC) | `RoleController`, `EnsurePermission`, `AccessControlSeeder` | `app/dashboard/roles/page.tsx` | `ReportDashboardFilterTest`, `InstitutionManagementTest` |
| **PBI-09** | Audit Trail / Riwayat Aktivitas Sistem | `ActivityLogController`, `ActivityLogger` | `app/dashboard/activity-logs/page.tsx` | `ReportFollowUpTest`, `ReportExportTest` |
| **PBI-10** | Publikasi & Pengelolaan Artikel Edukasi | `ArticleController` | `components/ArticleSection.tsx`, `app/dashboard/artikel/page.tsx` | Pengujian integrasi endpoint `/api/articles` |
| **PBI-11** | CRUD Tag Kategori Materi Edukasi & FAQ | `TagController`, `Tag` | `app/dashboard/tag-artikel-faq/page.tsx` | Validasi unik & slug otomatis pada `TagController` |
| **PBI-12** | CRUD FAQ & Knowledge Base + Overview Dashboard | `FaqController`, `Faq`, `FaqSeeder` | `components/reactbits/FaqSection.tsx`, `app/dashboard/faq/page.tsx`, `app/dashboard/page.tsx` | `FaqManagementTest` |
| **PBI-13** | CRUD Soal Kuis Deteksi Dini Perundungan | `SoalKuisController`, `SoalKuis` | Widget kuis di `app/page.tsx`, `app/dashboard/soal-kuis/page.tsx` | Browser test Dusk CRUD Soal Kuis |
| **PBI-14** | Statistik, Koreksi & Retensi Hasil Kuis Siswa | `HasilKuisController`, `HasilKuis` | `app/dashboard/hasil-kuis/page.tsx` | Browser test Dusk Statistik & Retensi Hasil Kuis |
| **PBI-15** | CRUD Pesan Rekomendasi Tindak Lanjut Hasil Kuis | `RekomendasiKuisController`, `RekomendasiKuis` | `app/dashboard/rekomendasi-kuis/page.tsx`, `app/page.tsx` | `RekomendasiKuisReadTest`, `RekomendasiKuisUpdateTest`, `RekomendasiKuisDeleteNegativeTest` |
| **PBI-16** | CRUD Opsi Kondisi Emosional & Analitik Tren Mood Siswa | `MoodController`, `MoodOptionSeeder` | Widget mood di `app/page.tsx`, grafik di `app/dashboard/page.tsx`, `app/dashboard/mood/page.tsx` | Pengujian endpoint `/api/mood-options` & `/api/admin/mood-stats` |
| **PBI-17** | Manajemen Catatan / Rekam Hasil Konseling Rahasia (Append-Only Addendum) | `CounselingNoteController` | `app/dashboard/catatan-konseling/page.tsx` | Validasi imutabilitas konten asli & addendum berstempel waktu |
| **PBI-19** | CRUD Notifikasi & Pengumuman Publik / Kampanye Mitra | `AnnouncementController` | `components/AnnouncementBanner.tsx`, `components/AnnouncementManager.tsx` | Pengujian rentang tanggal aktif & prioritas pengumuman |
| **PBI-20** | CRUD Cerita Keberhasilan Pemulihan (Testimoni Terjadwal & Soft Delete) | `TestimonialController` | `components/TestimonialSection.tsx`, `components/TestimonialManager.tsx` | Pengujian filter `publish_at`, draft, featured, & trash restore |
| **PBI-22** | Pendaftaran Publik & Verifikasi Admin Program Duta / Peer Supporter | `PeerSupporterController` | Formulir pendaftaran & halaman verifikasi duta sebaya | Pengujian alur pendaftaran publik & pembaruan status verifikasi |
