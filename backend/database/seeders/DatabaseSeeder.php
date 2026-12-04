<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\MoodOption; // [PBI-16 CREATE]
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Default admin user (Guru BK)
        User::create([
            'name'     => 'Guru BK',
            'email'    => 'bk@sekolah.ac.id',
            'password' => Hash::make('password'),
            'role'     => 'admin',
        ]);

        // Default staff user
        User::create([
            'name'     => 'Staf Konseling',
            'email'    => 'staff@sekolah.ac.id',
            'password' => Hash::make('password'),
            'role'     => 'staff',
        ]);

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
            Category::create(['name' => $name]);
        }

        // [PBI-16 CREATE] Seed opsi mood default
        $moods = [
            ['label' => 'Sedih',   'emoji' => '😢', 'color' => '#3b82f6', 'sort_order' => 1],
            ['label' => 'Cemas',   'emoji' => '😰', 'color' => '#f59e0b', 'sort_order' => 2],
            ['label' => 'Marah',   'emoji' => '😡', 'color' => '#ef4444', 'sort_order' => 3],
            ['label' => 'Baik',    'emoji' => '😊', 'color' => '#10b981', 'sort_order' => 4],
        ];

        foreach ($moods as $mood) {
            MoodOption::create([...$mood, 'is_active' => true]);
        }
    }
}
