# Katalog Skenario Pengujian QA & UAT Sprint 2 — YouthHeal

Dokumen ini mendefinisikan skenario pengujian fungsional (*black-box*), validasi batas input, serta pengujian keamanan dan isolasi hak akses (*security & multi-tenant boundary testing*) untuk seluruh modul **YouthHeal** (**PBI-01** s.d. **PBI-22**).

## Lingkungan & Perintah Eksekusi Pengujian Otomatis

1. **Backend Feature & Integration Tests (PHPUnit + SQLite In-Memory)**:
   ```powershell
   cd backend
   php artisan test
   ```
2. **Frontend Static Type & Build Verification (Next.js 15 + TypeScript)**:
   ```powershell
   cd frontend
   .\node_modules\.bin\tsc.cmd --noEmit
   ```
3. **End-to-End Browser Tests (Laravel Dusk + Headless Chrome)**:
   ```powershell
   cd backend
   php artisan dusk
   ```

---

## Ringkasan Cakupan Skenario Pengujian

| Kode Uji | PBI | Kategori | Judul Skenario |
| :--- | :--- | :--- | :--- |
| `TC-01-01` | **PBI-01** | Positif | Kirim laporan anonim kanal publik dengan data valid |
| `TC-01-02` | **PBI-01** | Negatif | Tolak pengiriman laporan dengan kronologi kurang dari 30 karakter |
| `TC-01-03` | **PBI-01** | Negatif | Tolak pengiriman laporan menggunakan kategori yang sudah dinonaktifkan |
| `TC-01-04` | **PBI-01** | Positif | Kirim laporan terafiliasi sekolah mitra aktif |
| `TC-01-05` | **PBI-01** | Keamanan | Isolasi laporan antar sekolah mitra berbeda |
| `TC-01-06` | **PBI-01** | Keamanan | Isolasi laporan konselor publik terhadap laporan sekolah mitra |
| `TC-01-07` | **PBI-01** | Positif | Lacak tiket menampilkan pihak penangan dan tanggal ISO 8601 yang konsisten |
| `TC-01-08` | **PBI-01** | Keamanan | Pembatasan laju (rate limit) pada endpoint kirim laporan dan lacak tiket |
| `TC-01-09` | **PBI-01** | Positif & Negatif | Pagination daftar laporan dashboard konselor dan validasi parameter page |
| `TC-01-10` | **PBI-01** | Positif | Kartu ringkasan statistik laporan diperbarui otomatis setelah perubahan status |
| `TC-01-11` | **PBI-01** | Positif | Pengurutan prioritas darurat dan banner peringatan laporan Parah > 24 jam |
| `TC-01-12` | **PBI-01** | Positif & Negatif | CRUD dan penonaktifan lunak (soft deactivate) institusi mitra oleh Super Admin |
| `TC-01-13` | **PBI-01** | Keamanan | Ekspor CSV laporan mengikuti filter aktif dan menyensor kolom internal |
| `TC-02-01` | **PBI-02** | Keamanan | Unggah lampiran bukti gambar dan PDF hingga 5 MB ke storage privat |
| `TC-02-02` | **PBI-02** | Negatif | Tolak lampiran bukti bertipe tidak didukung atau melebihi 5 MB |
| `TC-02-03` | **PBI-02** | Keamanan | Penampil bukti aman di modal konselor dengan proteksi lintas institusi |
| `TC-03-01` | **PBI-03** | Positif | Kirim tanggapan konselor ke pelapor otomatis memajukan status laporan |
| `TC-03-02` | **PBI-03** | Keamanan | Simpan memo rujukan internal konselor tersembunyi dari pelapor |
| `TC-04-01` | **PBI-04** | Positif | CRUD kategori perundungan dan pembuatan slug unik otomatis |
| `TC-05-01` | **PBI-05** | Positif | CRUD tingkat keparahan dan pengurutan ulang level_order |
| `TC-06-01` | **PBI-06** | Positif | CRUD kontak darurat nasional dan tampilan widget hotline beranda |
| `TC-07-01` | **PBI-07** | Positif | Pembuatan akun konselor publik dan Guru BK sekolah mitra beserta status ketersediaan |
| `TC-08-01` | **PBI-08** | Keamanan | Pembaruan matriks permission pada role langsung berdampak pada akses API |
| `TC-09-01` | **PBI-09** | Keamanan | Pencatatan dan penyaringan riwayat aktivitas (audit trail) |
| `TC-10-01` | **PBI-10** | Positif | Publikasi artikel edukasi dan pratinjau ringkasan di beranda & dashboard |
| `TC-11-01` | **PBI-11** | Positif & Negatif | CRUD tag kategori materi edukasi dan FAQ dengan validasi nama unik |
| `TC-12-01` | **PBI-12** | Positif | Tampilan akordeon FAQ beranda pengguna, overview dashboard, dan CRUD halaman Kelola FAQ |
| `TC-13-01` | **PBI-13** | Positif | CRUD soal kuis deteksi dini dan sinkronisasi dengan widget kuis beranda |
| `TC-14-01` | **PBI-14** | Positif | Analitik distribusi hasil kuis per periode dan penghapusan retensi data lama |
| `TC-15-01` | **PBI-15** | Positif | CRUD pesan rekomendasi hasil kuis dan validasi pencegahan hapus pesan aktif |
| `TC-16-01` | **PBI-16** | Positif | Pencatatan mood siswa anonim dan filter rentang tanggal grafik emosi dashboard |
| `TC-17-01` | **PBI-17** | Keamanan | Pembuatan rekam hasil konseling rahasia dan penambahan addendum append-only |
| `TC-19-01` | **PBI-19** | Positif | CRUD pengumuman publik & mitra beserta penyaringan masa tayang aktif |
| `TC-20-01` | **PBI-20** | Positif | CRUD cerita pemulihan penyintas, penjadwalan tayang masa depan, dan pemulihan arsip (soft delete) |
| `TC-22-01` | **PBI-22** | Positif | Pendaftaran publik Duta Peer Supporter dan alur verifikasi oleh Admin |

---

## Spesifikasi Rinci Skenario Pengujian

### TC-01-01 — Kirim laporan anonim kanal publik dengan data valid
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Positif
- **Prakondisi**: Kategori aktif tersedia di DB
- **Langkah Pengujian**: Pilih tipe Umum, kategori aktif, urgensi Sedang, kronologi >= 30 karakter, klik Kirim
- **Hasil yang Diharapkan**: HTTP 201; sistem menampilkan kode tiket unik 6 karakter alfanumerik huruf besar; status awal Pending
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-02 — Tolak pengiriman laporan dengan kronologi kurang dari 30 karakter
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Negatif
- **Prakondisi**: Formulir /report terbuka
- **Langkah Pengujian**: Isi kronologi 12 karakter lalu kirim formulir
- **Hasil yang Diharapkan**: HTTP 422; pesan validasi spesifik muncul di bawah kolom kronologi tanpa mereset isian lain
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-03 — Tolak pengiriman laporan menggunakan kategori yang sudah dinonaktifkan
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Negatif
- **Prakondisi**: Kategori ID 3 berstatus is_active = false
- **Langkah Pengujian**: Kirim POST /api/reports dengan category_id = 3
- **Hasil yang Diharapkan**: HTTP 422; server menolak category_id nonaktif demi menjaga integritas pelaporan
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-04 — Kirim laporan terafiliasi sekolah mitra aktif
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Positif
- **Prakondisi**: Institusi SMAN 1 Bandung aktif
- **Langkah Pengujian**: Pilih Afiliasi Sekolah Mitra, pilih SMAN 1 Bandung, lengkapi kronologi, kirim
- **Hasil yang Diharapkan**: HTTP 201; laporan tersimpan dengan institution_id sekolah tersebut dan hanya tampak bagi Guru BK SMAN 1 Bandung & Super Admin
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-05 — Isolasi laporan antar sekolah mitra berbeda
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Guru BK Sekolah A login ke dashboard
- **Langkah Pengujian**: Akses GET /api/dashboard/reports saat terdapat laporan milik Sekolah B dan laporan Publik
- **Hasil yang Diharapkan**: HTTP 200; daftar laporan maupun angka ringkasan statistik hanya memuat laporan Sekolah A
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-06 — Isolasi laporan konselor publik terhadap laporan sekolah mitra
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Konselor Publik login ke dashboard
- **Langkah Pengujian**: Akses GET /api/dashboard/reports dan GET /api/reports/{id_sekolah}
- **Hasil yang Diharapkan**: Daftar hanya menampilkan laporan publik; akses langsung ke ID laporan sekolah mitra ditolak dengan HTTP 403
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-07 — Lacak tiket menampilkan pihak penangan dan tanggal ISO 8601 yang konsisten
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Positif
- **Prakondisi**: Laporan kode YH88AB tersedia
- **Langkah Pengujian**: Buka /track, ketik YH88AB pada kolom pencarian ber-debounce
- **Hasil yang Diharapkan**: HTTP 200; tampil status terkini, label pihak penangan (Konselor Publik / Guru BK sekolah), dan format tanggal lokal id-ID yang valid
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-08 — Pembatasan laju (rate limit) pada endpoint kirim laporan dan lacak tiket
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Klien berada pada satu IP yang sama
- **Langkah Pengujian**: Kirim lebih dari 30 permintaan beruntun dalam 1 menit ke /api/reports/track/{code}
- **Hasil yang Diharapkan**: Permintaan ke-31 ditolak dengan HTTP 429 Too Many Requests untuk mencegah brute-force kode tiket 6 karakter
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-09 — Pagination daftar laporan dashboard konselor dan validasi parameter page
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Positif & Negatif
- **Prakondisi**: Terdapat 22 laporan pada cakupan konselor
- **Langkah Pengujian**: Buka halaman 1 (15 item), klik Berikutnya ke halaman 2 (7 item), serta uji ?page=0
- **Hasil yang Diharapkan**: Halaman 2 memuat sisa 7 laporan; permintaan ?page=0 ditolak tegas dengan HTTP 422
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-10 — Kartu ringkasan statistik laporan diperbarui otomatis setelah perubahan status
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Positif
- **Prakondisi**: Dashboard konselor terbuka
- **Langkah Pengujian**: Ubah status satu laporan dari Pending menjadi Investigating
- **Hasil yang Diharapkan**: Kartu ringkasan langsung menyegarkan angka Pending (-1) dan Investigating (+1) sesuai cakupan role
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-11 — Pengurutan prioritas darurat dan banner peringatan laporan Parah > 24 jam
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Positif
- **Prakondisi**: Ada laporan Parah berstatus Pending berusia 26 jam
- **Langkah Pengujian**: Pilih urutan Prioritas Darurat pada dashboard laporan
- **Hasil yang Diharapkan**: Laporan Parah yang belum selesai muncul paling atas dengan penanda visual darurat dan banner peringatan SLA 24 jam
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-12 — CRUD dan penonaktifan lunak (soft deactivate) institusi mitra oleh Super Admin
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Positif & Negatif
- **Prakondisi**: Login sebagai Super Admin (institutions.manage)
- **Langkah Pengujian**: Tambah institusi kode unik, ubah data kontak, lalu nonaktifkan institusi
- **Hasil yang Diharapkan**: Institusi baru muncul di tabel; kode duplikat ditolak 422; setelah dinonaktifkan hilang dari dropdown publik /api/institutions namun histori laporan lama tetap utuh
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-01-13 — Ekspor CSV laporan mengikuti filter aktif dan menyensor kolom internal
- **Modul / Backlog**: PBI-01
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Filter kanal, urgensi, dan rentang tanggal aktif
- **Langkah Pengujian**: Klik tombol Ekspor CSV di dashboard laporan
- **Hasil yang Diharapkan**: Berkas CSV terunduh dengan nama bertanggal, hanya berisi laporan sesuai filter & role, tanpa menyertakan path storage privat maupun memo internal, serta tercatat di audit log
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-02-01 — Unggah lampiran bukti gambar dan PDF hingga 5 MB ke storage privat
- **Modul / Backlog**: PBI-02
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Formulir laporan terbuka
- **Langkah Pengujian**: Seret berkas bukti.pdf (2,4 MB) ke area unggah lalu kirim laporan
- **Hasil yang Diharapkan**: HTTP 201; berkas tersimpan di storage/app/private dan tidak dapat diakses lewat URL statis publik
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-02-02 — Tolak lampiran bukti bertipe tidak didukung atau melebihi 5 MB
- **Modul / Backlog**: PBI-02
- **Jenis Pengujian**: Negatif
- **Prakondisi**: Formulir laporan terbuka
- **Langkah Pengujian**: Pilih berkas script.exe atau video 8 MB pada pemilih lampiran
- **Hasil yang Diharapkan**: Validasi sisi klien langsung menolak berkas sebelum dikirim; sisi server juga menolak dengan HTTP 422
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-02-03 — Penampil bukti aman di modal konselor dengan proteksi lintas institusi
- **Modul / Backlog**: PBI-02
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Laporan memiliki lampiran bukti privat
- **Langkah Pengujian**: Konselor berwenang membuka modal laporan; konselor institusi lain mencoba GET /api/reports/{id}/evidence
- **Hasil yang Diharapkan**: Konselor berwenang melihat pratinjau blob gambar/PDF ber-header no-store; konselor tidak berwenang ditolak HTTP 403
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-03-01 — Kirim tanggapan konselor ke pelapor otomatis memajukan status laporan
- **Modul / Backlog**: PBI-03
- **Jenis Pengujian**: Positif
- **Prakondisi**: Laporan berstatus Pending atau Investigating
- **Langkah Pengujian**: Pilih opsi Tanggapan ke pelapor, isi arahan pendampingan, klik Kirim
- **Hasil yang Diharapkan**: HTTP 201; status laporan menjadi Ditanggapi; pesan tampil pada halaman Lacak Tiket pelapor; aksi tercatat di audit trail tanpa membocorkan isi pesan
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-03-02 — Simpan memo rujukan internal konselor tersembunyi dari pelapor
- **Modul / Backlog**: PBI-03
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Laporan sedang ditangani konselor
- **Langkah Pengujian**: Pilih opsi Memo internal konselor, tulis catatan rujukan psikolog, klik Simpan
- **Hasil yang Diharapkan**: HTTP 201; memo tampil dengan badge khusus di modal konselor, tidak mengubah status ke Ditanggapi, dan sama sekali tidak muncul di /api/reports/track/{code}
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-04-01 — CRUD kategori perundungan dan pembuatan slug unik otomatis
- **Modul / Backlog**: PBI-04
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login sebagai Admin
- **Langkah Pengujian**: Buat kategori baru, perbarui deskripsi, dan toggle status aktif/nonaktif
- **Hasil yang Diharapkan**: Slug terbentuk otomatis tanpa tabrakan; kategori nonaktif disembunyikan dari daftar publik /api/categories
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-05-01 — CRUD tingkat keparahan dan pengurutan ulang level_order
- **Modul / Backlog**: PBI-05
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login sebagai Admin
- **Langkah Pengujian**: Tambah tingkat keparahan baru beserta SLA jam dan jalankan reorder urutan
- **Hasil yang Diharapkan**: Urutan level_order tersimpan konsisten dan tercermin pada endpoint publik /api/severity-levels
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-06-01 — CRUD kontak darurat nasional dan tampilan widget hotline beranda
- **Modul / Backlog**: PBI-06
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login sebagai Admin
- **Langkah Pengujian**: Tambah kontak hotline baru lalu buka beranda publik
- **Hasil yang Diharapkan**: Kontak aktif tampil pada widget hotline tanggap darurat di beranda lengkap dengan jam operasional
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-07-01 — Pembuatan akun konselor publik dan Guru BK sekolah mitra beserta status ketersediaan
- **Modul / Backlog**: PBI-07
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login Super Admin (accounts.manage)
- **Langkah Pengujian**: Buat akun partner_staff untuk sekolah mitra baru dan ubah jadwal ketersediaan
- **Hasil yang Diharapkan**: Akun terbuat dengan pemetaan role school_admin dan institusi terkait secara otomatis
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-08-01 — Pembaruan matriks permission pada role langsung berdampak pada akses API
- **Modul / Backlog**: PBI-08
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Login Super Admin (roles.manage)
- **Langkah Pengujian**: Cabut suatu permission dari role uji lalu akses endpoint terkait dengan akun role tersebut
- **Hasil yang Diharapkan**: Perubahan tersimpan dan akses ke endpoint yang dicabut langsung ditolak HTTP 403
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-09-01 — Pencatatan dan penyaringan riwayat aktivitas (audit trail)
- **Modul / Backlog**: PBI-09
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Beberapa aksi status, memo, institusi, dan ekspor telah dilakukan
- **Langkah Pengujian**: Buka /dashboard/activity-logs dan saring berdasarkan jenis aksi
- **Hasil yang Diharapkan**: Daftar log menampilkan pelaku, waktu, alamat IP, dan label aksi yang ramah baca tanpa memuat isi pesan rahasia
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-10-01 — Publikasi artikel edukasi dan pratinjau ringkasan di beranda & dashboard
- **Modul / Backlog**: PBI-10
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login sebagai Admin
- **Langkah Pengujian**: Tambah artikel edukasi baru lalu periksa beranda dan overview dashboard
- **Hasil yang Diharapkan**: Artikel muncul pada seksi edukasi beranda pengguna serta kartu overview Artikel Edukasi di dashboard
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-11-01 — CRUD tag kategori materi edukasi dan FAQ dengan validasi nama unik
- **Modul / Backlog**: PBI-11
- **Jenis Pengujian**: Positif & Negatif
- **Prakondisi**: Login ke /dashboard/tag-artikel-faq
- **Langkah Pengujian**: Tambah tag baru, ubah nama tag, coba duplikasi nama, lalu hapus tag
- **Hasil yang Diharapkan**: CRUD berjalan lancar; nama duplikat ditolak validasi 422; slug diperbarui mengikuti nama
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-12-01 — Tampilan akordeon FAQ beranda pengguna, overview dashboard, dan CRUD halaman Kelola FAQ
- **Modul / Backlog**: PBI-12
- **Jenis Pengujian**: Positif
- **Prakondisi**: 3 data FaqSeeder terpasang di DB
- **Langkah Pengujian**: Buka seksi FAQ di beranda (klik kartu pertama), cek Overview FAQ di /dashboard, lalu uji tambah/toggle/hapus di /dashboard/faq
- **Hasil yang Diharapkan**: Beranda menampilkan 3 FAQ aktif dengan akordeon responsif; dashboard menampilkan ringkasan total/aktif/nonaktif; halaman Kelola FAQ mendukung pencarian, filter status, dan CRUD penuh
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-13-01 — CRUD soal kuis deteksi dini dan sinkronisasi dengan widget kuis beranda
- **Modul / Backlog**: PBI-13
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login ke /dashboard/soal-kuis
- **Langkah Pengujian**: Tambah/ubah butir soal beserta bobot pilihan A dan B
- **Hasil yang Diharapkan**: Perubahan urutan dan bobot soal langsung digunakan oleh widget refleksi deteksi dini di beranda
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-14-01 — Analitik distribusi hasil kuis per periode dan penghapusan retensi data lama
- **Modul / Backlog**: PBI-14
- **Jenis Pengujian**: Positif
- **Prakondisi**: Terdapat data hasil kuis lintas tanggal
- **Langkah Pengujian**: Buka /dashboard/hasil-kuis, ganti filter periode minggu/bulan/semua, dan jalankan pembersihan data sebelum tanggal batas
- **Hasil yang Diharapkan**: Persentase kategori terhitung akurat dan data lama sebelum tanggal batas terhapus sesuai kebijakan retensi
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-15-01 — CRUD pesan rekomendasi hasil kuis dan validasi pencegahan hapus pesan aktif
- **Modul / Backlog**: PBI-15
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login ke /dashboard/rekomendasi-kuis
- **Langkah Pengujian**: Perbarui teks rekomendasi & tombol CTA, lalu selesaikan kuis di beranda
- **Hasil yang Diharapkan**: Hasil akhir kuis menampilkan pesan rekomendasi serta tombol arahkan ke /report sesuai konfigurasi terbaru
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-16-01 — Pencatatan mood siswa anonim dan filter rentang tanggal grafik emosi dashboard
- **Modul / Backlog**: PBI-16
- **Jenis Pengujian**: Positif
- **Prakondisi**: Opsi mood aktif tersedia
- **Langkah Pengujian**: Klik salah satu ekspresi mood di beranda, lalu periksa grafik statistik mood di /dashboard dengan rentang kustom
- **Hasil yang Diharapkan**: Klik tercatat anonim; grafik distribusi dan tren harian di dashboard memperbarui total serta memvalidasi tanggal akhir >= tanggal mulai
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-17-01 — Pembuatan rekam hasil konseling rahasia dan penambahan addendum append-only
- **Modul / Backlog**: PBI-17
- **Jenis Pengujian**: Keamanan
- **Prakondisi**: Login konselor ke /dashboard/catatan-konseling
- **Langkah Pengujian**: Simpan catatan sesi baru, lalu tambahkan addendum perkembangan sesi berikutnya
- **Hasil yang Diharapkan**: Kode rekam unik terbentuk; catatan awal bersifat tetap (tidak bisa diubah/dihapus) dan addendum tercatat kronologis beserta nama penambah
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-19-01 — CRUD pengumuman publik & mitra beserta penyaringan masa tayang aktif
- **Modul / Backlog**: PBI-19
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login Admin di tab Pengumuman & Mitra
- **Langkah Pengujian**: Buat pengumuman aktif dan pengumuman kadaluarsa/draft, lalu buka beranda
- **Hasil yang Diharapkan**: Hanya pengumuman aktif yang berada dalam rentang start_date..end_date yang tampil pada banner atas beranda
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-20-01 — CRUD cerita pemulihan penyintas, penjadwalan tayang masa depan, dan pemulihan arsip (soft delete)
- **Modul / Backlog**: PBI-20
- **Jenis Pengujian**: Positif
- **Prakondisi**: Login staf di tab Cerita Pemulihan
- **Langkah Pengujian**: Buat testimoni terjadwal besok dan satu testimoni terbit hari ini; uji hapus ke tempat sampah lalu pulihkan
- **Hasil yang Diharapkan**: Testimoni masa depan belum tampil di beranda publik hingga waktunya tiba; item di tempat sampah dapat dipulihkan utuh
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

### TC-22-01 — Pendaftaran publik Duta Peer Supporter dan alur verifikasi oleh Admin
- **Modul / Backlog**: PBI-22
- **Jenis Pengujian**: Positif
- **Prakondisi**: Formulir pendaftaran duta tersedia
- **Langkah Pengujian**: Kirim pendaftaran calon duta baru (status awal pending), lalu verifikasi melalui akun berizin accounts.manage
- **Hasil yang Diharapkan**: Pendaftaran tersimpan dengan status pending dan berhasil diperbarui menjadi verified serta aktif setelah ditinjau admin
- **Kriteria Lulus**: Respons HTTP, perubahan state basis data, entri audit (bila relevan), dan umpan balik antarmuka sesuai spesifikasi tanpa kebocoran data sensitif.

