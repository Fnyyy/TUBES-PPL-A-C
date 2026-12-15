# Panduan Deployment, Konfigurasi Lingkungan, dan SOP Operasional — YouthHeal

Dokumen ini merupakan panduan teknis instalasi, konfigurasi lingkungan pengembangan maupun produksi, kebijakan keamanan penyimpanan berkas privat, pemeliharaan basis data, serta prosedur penanganan insiden pada platform **YouthHeal**.

---

## 1. Prasyarat Perangkat Lunak

| Komponen | Versi Minimum | Rekomendasi Produksi | Catatan |
| :--- | :--- | :--- | :--- |
| **PHP** | `8.2.x` | `8.3.x` (PHP-FPM) | Ekstensi wajib: `pdo_pgsql` / `pdo_sqlite`, `mbstring`, `openssl`, `fileinfo`, `ctype`, `tokenizer`, `xml`, `curl` |
| **Composer** | `2.6+` | `2.8+` | Manajemen dependensi Laravel 11 & Sanctum |
| **Node.js** | `20.11 LTS` | `22.x LTS` | Runtime kompilasi Next.js 15 App Router & TypeScript 5 |
| **Basis Data** | SQLite 3.35+ (Dev) | PostgreSQL 16+ (Prod) | Mendukung transaksi penuh, indeks komposit, dan tipe JSON |
| **Web Server / Proxy** | Artisan + Next Dev | Nginx 1.26+ (TLS 1.3) | Reverse proxy `/api/*` ke backend PHP-FPM dan `/*` ke Next.js |

---

## 2. Struktur Direktori Monorepo

```text
TUBES-PPL-A-C/
├── backend/                          # Layanan REST API Laravel 11
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/      # Controller endpoint publik, konselor, & admin
│   │   │   └── Middleware/           # EnsurePermission (RBAC), EnsureUserIsAdmin, Timezone
│   │   ├── Models/                   # Eloquent ORM Models (Report, Faq, Institution, dll.)
│   │   └── Services/                 # ActivityLogger (Audit Trail) & MasterDataService
│   ├── database/
│   │   ├── factories/                # Factory pengujian otomatis
│   │   ├── migrations/               # Skema tabel berurutan (31 migrasi)
│   │   └── seeders/                  # Seeder RBAC, Institusi, Kategori, Keparahan, Hotline, Mood, FAQ
│   ├── routes/
│   │   └── api.php                   # Definisi seluruh rute REST API (/api/*)
│   ├── storage/
│   │   └── app/private/              # Ruang penyimpanan privat lampiran bukti laporan (PBI-02)
│   └── tests/
│       ├── Browser/                  # End-to-End UI test berbasis Laravel Dusk
│       └── Feature/                  # Pengujian integrasi HTTP, RBAC, & validasi skema
├── frontend/                         # Aplikasi Web Next.js 15 (App Router + TypeScript)
│   ├── src/
│   │   ├── app/                      # Halaman rute (/report, /track, /login, /dashboard/*)
│   │   ├── components/               # Komponen UI modular & animasi interaktif
│   │   └── lib/                      # Klien HTTP Bearer (api.ts) & utilitas debounce/validasi
│   └── next.config.js                # Konfigurasi proxy rewrite /api/* -> 127.0.0.1:8000
└── docs/                             # Dokumentasi arsitektur, OpenAPI 3.0, QA/UAT, & operasional
```

---

## 3. Instalasi Lingkungan Pengembangan Lokal

### 3.1 Konfigurasi Backend (Laravel 11)

1. Masuk ke direktori `backend` dan pasang seluruh paket Composer:
   ```powershell
   cd backend
   composer install
   ```
2. Salin berkas konfigurasi lingkungan dan bangkitkan kunci enkripsi aplikasi:
   ```powershell
   Copy-Item .env.example .env
   php artisan key:generate
   ```
3. Sesuaikan koneksi basis data pada `backend/.env`:
   - **Mode Cepat (SQLite Lokal)**:
     ```dotenv
     DB_CONNECTION=sqlite
     FILESYSTEM_DISK=local
     ```
   - **Mode PostgreSQL**:
     ```dotenv
     DB_CONNECTION=pgsql
     DB_HOST=127.0.0.1
     DB_PORT=5432
     DB_DATABASE=youthheal_db
     DB_USERNAME=postgres
     DB_PASSWORD=rahasia_lokal
     FILESYSTEM_DISK=local
     ```
4. Jalankan seluruh migrasi skema beserta data awal (*seeders*):
   ```powershell
   php artisan migrate --seed
   php artisan db:seed --class=AccessControlSeeder
   php artisan db:seed --class=InstitutionSeeder
   php artisan db:seed --class=CategorySeeder
   php artisan db:seed --class=SeverityLevelSeeder
   php artisan db:seed --class=EmergencyContactSeeder
   php artisan db:seed --class=MoodOptionSeeder
   php artisan db:seed --class=FaqSeeder
   ```
5. Bersihkan tembolok konfigurasi dan nyalakan server API pada `127.0.0.1:8000`:
   ```powershell
   php artisan optimize:clear
   php artisan serve --host=127.0.0.1 --port=8000
   ```

### 3.2 Konfigurasi Frontend (Next.js 15)

1. Buka terminal baru pada direktori `frontend` dan pasang dependensi Node.js:
   ```powershell
   cd frontend
   npm install
   ```
2. Pastikan aturan `rewrites()` pada `frontend/next.config.js` mengarah ke `http://127.0.0.1:8000/api/:path*`.
3. Jalankan pemeriksaan tipe statis TypeScript dan nyalakan server pengembangan pada port `3000`:
   ```powershell
   .\node_modules\.bin\tsc.cmd --noEmit
   npm run dev
   ```
4. Buka aplikasi di peramban melalui `http://localhost:3000`.

---

## 4. Akun Bawaan Pengujian & Peran Akses

| Peran Sistem | Email Masuk | Kata Sandi | Cakupan Akses Utama |
| :--- | :--- | :--- | :--- |
| **Super Admin / Guru BK Utama** | `bk@sekolah.ac.id` | `password` | Akses penuh laporan publik & mitra, master data, akun, role, institusi, artikel, FAQ, kuis, pengumuman, & audit log |
| **Admin Cadangan Sekolah** | `bk@sekolah.sch.id` | `password` | Pengelolaan dashboard konselor & master konten edukasi |
| **Staf Konseling** | `staff@sekolah.ac.id` | `password` | Pemantauan dashboard, catatan konseling, testimoni, kuis, mood, & FAQ |

> **Peringatan Produksi:** Segera ganti seluruh kata sandi akun bawaan dan cabut akun demonstrasi sebelum membuka akses jaringan publik.

---

## 5. Konfigurasi Keamanan Produksi (Hardening Checklist)

### 5.1 Variabel Lingkungan Produksi (`backend/.env`)

```dotenv
APP_NAME=YouthHeal
APP_ENV=production
APP_DEBUG=false
APP_URL=https://youthheal.id
APP_TIMEZONE=Asia/Jakarta

LOG_CHANNEL=daily
LOG_LEVEL=warning

FILESYSTEM_DISK=local
SANCTUM_TOKEN_EXPIRATION=720
```

### 5.2 Contoh Konfigurasi Reverse Proxy Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name youthheal.id;

    client_max_body_size 6M;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Teruskan permintaan REST API ke backend Laravel PHP-FPM / Octane
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Teruskan seluruh rute antarmuka ke server Next.js (next start)
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 5.3 Perlindungan Direktori Bukti Laporan (`PBI-02`)
- Jangan pernah menjalankan `php artisan storage:link` untuk folder bukti laporan jika mengarahkan ke direktori bukti.
- Pastikan seluruh lampiran bukti tetap tersimpan di `backend/storage/app/private` dengan izin berkas sistem operasi `0600` (hanya dapat dibaca oleh user proses PHP-FPM).
- Respons endpoint `GET /api/reports/{report}/evidence` wajib mempertahankan header:
  - `Cache-Control: no-store, no-cache, must-revalidate, private`
  - `X-Content-Type-Options: nosniff`

---

## 6. Prosedur Operasional Standar (SOP) & Troubleshooting

### 6.1 Pencadangan & Retensi Data
1. **Basis Data Utama**: Jadwalkan `pg_dump` terenkripsi setiap hari pukul `01:00 WIB` dengan retensi bergilir 30 hari.
2. **Storage Bukti Privat**: Sinkronkan `backend/storage/app/private` ke volume terenkripsi dengan kontrol akses terbatas hanya bagi administrator infrastruktur.
3. **Retensi Hasil Kuis Anonim (`PBI-14`)**: Admin dapat membersihkan data statistik kuis lama yang melampaui periode evaluasi semester melalui halaman `/dashboard/hasil-kuis` (`DELETE /api/admin/hasil-kuis?before=YYYY-MM-DD`).

### 6.2 Diagnosis Kendala Umum

| Gejala di Antarmuka | Penyebab Umum | Solusi Penanganan |
| :--- | :--- | :--- |
| Seksi beranda menampilkan *"Gagal memuat FAQ"* atau daftar kategori kosong | Server backend Laravel belum berjalan di `127.0.0.1:8000` atau cache rute lawas masih aktif | Jalankan `php artisan optimize:clear` lalu `php artisan serve --host=127.0.0.1 --port=8000` |
| Halaman dashboard langsung mengarahkan ulang ke `/login` | Token `youtheal_token` pada `localStorage` peramban sudah dicabut atau berasal dari sesi basis data lama | Masuk kembali di `/login`; klien `api.ts` otomatis membersihkan token kedaluwarsa (`HTTP 401`) |
| Dropdown sekolah mitra pada `/report` kosong | Tabel `institutions` belum di-seed atau seluruh institusi berstatus nonaktif | Jalankan `php artisan db:seed --class=InstitutionSeeder` atau aktifkan institusi melalui `/dashboard/institutions` |
| Unggah bukti laporan gagal dengan galat ukuran berkas di produksi | Batas `upload_max_filesize` PHP atau `client_max_body_size` Nginx masih di bawah 5 MB | Setel `upload_max_filesize = 6M`, `post_max_size = 8M` di `php.ini`, serta `client_max_body_size 6M;` di Nginx |
| Eksekusi `npx` di Windows PowerShell ditolak karena *Execution Policy* | Kebijakan skrip `.ps1` Windows memblokir pembungkus `npx.ps1` | Panggil biner `.cmd` langsung, misalnya `.\node_modules\.bin\tsc.cmd --noEmit` atau `.\node_modules\.bin\next.cmd dev` |
