<?php

namespace Database\Seeders;

use App\Models\SeverityLevel;
use Illuminate\Database\Seeder;

class SeverityLevelSeeder extends Seeder
{
    public function run(): void
    {
        $levels = [
            [
                'name' => 'Ringan',
                'description' => 'Gangguan awal atau konflik ringan yang perlu pemantauan.',
                'sort_order' => 1,
                'badge_color' => '#eab308',
                'is_active' => true,
            ],
            [
                'name' => 'Sedang',
                'description' => 'Perilaku berulang yang mengganggu kenyamanan dan aktivitas.',
                'sort_order' => 2,
                'badge_color' => '#f97316',
                'is_active' => true,
            ],
            [
                'name' => 'Kritis/Darurat',
                'description' => 'Ancaman keselamatan fisik, kekerasan berat, atau krisis mendesak.',
                'sort_order' => 3,
                'badge_color' => '#dc2626',
                'is_active' => true,
            ],
        ];

        foreach ($levels as $level) {
            SeverityLevel::firstOrCreate(['name' => $level['name']], $level);
        }
    }
}