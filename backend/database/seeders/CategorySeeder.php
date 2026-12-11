<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Cyberbullying',
                'description' => 'Perundungan atau ancaman melalui media sosial dan pesan digital.',
                'is_active' => true,
            ],
            [
                'name' => 'Perundungan Verbal',
                'description' => 'Ejekan, julukan merendahkan, atau intimidasi lewat kata-kata.',
                'is_active' => true,
            ],
            [
                'name' => 'Perundungan Fisik',
                'description' => 'Tindakan fisik yang menyakiti atau mengancam keselamatan.',
                'is_active' => true,
            ],
            [
                'name' => 'Perundungan Sosial',
                'description' => 'Pengucilan terencana atau penyebaran rumor di lingkungan pertemanan.',
                'is_active' => true,
            ],
        ];

        foreach ($categories as $category) {
            Category::firstOrCreate(['name' => $category['name']], $category);
        }
    }
}