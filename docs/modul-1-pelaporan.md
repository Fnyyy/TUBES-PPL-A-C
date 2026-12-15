# Modul 1 — Core Incident Reporting & Case Response

Penanggung jawab: **Funny Adi Setiawan** (PBI 1, 2, 3)

Dokumen ini menjelaskan alur, endpoint API, aturan akses, dan cara menguji modul pelaporan YouthHeal.

## Ringkasan PBI

| PBI | Fitur | Halaman |
|---|---|---|
| PBI-01 | CRUD laporan perundungan anonim: tipe pelaporan (Umum / Sekolah Mitra), kategori, urgensi, kronologi min. 30 karakter, kode tiket 6 karakter, lacak tiket, dashboard dengan filter | `/report`, `/track`, `/dashboard` |
| PBI-02 | Lampiran bukti JPG/PNG/WebP/PDF maks. 5MB, drag & drop, pratinjau, penyimpanan privat dan penampil aman untuk konselor | `/report`, `/dashboard` |
| PBI-03 | Tindak lanjut: ubah status, tanggapan untuk pelapor, memo rujukan internal, riwayat, dan audit trail | `/dashboard`, `/dashboard/activity-logs` |

## Alur

1. Pelapor mengisi `/report`, memilih **Umum/Independen** atau **Afiliasi Sekolah/Kampus Mitra**.
2. Backend membuat kode tiket unik 6 karakter. Laporan sekolah hanya diterima untuk institusi yang aktif.
3. Konselor melihat laporan di `/dashboard` sesuai rolenya:
   - `super_admin`: semua laporan
   - `public_counselor`: laporan kanal publik
   - `school_admin`: laporan sekolah miliknya saja
4. Konselor mengubah status dan mengirim tanggapan, atau menyimpan memo internal yang tidak terlihat oleh pelapor.
5. Pelapor memantau di `/track` dengan kode tiket: status, pihak penangan, dan tanggapan non-internal.

## Fitur final Sprint 2

- Pelaporan anonim Umum / Sekolah Mitra dengan kode tiket 6 karakter dan lacak tiket (PBI-01).
- Bukti JPG/PNG/WebP/PDF ≤ 5MB, disimpan privat, dilihat lewat endpoint terautentikasi sesuai cakupan role (PBI-02).
- Dashboard konselor: filter, pencarian, urutan prioritas darurat, ringkasan statistik, ekspor CSV, kelola institusi mitra (PBI-01).
- Tindak lanjut: status, tanggapan ke pelapor, memo internal, riwayat, dan audit trail (PBI-03).
- Pengamanan: akses per role (laporan di luar cakupan = `404`), throttle endpoint publik, id non-numerik = `404`, log aktivitas tanpa isi pesan.

## Endpoint API

Ringkasan seluruh endpoint modul ini. `Auth` = Bearer token Sanctum.

| Method | Endpoint | Auth / Permission | Fungsi |
|---|---|---|---|
| `GET` | `/api/categories` | publik | Kategori |
| `GET` | `/api/institutions` | publik | Institusi mitra aktif |
| `POST` | `/api/reports` | publik (throttle 20/mnt) | Kirim laporan |
| `GET` | `/api/reports/track/{code}` | publik (throttle 30/mnt) | Lacak tiket |
| `GET` | `/api/dashboard/reports` | `reports.*.view` | Daftar + filter + pagination 15 |
| `GET` | `/api/dashboard/reports/summary` | `reports.*.view` | Ringkasan statistik |
| `GET` | `/api/dashboard/reports/export` | `reports.*.view` | Ekspor CSV |
| `GET` | `/api/reports/{id}` | `reports.*.view` | Detail + riwayat tanggapan |
| `GET` | `/api/reports/{id}/evidence` | `reports.*.view` | File bukti |
| `PUT` | `/api/reports/{id}/status` | `reports.*.manage` | Ubah status |
| `POST` | `/api/reports/{id}/respond` | `reports.*.manage` | Tanggapan / memo internal |
| `GET` | `/api/v1/activity-logs` | `activity_logs.view` | Audit trail (lihat `/dashboard/activity-logs`) |
| `GET/POST/PUT/PATCH` | `/api/v1/institutions[...]` | `institutions.manage` | Kelola institusi mitra |

Rincian per kelompok:

### Publik

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/categories` | Daftar kategori perundungan, dibungkus `{success, data}`. Form `/report` hanya menampilkan yang `is_active`. |
| `GET` | `/api/institutions` | Institusi mitra aktif (`id`, `name`, `institution_type`) |
| `POST` | `/api/reports` | Kirim laporan (multipart). Field: `source` (`public`/`school`), `institution_id`, `category_id`, `severity` (`Ringan`/`Sedang`/`Parah`), `perpetrator_name`, `incident_date`, `incident_location`, `description` (30–2000), `photo` (jpg/png/webp/pdf ≤ 5MB). `category_id` harus kategori aktif. Dibatasi 20 permintaan/menit per IP (`429`). |
| `GET` | `/api/reports/track/{code}` | Lacak tiket (tidak peka huruf besar/kecil). Tanggal dalam ISO 8601. Memo internal, nama pelaku, dan path bukti tidak disertakan. Dibatasi 30 permintaan/menit per IP (`429`) agar kode tiket tidak bisa ditebak. |

### Konselor (Bearer token Sanctum)

| Method | Endpoint | Permission | Keterangan |
|---|---|---|---|
| `GET` | `/api/dashboard/reports` | `reports.*.view` | Filter: `status`, `search` (kode/pelaku/kronologi/lokasi), `source`, `severity`, `date_from` & `date_to` (`YYYY-MM-DD`, inklusif, `date_to >= date_from`). Urutan: `sort=latest` (default, terbaru dulu) atau `sort=priority` (lihat bawah). Nilai filter/urutan tidak valid ditolak `422`. |
| `GET` | `/api/dashboard/reports/summary` | `reports.*.view` | Ringkasan statistik (terbatas sesuai role): `total`, `by_status` (Pending/Investigating/Ditanggapi), `by_source` (public/school), `by_severity` (Ringan/Sedang/Parah), `last_7_days` (7 hari terakhir termasuk hari ini) |
| `GET` | `/api/dashboard/reports/export` | `reports.*.view` | Ekspor CSV (lihat bawah). Menerima filter `status`, `search`, `source`, `severity`, `date_from`, `date_to`, `sort` yang sama dengan daftar laporan; filter tidak valid ditolak `422`. |
| `GET` | `/api/reports/{id}` | `reports.*.view` | Detail + seluruh riwayat tanggapan (termasuk memo internal) |
| `GET` | `/api/reports/{id}/evidence` | `reports.*.view` | File bukti (inline, `Cache-Control: no-store`) |
| `PUT` | `/api/reports/{id}/status` | `reports.*.manage` | `status`: `Pending` / `Investigating` / `Ditanggapi` |
| `POST` | `/api/reports/{id}/respond` | `reports.*.manage` | `message`, `is_internal` (opsional). Tanggapan non-internal pertama mengubah `Pending` menjadi `Investigating`. |

### Pengelolaan institusi mitra (Super Admin)

Semua endpoint di bawah memakai `auth:sanctum` + permission `institutions.manage` (hanya `super_admin`). Role lain mendapat `403`.

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/v1/institutions` | Semua institusi **termasuk nonaktif**, beserta `reports_count`. Query: `search` (nama/kode), `is_active` (`1`/`0`). |
| `POST` | `/api/v1/institutions` | Tambah institusi. `name` wajib, `code` wajib dan unik, `institution_type` wajib (`school`/`university`/`other`), `address` opsional. |
| `PUT` | `/api/v1/institutions/{id}` | Ubah sebagian atau seluruh field; `is_active` dapat dikirim untuk mengaktifkan kembali. |
| `PATCH` | `/api/v1/institutions/{id}/deactivate` | Nonaktifkan (soft). Idempoten. |

Aturan:
- `code` otomatis diubah menjadi **huruf besar** dan dipangkas spasinya sebelum validasi, sehingga keunikan tidak peka huruf besar/kecil.
- Menonaktifkan hanya mengubah `is_active=false`; data institusi, pengguna, dan laporan lama tetap utuh. Institusi nonaktif hilang dari `GET /api/institutions` (publik) sehingga tidak dapat dipilih untuk laporan baru.
- Aksi dicatat ke log aktivitas: `institution_created`, `institution_updated` (hanya jika ada nilai yang berubah, memuat nilai lama/baru), `institution_deactivated`.

### Halaman kelola institusi (`/dashboard/institutions`)

Halaman frontend untuk endpoint `/api/v1/institutions`, dibuka lewat tautan **Institusi Mitra** di header `/dashboard` (di samping **Manajemen Akun**).

- Tabel: nama (beserta alamat), kode, tipe (Sekolah / Perguruan Tinggi / Lainnya), dan status Aktif/Nonaktif.
- Pencarian nama/kode dengan debounce 400 ms (parameter `search`).
- Form tambah dan edit dengan validasi klien (nama dan kode wajib, tipe valid, batas panjang). Kode diubah ke huruf besar sebelum dikirim. Galat dari server (mis. kode sudah dipakai) ditampilkan lewat `extractApiError`.
- **Nonaktifkan** meminta konfirmasi lebih dulu; data dan laporan lama tetap tersimpan.
- Tanpa token, atau token ditolak (`401`), pengguna dialihkan ke `/login`. Respons `403` menampilkan pesan bahwa fitur hanya untuk Super Admin.
- Fungsi klien di `frontend/src/lib/api.ts`: `getManagedInstitutions`, `createInstitution`, `updateInstitution`, `deactivateInstitution`; tipe `ManagedInstitution`, `InstitutionPayload`, `InstitutionType`.

### Ekspor laporan ke CSV

`GET /api/dashboard/reports/export` mengunduh laporan yang dapat diakses role pengguna (logika `accessibleReports()` dan filter yang sama dengan daftar, lewat method privat `filteredReports()`), tanpa pagination.

- Respons `streamDownload` bertipe `text/csv; charset=UTF-8`, diawali **BOM UTF-8** agar terbaca benar di Excel, dengan nama file `laporan-youthheal-YYYYMMDD-HHMMSS.csv`.
- Kolom: Kode Tiket, Kanal, Institusi, Kategori, Urgensi, Status, Tanggal Kejadian, Lokasi, Tanggal Lapor, Jumlah Tanggapan.
- **Tidak disertakan** demi privasi pelapor: kronologi, nama pelaku, path bukti, dan isi tanggapan/memo internal (hanya jumlah tanggapan).
- Sel teks yang diawali `=`, `+`, `-`, `@` diberi awalan `'` untuk mencegah injeksi formula spreadsheet.
- Dicatat ke log aktivitas sebagai `reports_exported`, memuat filter yang dipakai dan jumlah baris (bukan isi laporan).
- Frontend: tombol **Ekspor CSV** di `/dashboard` mengunduh lewat `fetch` dengan Bearer token (`api.exportReportsCsv`), hasilnya diubah menjadi blob dengan nama file `laporan-youthheal-YYYY-MM-DD.csv`, mengikuti filter, pencarian, dan urutan yang sedang aktif. Label aksi ditampilkan di `/dashboard/activity-logs`.

#### Prioritas laporan darurat (`sort=priority`)

Urutan: urgensi **Parah > Sedang > Ringan > tanpa urgensi**, lalu laporan **Pending** lebih dulu daripada yang sudah ditangani, lalu yang terbaru. Memakai `CASE` standar SQL sehingga jalan di SQLite dan PostgreSQL. Filter, pagination, dan batas akses role tetap berlaku.

Di `/dashboard`:
- Dropdown **Terbaru** / **Prioritas darurat** mengatur parameter `sort`.
- Laporan **Parah** berstatus Pending/Investigating ditandai border merah, ikon peringatan, dan label **Darurat**.
- Banner peringatan muncul jika ada laporan darurat Pending lebih dari 24 jam. Banner dihitung dari laporan pada halaman yang sedang dimuat, jadi gunakan urutan prioritas agar laporan darurat tampil di halaman pertama.

Laporan di luar cakupan role selalu mengembalikan `404`, sehingga keberadaannya tidak bocor.

## Privasi

- File bukti disimpan di disk `local` (privat), bukan `public`, dan hanya bisa diambil lewat endpoint terautentikasi.
- Log aktivitas (`report_status_updated`, `report_responded`, `report_internal_memo_added`, `reports_exported`) tidak menyimpan isi pesan tanggapan.

## Pengujian

```bash
cd backend
cp .env.example .env   # set DB_CONNECTION=sqlite dan DB_DATABASE=<path>/database/database.sqlite
composer install && php artisan key:generate
php artisan migrate:fresh --seed --force
php vendor/bin/phpunit

cd ../frontend && npm ci && npm run build
```

Test memakai SQLite in-memory (lihat `backend/phpunit.xml`), sehingga database lokal tidak tersentuh.

| File | Cakupan |
|---|---|
| `tests/Feature/ReportLifecycleTest.php` | Alur end-to-end: kirim laporan sekolah + bukti, isolasi dashboard antar sekolah, buka bukti, memo + tanggapan, ubah status, lacak tiket tanpa memo internal, audit trail |
| `tests/Feature/ReportSubmissionTest.php` | Pengiriman laporan, validasi, kategori nonaktif ditolak, afiliasi sekolah, daftar institusi, throttle lacak tiket |
| `tests/Feature/ReportDashboardTest.php` | Filter (status, pencarian, kanal, urgensi, rentang tanggal `date_from`/`date_to`), pagination, urutan prioritas darurat (`sort`), dan isolasi akses per role |
| `tests/Feature/ReportSummaryTest.php` | Ringkasan statistik dashboard dan isolasi per role |
| `tests/Feature/ReportEvidenceTest.php` | Upload bukti, tipe/ukuran, akses aman |
| `tests/Feature/ReportFollowUpTest.php` | Status, tanggapan, memo internal, lacak tiket |
| `tests/Feature/ReportExportTest.php` | Ekspor CSV: header/BOM, isolasi role, filter dan sort, kolom sensitif tidak bocor, proteksi formula, log `reports_exported` |
| `tests/Feature/InstitutionManagementTest.php` | CRUD institusi, validasi kode unik/tipe, `403` tanpa permission, nonaktif soft, dan hilang dari daftar publik |

### Browser test (Laravel Dusk)

`tests/Browser/ReportSubmitTest.php` (`/report`), `TrackReportFoundTest.php` dan `TrackReportNotFoundTest.php` (`/track`) memerlukan Chrome + ChromeDriver, frontend di `http://localhost:3000`, backend di `:8000` dengan database yang sudah di-seed. Test ini tidak ikut `phpunit` (suite `Feature` saja); jalankan dengan `php artisan dusk` bila Chrome tersedia.
