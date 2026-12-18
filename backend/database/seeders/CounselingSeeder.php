<?php

namespace Database\Seeders;

use App\Models\CounselingBooking;
use App\Models\CounselingNote;
use App\Models\MoodLog;
use App\Models\MoodOption;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Seeder data demo realistis untuk Modul 6 (PBI-16, PBI-17, PBI-18).
 * Idempotent: aman dijalankan berulang tanpa menggandakan data.
 */
class CounselingSeeder extends Seeder
{
    public function run(): void
    {
        $counselor = User::where('email', 'bk@sekolah.ac.id')->first() ?? User::first();
        if (!$counselor) {
            return;
        }

        // 1. Seed contoh log mood anonim (PBI-16) jika tabel mood_logs masih kosong
        if (MoodLog::count() === 0) {
            $options = MoodOption::active()->get()->keyBy(fn ($m) => strtolower($m->label));
            $sampleLogs = [
                ['label' => 'baik',  'days_ago' => 0, 'count' => 4],
                ['label' => 'sedih', 'days_ago' => 1, 'count' => 3],
                ['label' => 'cemas', 'days_ago' => 2, 'count' => 5],
                ['label' => 'marah', 'days_ago' => 3, 'count' => 2],
                ['label' => 'baik',  'days_ago' => 4, 'count' => 3],
                ['label' => 'cemas', 'days_ago' => 5, 'count' => 2],
            ];

            foreach ($sampleLogs as $row) {
                $opt = $options->get($row['label']);
                if (!$opt) {
                    continue;
                }
                for ($i = 0; $i < $row['count']; $i++) {
                    MoodLog::create([
                        'mood_option_id' => $opt->id,
                        'logged_at'      => now()->subDays($row['days_ago'])->subMinutes($i * 15),
                    ]);
                }
            }
        }

        // 2. Seed contoh catatan rahasia konseling + addendum (PBI-17)
        $demoNotes = [
            [
                'student_name' => 'A.R. (Kelas XI-2)',
                'session_date' => now()->subDays(5)->toDateString(),
                'content'      => 'Siswa mengeluhkan ejekan berulang di grup obrolan kelas yang membuatnya cemas saat berangkat sekolah. Telah diberikan teknik grounding napas 4-7-8 dan arahan dokumentasi bukti digital.',
                'addendums'    => [
                    [
                        'content'  => 'Evaluasi lanjutan: siswa melaporkan suasana kelas mulai membaik setelah mediasi persuasif bersama wali kelas.',
                        'added_by' => $counselor->name,
                        'added_at' => now()->subDays(2)->toDateTimeString(),
                    ],
                ],
            ],
            [
                'student_name' => 'D.P. (Kelas X-4)',
                'session_date' => now()->subDays(3)->toDateString(),
                'content'      => 'Siswa merasa tertekan akibat pengucilan dalam kelompok tugas. Guru BK memfasilitasi pemetaan dukungan teman sebaya dan jadwal check-in mingguan.',
                'addendums'    => [],
            ],
            [
                'student_name' => 'N.S. (Kelas XII-1)',
                'session_date' => now()->subDay()->toDateString(),
                'content'      => 'Konseling karir dan manajemen stres menjelang ujian akhir. Siswa antusias menyusun jadwal belajar terstruktur dengan waktu istirahat cukup.',
                'addendums'    => [
                    [
                        'content'  => 'Orang tua telah dihubungi (atas persetujuan siswa) untuk mendukung lingkungan belajar yang tenang di rumah.',
                        'added_by' => $counselor->name,
                        'added_at' => now()->subHours(4)->toDateTimeString(),
                    ],
                ],
            ],
        ];

        foreach ($demoNotes as $noteData) {
            CounselingNote::firstOrCreate(
                [
                    'student_name' => $noteData['student_name'],
                    'session_date' => $noteData['session_date'],
                ],
                [
                    'user_id'   => $counselor->id,
                    'content'   => $noteData['content'],
                    'addendums' => $noteData['addendums'],
                ]
            );
        }

        // 3. Seed contoh booking konseling mencakup 4 status (PBI-18)
        $demoBookings = [
            [
                'booking_code'           => 'BK-DEMO01',
                'student_name'           => 'R.A. (Kelas X-2)',
                'student_contact'        => 'ra.siswa@sekolah.ac.id',
                'session_mode'           => 'Daring Anonim (Chat/Audio Call)',
                'preferred_counselor_id' => $counselor->id,
                'requested_date'         => now()->addDays(2)->toDateString(),
                'requested_slot'         => '10:00 - 11:00 WIB',
                'notes'                  => 'Ingin berdiskusi soal kecemasan saat presentasi di kelas.',
                'status'                 => 'Menunggu',
                'confirmed_date'         => null,
                'confirmed_slot'         => null,
                'staff_notes'            => null,
                'handled_by'             => null,
            ],
            [
                'booking_code'           => 'BK-DEMO02',
                'student_name'           => 'F.N. (Kelas XI-1)',
                'student_contact'        => '0812-3456-7890',
                'session_mode'           => 'Tatap Muka di Ruang BK',
                'preferred_counselor_id' => $counselor->id,
                'requested_date'         => now()->addDay()->toDateString(),
                'requested_slot'         => '13:00 - 14:00 WIB',
                'notes'                  => 'Membutuhkan pendampingan terkait konflik pertemanan.',
                'status'                 => 'Dikonfirmasi',
                'confirmed_date'         => now()->addDay()->toDateString(),
                'confirmed_slot'         => '15:00 - 16:00 WIB',
                'staff_notes'            => 'Jadwal di-reschedule ke 15:00 WIB di Ruang BK Lt. 2 agar lebih tenang.',
                'handled_by'             => $counselor->id,
            ],
            [
                'booking_code'           => 'BK-DEMO03',
                'student_name'           => 'S.K. (Kelas XII-3)',
                'student_contact'        => null,
                'session_mode'           => 'Daring Anonim (Chat/Audio Call)',
                'preferred_counselor_id' => null,
                'requested_date'         => now()->subDays(2)->toDateString(),
                'requested_slot'         => '19:30 - 20:30 WIB',
                'notes'                  => 'Sesi refleksi kesehatan mental dan beban tugas.',
                'status'                 => 'Selesai',
                'confirmed_date'         => now()->subDays(2)->toDateString(),
                'confirmed_slot'         => '19:30 - 20:30 WIB',
                'staff_notes'            => 'Sesi berjalan lancar, catatan telah didokumentasikan.',
                'handled_by'             => $counselor->id,
            ],
            [
                'booking_code'           => 'BK-DEMO04',
                'student_name'           => 'M.H. (Kelas X-5)',
                'student_contact'        => null,
                'session_mode'           => 'Tatap Muka di Ruang BK',
                'preferred_counselor_id' => $counselor->id,
                'requested_date'         => now()->addDays(3)->toDateString(),
                'requested_slot'         => '08:00 - 09:00 WIB',
                'notes'                  => "Konsultasi adaptasi lingkungan sekolah.\n[Alasan pembatalan siswa]: Berbenturan dengan jadwal praktikum lab.",
                'status'                 => 'Dibatalkan',
                'confirmed_date'         => null,
                'confirmed_slot'         => null,
                'staff_notes'            => null,
                'handled_by'             => null,
            ],
        ];

        foreach ($demoBookings as $bookingData) {
            CounselingBooking::firstOrCreate(
                ['booking_code' => $bookingData['booking_code']],
                $bookingData
            );
        }
    }
}
