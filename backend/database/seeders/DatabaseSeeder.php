<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Default staff user
        $admin = User::firstOrCreate(
            ['email' => 'bk@sekolah.ac.id'],
            [
                'name'     => 'Guru BK',
                'password' => Hash::make('password'),
                'role'     => 'admin',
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
    }
}
