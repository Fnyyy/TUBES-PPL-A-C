<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\Category;
use App\Models\HasilKuis;
use App\Models\RekomendasiKuis;
use App\Models\SoalKuis;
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
    }
}
