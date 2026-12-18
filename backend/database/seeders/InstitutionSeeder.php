<?php

namespace Database\Seeders;

use App\Models\Institution;
use Illuminate\Database\Seeder;

class InstitutionSeeder extends Seeder
{
    /**
     * Contoh institusi mitra untuk pelaporan terafiliasi sekolah (PBI-01).
     */
    public function run(): void
    {
        $institutions = [
            ['code' => 'SMAN-1-BDG', 'name' => 'SMA Negeri 1 Bandung', 'institution_type' => 'school'],
            ['code' => 'SMPN-5-BDG', 'name' => 'SMP Negeri 5 Bandung', 'institution_type' => 'school'],
            ['code' => 'TEL-U', 'name' => 'Telkom University', 'institution_type' => 'university'],
        ];

        foreach ($institutions as $institution) {
            Institution::firstOrCreate(
                ['code' => $institution['code']],
                $institution + ['is_active' => true]
            );
        }
    }
}
