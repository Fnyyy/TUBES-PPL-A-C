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
                'name' => 'Rendah',
                'level_order' => 1,
                'badge_color' => '#16a34a',
                'description' => 'Insiden awal, teguran ringan, atau ketegangan minor tanpa ancaman fisik maupun dampak psikologis berat. Target tindak lanjut awal dalam 3x24 jam.',
                'is_active' => true,
            ],
            [
                'name' => 'Sedang',
                'level_order' => 2,
                'badge_color' => '#eab308',
                'description' => 'Perundungan berulang, ejekan konsisten, atau pengucilan kelompok yang mulai mengganggu proses belajar dan kesejahteraan siswa. Target respon dalam 24-48 jam.',
                'is_active' => true,
            ],
            [
                'name' => 'Tinggi',
                'level_order' => 3,
                'badge_color' => '#f97316',
                'description' => 'Kasus serius seperti intimidasi intensif, penyebaran konten merugikan, atau gangguan emosional signifikan yang membutuhkan pendampingan konselor/tim terkait secepatnya (maksimal 12-24 jam).',
                'is_active' => true,
            ],
            [
                'name' => 'Kritis / Darurat',
                'level_order' => 4,
                'badge_color' => '#dc2626',
                'description' => 'Ancaman keselamatan fisik, kekerasan nyata, pelecehan berat, atau risiko bahaya langsung yang memerlukan eskalasi dan koordinasi darurat segera (< 2 jam).',
                'is_active' => true,
            ],
        ];

        foreach ($levels as $level) {
            SeverityLevel::updateOrCreate(
                ['name' => $level['name']],
                [
                    'level_order' => $level['level_order'],
                    'badge_color' => $level['badge_color'],
                    'description' => $level['description'],
                    'is_active' => $level['is_active'],
                ]
            );
        }
    }
}