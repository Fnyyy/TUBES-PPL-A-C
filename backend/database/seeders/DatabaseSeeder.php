<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\Category;
use App\Models\HasilKuis;
use App\Models\RekomendasiKuis;
use App\Models\SoalKuis;
use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Default staff users
        $admin = User::firstOrCreate(
            ['email' => 'bk@sekolah.ac.id'],
            [
                'name'     => 'Guru BK',
                'password' => Hash::make('password'),
                'role'     => 'admin',
            ]
        );

        User::firstOrCreate(
            ['email' => 'bk@sekolah.sch.id'],
            [
                'name'     => 'Guru BK',
                'password' => Hash::make('password'),
                'role'     => 'admin',
            ]
        );

        User::firstOrCreate(
            ['email' => 'staff@sekolah.ac.id'],
            [
                'name'     => 'Staf Konseling',
                'password' => Hash::make('password'),
                'role'     => 'staff',
            ]
        );

        // Bullying categories
        $categories = [
            'Perundungan Fisik',
            'Perundungan Verbal',
            'Perundungan Siber (Cyberbullying)',
            'Perundungan Relasional/Sosial',
            'Pelecehan Seksual',
            'Lainnya',
        ];

        foreach ($categories as $name) {
            Category::firstOrCreate(['name' => $name]);
        }

        // Default active public & partner announcement
        if (Announcement::count() === 0) {
            Announcement::create([
                'user_id'      => $admin->id,
                'title'        => 'Kampanye Pekan Sekolah Aman & Bebas Perundungan',
                'content'      => 'Bersama Tim BK dan mitra konseling remaja, layanan pendampingan tatap muka dan pelaporan anonim dibuka penuh sepanjang pekan ini.',
                'category'     => 'kampanye',
                'partner_name' => 'Tim BK & Mitra Perlindungan Anak',
                'start_date'   => now()->subDay()->toDateString(),
                'end_date'     => now()->addDays(14)->toDateString(),
                'is_active'    => true,
            ]);
        }

        // Default published survivor testimonials (PBI 20)
        if (Testimonial::count() === 0) {
            $testimonials = [
                [
                    'user_id'      => $admin->id,
                    'author_alias' => 'Siswa Anonim · Kelas XI',
                    'content'      => 'Awalnya saya takut melapor karena pelaku berasal dari kelompok populer di sekolah. Melalui YouthHeal, laporan saya ditangani dengan sangat rahasia hingga saya bisa kembali belajar dengan tenang.',
                    'published_at' => now()->subDays(10)->toDateString(),
                ],
                [
                    'user_id'      => $admin->id,
                    'author_alias' => 'Siswa SMP · Terlindungi',
                    'content'      => 'Pendampingan konselor membuat saya sadar bahwa perundungan siber bukan kesalahan saya. Kode tiket rahasia sangat membantu memantau tindak lanjut tanpa identitas saya terbongkar.',
                    'published_at' => now()->subDays(5)->toDateString(),
                ],
                [
                    'user_id'      => $admin->id,
                    'author_alias' => 'Alumni Sekolah Mitra',
                    'content'      => 'Terima kasih kepada tim konseling yang mendengarkan dengan empati dan memediasi pihak sekolah secara adil. Sekarang saya lebih percaya diri untuk bersuara dan mendukung teman sebaya.',
                    'published_at' => now()->subDays(2)->toDateString(),
                ],
            ];

            foreach ($testimonials as $item) {
                Testimonial::create($item);
            }
        }

        // Soal kuis deteksi dini (PBI 13)
        $soalKuis = [
            [
                'pertanyaan' => 'Apakah perlakuan buruk atau ejekan tersebut terjadi secara berulang dan disengaja?',
                'pilihan_a'  => 'Ya, Berulang',
                'pilihan_b'  => 'Hanya Sekali / Tidak',
                'bobot_a'    => 1,
                'bobot_b'    => 0,
                'urutan'     => 1,
            ],
            [
                'pertanyaan' => 'Ketika kamu meminta berhenti, apakah mereka justru melanjutkan atau menertawakanmu?',
                'pilihan_a'  => 'Ya, Tetap Melanjutkan',
                'pilihan_b'  => 'Tidak, Mereka Berhenti',
                'bobot_a'    => 1,
                'bobot_b'    => 0,
                'urutan'     => 2,
            ],
            [
                'pertanyaan' => 'Apakah ada ketimpangan relasi atau kekuatan (senioritas, jumlah, atau dominasi)?',
                'pilihan_a'  => 'Ya, Ada Ketimpangan',
                'pilihan_b'  => 'Tidak, Hubungan Setara',
                'bobot_a'    => 1,
                'bobot_b'    => 0,
                'urutan'     => 3,
            ],
            [
                'pertanyaan' => 'Apakah kamu merasa takut atau cemas untuk pergi ke sekolah karena perlakuan ini?',
                'pilihan_a'  => 'Ya, Sangat Mengganggu',
                'pilihan_b'  => 'Tidak, Biasa Saja',
                'bobot_a'    => 1,
                'bobot_b'    => 0,
                'urutan'     => 4,
            ],
            [
                'pertanyaan' => 'Apakah perlakuan tersebut membuatmu kehilangan teman atau dijauhi lingkungan?',
                'pilihan_a'  => 'Ya, Saya Dijauhi',
                'pilihan_b'  => 'Tidak, Saya Tetap Punya Teman',
                'bobot_a'    => 1,
                'bobot_b'    => 0,
                'urutan'     => 5,
            ],
        ];

        foreach ($soalKuis as $soal) {
            SoalKuis::updateOrCreate(
                ['pertanyaan' => $soal['pertanyaan']],
                $soal + ['status' => 'aktif']
            );
        }

        // Pesan rekomendasi hasil kuis default (PBI 15)
        $rekomendasiList = [
            [
                'hasil'     => HasilKuis::KATEGORI_INDIKASI,
                'judul'     => '⚠ Indikasi Kuat Perundungan',
                'pesan'     => 'Pola kejadian menunjukkan tanda perundungan terstruktur. Kamu berhak merasa aman di lingkungan sekolah.',
                'cta_label' => 'Buat Laporan Sekarang',
                'cta_url'   => '/report',
                'status'    => 'aktif',
            ],
            [
                'hasil'     => HasilKuis::KATEGORI_KONFLIK,
                'judul'     => '✓ Kemungkinan Konflik Interpersonal',
                'pesan'     => 'Situasi ini kemungkinan adalah kesalahpahaman biasa. Jika kamu tetap merasa terganggu, konsultasikan ke guru BK.',
                'cta_label' => null,
                'cta_url'   => null,
                'status'    => 'aktif',
            ],
        ];

        foreach ($rekomendasiList as $rek) {
            RekomendasiKuis::firstOrCreate(
                ['hasil' => $rek['hasil']],
                $rek
            );
        }

        // Default FAQ & Knowledge Base (PBI 12)
        $this->call(FaqSeeder::class);

        // Default Mandatory Static Pages (PBI 21)
        $this->call(StaticPageSeeder::class);
        // [PBI-16, 17, 18] Seed opsi mood default & data demo konseling
        $this->call(MoodOptionSeeder::class);
        $this->call(CounselingSeeder::class);
    }
}
