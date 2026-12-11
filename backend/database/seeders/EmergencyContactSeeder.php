<?php

namespace Database\Seeders;

use App\Models\EmergencyContact;
use Illuminate\Database\Seeder;

class EmergencyContactSeeder extends Seeder
{
    public function run(): void
    {
        $contacts = [
            [
                'institution_name' => 'SAPA 129',
                'phone_number' => '129',
                'description' => 'Layanan pengaduan kekerasan terhadap anak dan perempuan.',
                'operational_hours' => '24 Jam',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'institution_name' => 'SEJIWA',
                'phone_number' => '119',
                'description' => 'Layanan dukungan psikologis dan kesehatan mental.',
                'operational_hours' => '24 Jam',
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'institution_name' => 'KPAI',
                'phone_number' => '021-31901556',
                'description' => 'Komisi Perlindungan Anak Indonesia.',
                'operational_hours' => 'Jam Kerja & Pengaduan',
                'sort_order' => 3,
                'is_active' => true,
            ],
        ];

        foreach ($contacts as $contact) {
            EmergencyContact::firstOrCreate(
                ['institution_name' => $contact['institution_name']],
                $contact
            );
        }
    }
}