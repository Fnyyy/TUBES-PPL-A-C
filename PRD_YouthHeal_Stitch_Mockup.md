# PRODUCT REQUIREMENT DOCUMENT (PRD) & PROMPT MOCKUP STITCH
## Project: YouthHeal (Platform Anti-Bullying & Konseling Remaja/Umum Berbasis Kemitraan)

---

## 1. Executive Summary & Design System

### 1.1 Visi Produk
**YouthHeal** adalah platform pelaporan perundungan (*bullying*) dan pendampingan kesehatan mental 100% anonim yang dirancang **terbuka untuk masyarakat umum (khususnya remaja dan pemuda)**, serta **dapat diintegrasikan atau bekerja sama dengan sekolah, kampus, maupun institusi komunitas**.

Platform ini menggabungkan dua model jangkauan:
1. **Akses Publik Independen (B2C / Public Open Access)**: Siapapun (korban atau saksi perundungan siber, sosial, atau verbal) dapat mengakses screener emosional, edukasi, kuis, dan membuat laporan anonim yang ditangani langsung oleh jaringan konselor/mitra psikolog YouthHeal.
2. **Integrasi Institusi & Sekolah Mitra (B2B / School Integration)**: Sekolah atau institusi pendidikan dapat bermitra dengan YouthHeal untuk menyediakan ruang aman bagi para siswanya. Pelapor dapat memilih apakah insiden terafiliasi dengan sekolah mitra (sehingga Guru BK sekolah terkait dapat langsung menindaklanjuti) atau dilaporkan secara independen ke tim konselor nasional.

### 1.2 Design System Guidelines untuk Stitch
Agar seluruh mockup di **Stitch** memiliki konsistensi visual:
- **Warna Utama**: Deep Navy (`#0b1120`, `#1e3a8a`), Electric Blue (`#2563eb`), Cyan Accent (`#38bdf8`), Soft Background (`#f8fafc`).
- **Gaya Visual**: Modern, empathetic SaaS, clean borders (`rgba(226, 232, 240, 0.8)`), floating pill buttons, spotlight rounded cards, glassmorphism accents.
- **Tipografi**: Plus Jakarta Sans (Utama) & JetBrains Mono (Kode tiket & badge sistem).
- **Iconography**: Clean monochrome vector outline (Lucide/Heroicons style).

---

## 2. Struktur Modul & Pemetaan Target User (7 Anggota Tim)

Target user kini mencakup **Publik / Remaja / Pemuda**, **Konselor & Mitra Psikolog**, serta **Sekolah / Institusi Mitra**:

| No | Anggota Tim | No PBI | Modul / PBI | Target User |
|:---:|:---|:---:|:---|:---|
| 1 | **Funny Adi Setiawan** | 1, 2, 3 | Core Incident Reporting & Case Response | Publik / Korban / Saksi & Konselor Mitra |
| 2 | **Elvira Citra Pardeny** | 4, 5, 6 | Taxonomy, Severity Scales & National SOS | Konselor, Sekolah Mitra & Publik |
| 3 | **Erdwina Nabila Putri** | 7, 8, 9 | Access Control, Counselor Profiles & Audit Trail | Super Admin, Konselor Umum & Staf BK Sekolah |
| 4 | **Dinar Fadlilatunnisa** | 10, 11, 12 | Psychoeducational Hub, Tags & FAQ Knowledge Base | Publik, Remaja, Komunitas & Konselor |
| 5 | **Muhammad Raditya Alvisya Syarif** | 13, 14, 15 | Bullying Detection Screener & Smart Recommendation | Publik (Remaja/Pemuda) & Konselor |
| 6 | **Mochammad Ariq Wicaksono** | 16, 17, 18 | Daily Emotional Check-in & Counseling Booking | Pengguna Umum & Jaringan Konselor/BK |
| 7 | **Irgy Vahlepi Ramadhana** | 19, 20, 21 | Broadcast Notification, Success Stories & Legal Pages | Publik, Sekolah Mitra & Admin |

---

## 3. Spesifikasi PRD per Anggota Tim

---

### MODUL 1: Core Incident Reporting & Case Response
**Penanggung Jawab**: Funny Adi Setiawan (PBI 1, 2, 3)

#### A. Deskripsi & Tujuan
Mengelola alur pelaporan insiden perundungan anonim dari masyarakat umum (remaja/pemuda/saksi), dengan fleksibilitas memilih apakah laporan bersifat publik umum atau diarahkan ke sekolah/institusi mitra tertentu.

#### B. Spesifikasi Fungsional:
1. **PBI 1 (CRUD Data Laporan Perundungan)**:
   - Formulir pelaporan anonim:
     - Tipe Pelaporan: *Independen / Publik* ATAU *Terafiliasi Sekolah/Institusi Mitra* (dropdown pilihan sekolah/kampus).
     - Kategori, tingkat keparahan, perkiraan tanggal kejadian, lokasi kejadian (offline/online media sosial), nama pelaku (opsional), deskripsi kronologi (min. 30 karakter).
   - Generate otomatis **Kode Tiket 6-Digit Alfanumerik Unik** (misal: `YH-9021`).
   - Pelacak status: Pengguna memasukkan kode tiket untuk memantau respon konselor secara rahasia.
   - Dashboard Konselor/BK: Tabel filter status, kanal pelaporan (Publik vs Sekolah Mitra), dan urgensi.
2. **PBI 2 (CRUD Bukti/Lampiran Laporan)**:
   - Upload file (JPG, PNG, PDF, WebP maks. 5MB) untuk tangkapan layar perundungan siber (chat, media sosial) atau bukti fisik.
   - Preview aman dengan proteksi privasi file.
3. **PBI 3 (CRUD Tindak Lanjut & Tanggapan Laporan)**:
   - Penanganan oleh konselor terakreditasi atau Guru BK sekolah mitra: Update status (*Pending*, *Investigating*, *Ditanggapi*), pembuatan memo rujukan penanganan, dan tanggapan solutif untuk pelapor.

---

### MODUL 2: Taxonomy, Severity Scales & National SOS
**Penanggung Jawab**: Elvira Citra Pardeny (PBI 4, 5, 6)

#### A. Deskripsi & Tujuan
Menstandarisasi klasifikasi perundungan lintas platform (lingkungan pendidikan, tempat kerja muda, maupun siber/media sosial), skala penanganan darurat, dan kanal rujukan krisis nasional.

#### B. Spesifikasi Fungsional:
1. **PBI 4 (CRUD Kategori Perundungan)**:
   - Klasifikasi luas: Cyberbullying (Doxxing, Pelecehan Online, Ujaran Kebencian), Perundungan Verbal, Fisik, Relasional/Sosial, Pelecehan Seksual, dan Perundungan Komunitas.
2. **PBI 5 (CRUD Tingkat Keparahan / Skala Prioritas)**:
   - Level urgensi: *Ringan* (Ejekan sporadis), *Sedang* (Intimidasi berkala, pengucilan kelompok), *Kritis/Darurat* (Ancaman fisik, kekerasan seksual, depresi berat).
   - Pengaturan SLA penanganan cepat bagi insiden kritis.
3. **PBI 6 (CRUD Kontak Darurat Nasional)**:
   - Hotline tanggap krisis nasional: KPAI, SAPA 129, SEJIWA Kemenkes, Yayasan Pulih, dan kontak darurat kepolisian. Fitur *one-click call* 24/7.

---

### MODUL 3: Access Control, Counselor Profiles & Audit Trail
**Penanggung Jawab**: Erdwina Nabila Putri (PBI 7, 8, 9)

#### A. Deskripsi & Tujuan
Mengelola ekosistem multi-peran (Super Admin, Konselor Independen YouthHeal, dan Konselor/Guru BK Perwakilan Sekolah Mitra) serta pencatatan audit trail keamanan data tingkat tinggi.

#### B. Spesifikasi Fungsional:
1. **PBI 7 (CRUD Akun Konselor & Staf Mitra)**:
   - Profil konselor: Nama, nomor lisensi/sertifikasi psikologi atau NIP sekolah, institusi asal (Yayasan/Sekolah Mitra/Independen), email, dan ketersediaan sesi.
2. **PBI 8 (CRUD Role & Hak Akses Multi-Tenant)**:
   - Hak akses berjenjang:
     - *Super Admin*: Pengelola platform global.
     - *Konselor Publik YouthHeal*: Menangani laporan umum tanpa afiliasi sekolah.
     - *Admin / Guru BK Sekolah Mitra*: Hanya memiliki akses melihat dan menindaklanjuti laporan dari siswa di sekolahnya masing-masing.
3. **PBI 9 (CRUD Log Aktivitas Admin / Audit Trail)**:
   - Perekaman riwayat akses laporan untuk mencegah kebocoran informasi pelapor: Waktu akses, ID kasus, jenis tindakan, dan status keamanan sesi.

---

### MODUL 4: Psychoeducational Hub, Tags & FAQ Knowledge Base
**Penanggung Jawab**: Dinar Fadlilatunnisa (PBI 10, 11, 12)

#### A. Deskripsi & Tujuan
Pusat wawasan edukatif terbuka bagi publik, remaja, mahasiswa, orang tua, dan tenaga pendidik tentang literasi digital, pencegahan perundungan, dan pertolongan pertama kesehatan mental.

#### B. Spesifikasi Fungsional:
1. **PBI 10 (CRUD Materi Edukasi / Artikel)**:
   - Artikel panduan interaktif: Tips menghadapi haters online, cara mendokumentasikan bukti digital, panduan bagi saksi (*bystander intervention*), dan kiat kesehatan mental.
2. **PBI 11 (CRUD Kategori / Tag Materi Edukasi)**:
   - Tagar klasifikasi (misal: `#InternetSehat`, `#StopCyberbullying`, `#DukunganTemanSebaya`, `#KemitraanSekolah`).
3. **PBI 12 (CRUD FAQ - Frequently Asked Questions)**:
   - Jawaban komprehensif: Bagaimana jaminan kerahasiaan identitas bekerja, bagaimana jika sekolah belum bermitra dengan YouthHeal, dan apa langkah yang diambil konselor setelah laporan masuk.

---

### MODUL 5: Bullying Detection Screener & Smart Recommendation
**Penanggung Jawab**: Muhammad Raditya Alvisya Syarif (PBI 13, 14, 15)

#### A. Deskripsi & Tujuan
Instrumen skrining mandiri interaktif (*self-assessment screener*) yang dapat diakses oleh siapa saja secara bebas untuk mendeteksi tingkat keparahan perundungan yang dialami dan memberikan arahan rekomendasi penanganan yang presisi.

#### B. Spesifikasi Fungsional:
1. **PBI 13 (CRUD Soal Kuis Deteksi Bullying)**:
   - Pertanyaan evaluatif ramah remaja dengan bobot penilaian terstandarisasi psikologis.
   - Pilihan ganda bertahap (multi-step progress) mengukur frekuensi, dampak emosional, dan ketimpangan relasi.
2. **PBI 14 (CRUD Riwayat / Hasil Kuis)**:
   - Dashboard analitik agregat data tren perundungan (tanpa mengidentifikasi profil individu) yang dapat diakses oleh institusi mitra untuk melihat tingkat kesehatan lingkungan mereka.
3. **PBI 15 (CRUD Pesan Rekomendasi Hasil Kuis)**:
   - Rekomendasi kontekstual: Tindakan mandiri (*coping strategies*), rujukan ke artikel edukasi terkait, saran booking konseling, atau tombol pemicu langsung untuk melapor secara anonim.

---

### MODUL 6: Daily Emotional Check-in & Counseling Booking
**Penanggung Jawab**: Mochammad Ariq Wicaksono (PBI 16, 17, 18)

#### A. Deskripsi & Tujuan
Ruang refleksi emosional harian untuk pengguna umum serta sistem reservasi konseling privat baik dengan konselor independen YouthHeal maupun Guru BK sekolah mitra.

#### B. Spesifikasi Fungsional:
1. **PBI 16 (CRUD Opsi Cek Kondisi Emosional)**:
   - Pemilihan emosi harian (Tenang, Bersemangat, Cemas, Tertekan, Lelah, Marah) disertai pesan afirmasi positif yang disesuaikan secara instan.
2. **PBI 17 (CRUD Log Riwayat Mood Check-in Siswa & Umum)**:
   - Grafik tren emosi personal anonim (untuk pengguna) dan peta sentimen agregat (untuk bahan evaluasi konselor/institusi mitra).
3. **PBI 18 (CRUD Jadwal Konseling / Booking Sesi)**:
   - Pemilihan jenis sesi: *Konseling Daring Anonim (Chat/Audio Call)* atau *Konseling Tatap Muka (khusus sekolah mitra)*.
   - Kalender waktu fleksibel dan opsi memilih preferensi konselor.

---

### MODUL 7: Broadcast Notification, Success Stories & Institutional Portal
**Penanggung Jawab**: Irgy Vahlepi Ramadhana (PBI 19, 20, 21)

#### A. Deskripsi & Tujuan
Mengelola publikasi kampanye anti-perundungan, kisah nyata pemulihan korban yang menginspirasi, serta portal informasi kemitraan sekolah/institusi bersama YouthHeal.

#### B. Spesifikasi Fungsional:
1. **PBI 19 (CRUD Notifikasi / Pengumuman Publik & Mitra)**:
   - Banner siaran publik (misal: *"Webinar Nasional Kesehatan Mental Remaja"*) dan banner khusus komunitas/sekolah mitra.
2. **PBI 20 (CRUD Testimoni / Cerita Keberhasilan Pemulihan)**:
   - Kisah nyata tersamarkan dari penyintas perundungan yang berhasil bangkit dan mendapatkan keadilan melalui pendampingan YouthHeal.
3. **PBI 21 (CRUD Konten Statis & Halaman Kemitraan Sekolah)**:
   - Halaman edukasi publik: Visi Misi, Standar Privasi & Enkripsi Data, serta **Halaman Kemitraan Sekolah / Institusi ("Bawa YouthHeal ke Sekolah/Kampusmu")**.

---

## 4. Master Base Prompts Siap Pakai untuk Google Stitch

Setiap prompt telah disesuaikan agar merefleksikan platform publik modern yang terintegrasi dengan jaringan sekolah/institusi mitra.

### 4.1 Master Design System Prompt (Sertakan di Stitch):
```text
Design System & Style Guidelines:
- Project: YouthHeal (Public Youth & School Anti-Bullying Platform)
- Style: Modern, clean tech, empathetic and accessible SaaS. Minimalist, high contrast, no tacky emojis.
- Color Palette: Deep Navy (#0b1120), Royal Navy (#1e3a8a), Electric Blue (#2563eb), Soft Cyan Accent (#38bdf8), Crisp White (#ffffff), and Neutral Slate Background (#f8fafc).
- Typography: Plus Jakarta Sans for titles/body, JetBrains Mono for codes/badges.
- Components: Floating pill navigation, rounded cards (border-radius: 20px), subtle 1px border (#e2e8f0), frosted glassmorphism accents, clean SVG outline icons.
```

---

### 4.2 Base Prompts Spesifik per Anggota Tim

#### 1. Funny Adi Setiawan (PBI 1, 2, 3)
```text
Create a modern, clean web UI for YouthHeal's Incident Management Module (Public & Partner Schools):
1. Anonymous Incident Report Form:
   - Affiliation toggle: 'Lapor sebagai Umum/Independen' or 'Afiliasi Sekolah/Kampus Mitra' (with searchable partner school dropdown).
   - Category selector pills (Cyberbullying, Verbal, Physical, Relational, Sexual Harassment).
   - Severity level radio cards (Ringan, Sedang, Kritis/Darurat).
   - Date picker, location input (offline place or social media URL/app name), optional perpetrator name.
   - Textarea with character counter (min 30 chars).
   - Drag-and-drop evidence file upload area for screenshots/photos with progress bar and thumbnail chip list.
   - High-contrast blue submit button generating a secret 6-digit tracking code card (#YH-9214) with copy button.
2. Counselor Incident Review & Response Modal:
   - Chronology details view with evidence viewer.
   - Case routing tag (Public Youth vs Partner School BK).
   - Status dropdown (Pending -> Investigating -> Resolved).
   - Counselor response composer with action advice sent directly to the anonymous reporter.
Design System: Deep navy (#0b1120) and royal blue (#2563eb), pill buttons, soft shadows, clean typography.
```

#### 2. Elvira Citra Pardeny (PBI 4, 5, 6)
```text
Create a clean modern admin dashboard UI for YouthHeal's Taxonomy & Emergency SOS Module:
1. Bullying Categories & Priority Severity Table:
   - Table listing categories across digital & real-world spaces (Cyberbullying, Verbal, Physical, Social Exclusion) with badge colors, SLA resolution time tags (e.g., 24h, 48h), and active switch toggles.
   - Action buttons: Add New Category, Edit SLA Weight, Delete.
2. National Crisis Emergency Directory (National SOS):
   - Grid cards for emergency hotlines: KPAI, SAPA 129, and SEJIWA (Kemenkes).
   - Each card displays official logo badge, department description, 24/7 availability pill, and high-contrast 'Click to Call' emergency button.
   - Admin CRUD drawer to add new regional hotline contacts.
Design System: Navy and cyan accents, card spotlight hover effect, crisp outline badges, clean professional layout.
```

#### 3. Erdwina Nabila Putri (PBI 7, 8, 9)
```text
Create an enterprise-grade multi-tenant counselor UI for YouthHeal's Staff & Security Module:
1. Counselor & Partner Staff Account Management:
   - Data table of Counselors with columns: Staff Name, License/NIP, Affiliation Badge (YouthHeal Independent Psychologist vs Partner School BK), Role Badge (Super Admin, Lead Counselor, School BK Staff), Status toggle.
   - 'Add New Counselor / Invite Partner School' modal with role assignment checklist.
2. Audit Trail & Activity Log:
   - Security audit timeline displaying timestamp, Counselor name, affiliation, action performed (e.g., 'Viewed Case #YH-9021', 'Updated Status to Investigating'), masked IP address, and security badge.
   - Search bar and date-range filter for privacy compliance.
Design System: High-trust deep blue headers, subtle gray table dividers, monochrome security icons, clean rounded cards.
```

#### 4. Dinar Fadlilatunnisa (PBI 10, 11, 12)
```text
Create a modern psychoeducation and FAQ portal for youth, parents, and educators on YouthHeal:
1. Article & Educational Knowledge Hub:
   - Top search bar with horizontal tag filter pills (#CyberSafety, #MentalHealth, #BystanderEffect, #PartnerSchools, #SelfCare).
   - 3-column card grid of educational articles with clean vector illustration thumbnails, 3-min read tags, article title, and 'Read Guide' pill button.
2. Interactive FAQ Accordion:
   - Searchable frequently asked questions covering public anonymity, zero IP logging, and how schools can collaborate with YouthHeal.
   - Expandable smooth accordion items with clear typography.
3. Admin Content Management:
   - Simple modal/drawer with title input, tag selector, rich-text markdown editor, and publish switch.
Design System: Friendly soft white/slate background, subtle blue shadows, calm and supportive atmosphere.
```

#### 5. Muhammad Raditya Alvisya Syarif (PBI 13, 14, 15)
```text
Create an engaging, modern interactive Bullying Screener & Smart Recommendation UI for YouthHeal:
1. Multi-Step Quiz Card (Open to General Youth & Students):
   - Progress bar at the top (Step 2 of 4) with smooth cyan gradient glow.
   - Card question: "Seberapa sering tindakan intimidasi, hinaan online, atau pengucilan ini kamu alami dalam sebulan terakhir?"
   - 4 sleek selectable choice cards with radio circles and subtle hover borders (Jarang, 1-2 kali seminggu, Setiap hari, Terus-menerus).
2. Screener Result & Smart Recommendation Screen:
   - Circular score indicator with vulnerability badge (e.g., 'Tingkat Kerentanan: Moderat').
   - Tailored action cards: 'Langkah Perlindungan Digital', 'Simpan Bukti Screenshot', and a prominent direct CTA button: 'Lapor Anonim ke Tim Konselor Sekarang'.
3. Admin Screener Management:
   - Table to edit quiz questions, scoring weights, and recommendation text templates.
Design System: Plus Jakarta Sans, dark-to-light card gradients, glowing status badges, high visual contrast.
```

#### 6. Mochammad Ariq Wicaksono (PBI 16, 17, 18)
```text
Create a clean and empathetic Daily Mood Check-In & Counseling Booking UI for YouthHeal:
1. Mood Check-In Widget:
   - Header: 'Bagaimana perasaanmu hari ini?'
   - 5 soft minimalist emotion cards with clean outline icons and labels: Tenang, Bersemangat, Cemas, Tertekan, Sedih.
   - Instant uplifting affirmation quote popup that animates upon clicking an emotion.
2. Counseling Session Booking System:
   - Interactive calendar date picker and time slot selector pills (e.g., 10:00 WIB, 14:00 WIB, 19:30 WIB).
   - Consultation mode selection: 'Sesi Chat Anonim Online (Umum)' or 'Tatap Muka di Ruang BK (Khusus Sekolah Mitra)'.
   - Counselor preference dropdown and confirmation button.
Design System: Calming palette, soft slate borders, rounded pill selectors, empathetic and welcoming design.
```

#### 7. Irgy Vahlepi Ramadhana (PBI 19, 20, 21)
```text
Create a polished community & institutional collaboration portal for YouthHeal:
1. Public & School Announcement Banner:
   - Sleek top alert bar with cyan pulse indicator for campaigns (e.g., 'Bulan Sadar Anti-Perundungan Siber Nasional').
2. Youth Success Stories (Testimonials):
   - Carousel or 3-column masonry grid of resolved cases testimonials with masked identity tags (e.g., 'Pemuda 17 Tahun - Terlindungi', 'Alumni Sekolah Mitra').
   - Quotes highlighting how the YouthHeal counselors helped resolve their bullying cases safely.
3. Institutional Content & School Partnership Page:
   - Dedicated section: 'Bermitra dengan YouthHeal untuk Sekolah & Kampus Anda' with partnership benefit cards and integration request form.
   - Legal tabs for 'Kebijakan Privasi & Enkripsi' and 'SOP Penanganan Kasus'.
Design System: Premium institutional feel, deep navy footer, crisp vector badges, clean grid layout.
```
