<?php

namespace Database\Seeders;

use App\Models\MoodOption;
use Illuminate\Database\Seeder;

// [PBI-16] Seed opsi mood default. Aman dijalankan berulang (tidak menggandakan data).
class MoodOptionSeeder extends Seeder
{
    public function run(): void
    {
        $moods = [
            ['label' => 'Sedih', 'emoji' => '😢', 'color' => '#3b82f6', 'sort_order' => 1],
            ['label' => 'Cemas', 'emoji' => '😰', 'color' => '#f59e0b', 'sort_order' => 2],
            ['label' => 'Marah', 'emoji' => '😡', 'color' => '#ef4444', 'sort_order' => 3],
            ['label' => 'Baik',  'emoji' => '😊', 'color' => '#10b981', 'sort_order' => 4],
        ];

        foreach ($moods as $mood) {
            MoodOption::firstOrCreate(
                ['label' => $mood['label']],
                $mood + ['is_active' => true]
            );
        }
    }
}
