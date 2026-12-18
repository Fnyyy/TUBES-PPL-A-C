<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            [
                'name' => 'Perundungan Verbal',
                'description' => 'Ejekan, hinaan, ancaman lisan, atau julukan merendahkan.',
                'is_active' => true,
            ],
            [
                'name' => 'Perundungan Fisik',
                'description' => 'Tindakan kekerasan fisik seperti memukul, mendorong, atau merusak barang.',
                'is_active' => true,
            ],
            [
                'name' => 'Perundungan Siber (Cyberbullying)',
                'description' => 'Intimidasi, penyebaran konten negatif, atau pelecehan lewat media digital.',
                'is_active' => true,
            ],
            [
                'name' => 'Pengucilan Sosial',
                'description' => 'Mengucilkan, menyebarkan rumor, atau membatasi interaksi sosial secara sengaja.',
                'is_active' => true,
            ],
            [
                'name' => 'Pelecehan Seksual Verbal & Non-Fisik',
                'description' => 'Komentar bernuansa seksual, siulan, atau gestur yang tidak diinginkan.',
                'is_active' => true,
            ],
        ];

        foreach ($items as $item) {
            Category::updateOrCreate(
                ['slug' => Str::slug($item['name'])],
                [
                    'name' => $item['name'],
                    'description' => $item['description'],
                    'is_active' => $item['is_active'],
                ]
            );
        }
    }
}