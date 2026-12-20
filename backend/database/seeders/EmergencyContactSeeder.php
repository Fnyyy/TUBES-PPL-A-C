<?php

namespace Database\Seeders;

use App\Models\EmergencyContact;
use Illuminate\Database\Seeder;

class EmergencyContactSeeder extends Seeder
{
    private const ALWAYS_OPEN = '24 Jam';

    public function run(): void
    {
        $contacts = [
            [
                'name' => 'Layanan Darurat Terpadu Nasional (Call Center 112)',
                'phone_number' => '112',
                'service_type' => 'Darurat Umum',
                'operating_hours' => self::ALWAYS_OPEN,
                'description' => 'Nomor panggilan darurat terpadu gratis di Indonesia untuk kondisi gawat darurat yang memerlukan respons cepat lintas instansi.',
                'is_active' => true,
            ],
            [
                'name' => 'Kepolisian Negara Republik Indonesia (Call Center 110)',
                'phone_number' => '110',
                'service_type' => 'Kepolisian',
                'operating_hours' => self::ALWAYS_OPEN,
                'description' => 'Layanan pelaporan dan bantuan kepolisian untuk ancaman keamanan, intimidasi, atau tindak kekerasan fisik.',
                'is_active' => true,
            ],
            [
                'name' => 'Sahabat Perempuan dan Anak (SAPA 129)',
                'phone_number' => '129',
                'service_type' => 'Perlindungan Anak & Perempuan',
                'operating_hours' => self::ALWAYS_OPEN,
                'description' => 'Layanan pengaduan, pendampingan, dan rujukan perlindungan bagi anak serta perempuan yang mengalami kekerasan atau perundungan.',
                'is_active' => true,
            ],
            [
                'name' => 'Layanan Konseling & Kesehatan Jiwa (SEJIWA 119 ext. 8)',
                'phone_number' => '119',
                'service_type' => 'Konseling & Psikologis',
                'operating_hours' => 'Senin - Minggu (08.00 - 21.00 WIB)',
                'description' => 'Layanan informasi dan konsultasi psikologis awal bagi individu yang mengalami tekanan mental, kecemasan, atau dampak emosional.',
                'is_active' => true,
            ],
            [
                'name' => 'KPAI - Komisi Perlindungan Anak Indonesia',
                'phone_number' => '+622131901556', // sebelumnya salah ketik: ...1156
                'service_type' => 'Perlindungan Anak & Perundungan',
                'operating_hours' => 'Senin - Jumat (08.00 - 16.00 WIB)',
                'description' => 'Lembaga pengawasan dan pengaduan terkait pemenuhan serta perlindungan hak anak termasuk kasus perundungan di lingkungan pendidikan.',
                'is_active' => true,
            ],
            [
                'name' => 'Posko Pengaduan & Layanan Bantuan Kampus / Sekolah',
                'phone_number' => '+6281234567890', // TODO: nomor contoh, ganti nomor asli sebelum diaktifkan
                'service_type' => 'Pendampingan Institusi',
                'operating_hours' => 'Senin - Sabtu (07.30 - 17.00 WIB)',
                'description' => 'Kontak koordinasi internal satuan tugas atau konselor institusi untuk penanganan cepat kasus perundungan peserta didik.',
                'is_active' => false, // dinonaktifkan karena masih nomor contoh
            ],
        ];

        foreach ($contacts as $index => $contact) {
            EmergencyContact::updateOrCreate(
                ['phone_number' => EmergencyContact::normalizePhone($contact['phone_number'])],
                [
                    'institution_name' => $contact['name'],
                    'operational_hours' => $contact['operating_hours'],
                    'description' => $contact['description'],
                    'sort_order' => $index + 1,
                    'is_active' => $contact['is_active'],
                ]
            );
        }
    }
}