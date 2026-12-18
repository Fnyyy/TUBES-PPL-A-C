<?php

namespace Database\Seeders;

use App\Models\StaticPage;
use Illuminate\Database\Seeder;

class StaticPageSeeder extends Seeder
{
    public function run(): void
    {
        $pages = [
            [
                'slug'         => 'tentang-kami',
                'title'        => 'Tentang Kami',
                'is_mandatory' => true,
                'content'      => "YouthHeal adalah platform pelaporan perundungan (bullying) dan pendampingan kesehatan mental yang dirancang aman, empatik, dan 100% anonim bagi siswa, remaja, serta komunitas pendidikan.\n\nMelalui kolaborasi bersama konselor profesional dan Guru BK di sekolah mitra, YouthHeal membantu korban dan saksi melaporkan insiden secara rahasia, memantau tindak lanjut melalui kode tiket unik, serta mengakses edukasi pencegahan perundungan dan layanan dukungan krisis.",
            ],
            [
                'slug'         => 'kebijakan-privasi',
                'title'        => 'Kebijakan Privasi',
                'is_mandatory' => true,
                'content'      => "YouthHeal berkomitmen penuh menjaga kerahasiaan dan keselamatan setiap pelapor.\n\n1. Pelaporan Tanpa Identitas Pribadi\nPelapor tidak diminta memasukkan nama lengkap, NISN, alamat email, maupun akun pribadi saat mengirim laporan atau menggunakan fitur pelacakan tiket.\n\n2. Penyimpanan Bukti Privat\nLampiran bukti kejadian disimpan di ruang penyimpanan terisolasi dan hanya dapat dibuka oleh konselor atau Guru BK berwenang yang menangani laporan terkait.\n\n3. Isolasi Akses Penanganan\nLaporan yang ditujukan kepada sekolah mitra hanya dapat diakses oleh tim BK sekolah tersebut, sementara memo internal konselor tidak pernah ditampilkan pada halaman pelacakan publik.",
            ],
            [
                'slug'         => 'panduan',
                'title'        => 'Panduan Pengguna',
                'is_mandatory' => true,
                'content'      => "Berikut langkah-langkah menggunakan layanan YouthHeal dengan aman:\n\n1. Mengirim Laporan Anonim\nBuka halaman Buat Laporan, pilih kategori perundungan, tingkat keparahan, serta kronologi kejadian minimal 30 karakter. Kamu juga dapat melampirkan bukti gambar atau PDF maksimal 5 MB.\n\n2. Menyimpan Kode Tiket\nSetelah laporan terkirim, simpan kode tiket unik 6 karakter yang muncul di layar. Gunakan kode tersebut di halaman Lacak Status untuk memantau perkembangan dan membaca tanggapan resmi konselor.\n\n3. Keluar Cepat Darurat (Quick Exit)\nJika kamu berada di situasi tidak aman saat membuka situs, tekan tombol Keluar Cepat atau tekan tombol ESC sebanyak 3 kali berturut-turut untuk langsung dialihkan ke halaman aman.",
            ],
        ];

        foreach ($pages as $page) {
            StaticPage::firstOrCreate(
                ['slug' => $page['slug']],
                $page
            );
        }
    }
}
