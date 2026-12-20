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
        $admin = $this->seedStaffUsers();

        $this->seedCategories();
        $this->seedAnnouncement($admin);
        $this->seedTestimonials($admin);
        $this->seedSoalKuis();
        $this->seedRekomendasiKuis();

        // Institusi Mitra, RBAC Role/Permission, & Master Data (PBI 01, 04..09)
        $this->call(InstitutionSeeder::class);
        $this->call(AccessControlSeeder::class);
        $this->call(CategorySeeder::class);
        $this->call(SeverityLevelSeeder::class);
        $this->call(EmergencyContactSeeder::class);

        // Default FAQ & Knowledge Base (PBI 12)
        $this->call(FaqSeeder::class);

        // Default Mandatory Static Pages (PBI 21)
        $this->call(StaticPageSeeder::class);

        // [PBI-16, 17, 18] Seed opsi mood default & data demo konseling
        $this->call(MoodOptionSeeder::class);
        $this->call(CounselingSeeder::class);
    }

    /** Default staff users; mengembalikan akun admin utama. */
    private function seedStaffUsers(): User
    {
        $staffUsers = [
            ['email' => 'bk@sekolah.ac.id', 'name' => 'Guru BK', 'role' => 'admin'],
            ['email' => 'bk@sekolah.sch.id', 'name' => 'Guru BK', 'role' => 'admin'],
            ['email' => 'staff@sekolah.ac.id', 'name' => 'Staf Konseling', 'role' => 'staff'],
        ];

        $created = [];

        foreach ($staffUsers as $user) {
            $created[] = User::firstOrCreate(
                ['email' => $user['email']],
                [
                    'name'     => $user['name'],
                    'password' => Hash::make('password'),
                    'role'     => $user['role'],
                ]
            );
        }

        return $created[0];
    }

    /** Kategori perundungan. */
    private function seedCategories(): void
    {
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
    }

    /** Default active public & partner announcement. */
    private function seedAnnouncement(User $admin): void
    {
        if (Announcement::count() > 0) {
            return;
        }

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

    /** Default published survivor testimonials (PBI 20). */
    private function seedTestimonials(User $admin): void
    {
        if (Testimonial::count() > 0) {
            return;
        }

        $testimonials = [
            [
                'author_alias' => 'Siswa Anonim · Kelas XI',
                'content'      => 'Awalnya saya takut melapor karena pelaku berasal dari kelompok populer di sekolah. Melalui YouthHeal, laporan saya ditangani dengan sangat rahasia hingga saya bisa kembali belajar dengan tenang.',
                'published_at' => now()->subDays(10)->toDateString(),
            ],
            [
                'author_alias' => 'Siswa SMP · Terlindungi',
                'content'      => 'Pendampingan konselor membuat saya sadar bahwa perundungan siber bukan kesalahan saya. Kode tiket rahasia sangat membantu memantau tindak lanjut tanpa identitas saya terbongkar.',
                'published_at' => now()->subDays(5)->toDateString(),
            ],
            [
                'author_alias' => 'Alumni Sekolah Mitra',
                'content'      => 'Terima kasih kepada tim konseling yang mendengarkan dengan empati dan memediasi pihak sekolah secara adil. Sekarang saya lebih percaya diri untuk bersuara dan mendukung teman sebaya.',
                'published_at' => now()->subDays(2)->toDateString(),
            ],
        ];

        foreach ($testimonials as $item) {
            Testimonial::create($item + ['user_id' => $admin->id]);
        }
    }

    /** Soal kuis deteksi dini (PBI 13). */
    private function seedSoalKuis(): void
    {
        $soalKuis = [
            [
                'Apakah perlakuan buruk atau ejekan tersebut terjadi secara berulang dan disengaja?',
                'Ya, Berulang',
                'Hanya Sekali / Tidak',
            ],
            [
                'Ketika kamu meminta berhenti, apakah mereka justru melanjutkan atau menertawakanmu?',
                'Ya, Tetap Melanjutkan',
                'Tidak, Mereka Berhenti',
            ],
            [
                'Apakah ada ketimpangan relasi atau kekuatan (senioritas, jumlah, atau dominasi)?',
                'Ya, Ada Ketimpangan',
                'Tidak, Hubungan Setara',
            ],
            [
                'Apakah kamu merasa takut atau cemas untuk pergi ke sekolah karena perlakuan ini?',
                'Ya, Sangat Mengganggu',
                'Tidak, Biasa Saja',
            ],
            [
                'Apakah perlakuan tersebut membuatmu kehilangan teman atau dijauhi lingkungan?',
                'Ya, Saya Dijauhi',
                'Tidak, Saya Tetap Punya Teman',
            ],
        ];

        foreach ($soalKuis as $index => [$pertanyaan, $pilihanA, $pilihanB]) {
            SoalKuis::updateOrCreate(
                ['pertanyaan' => $pertanyaan],
                [
                    'pertanyaan' => $pertanyaan,
                    'pilihan_a'  => $pilihanA,
                    'pilihan_b'  => $pilihanB,
                    'bobot_a'    => 1,
                    'bobot_b'    => 0,
                    'urutan'     => $index + 1,
                    'status'     => 'aktif',
                ]
            );
        }
    }

    /** Pesan rekomendasi hasil kuis default (PBI 15). */
    private function seedRekomendasiKuis(): void
    {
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
