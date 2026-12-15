<?php

namespace Tests\Feature;

use App\Models\CounselingBooking;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Automated Feature Test untuk PBI-18: Manajemen Jadwal / Booking Konseling (CRU).
 * Menguji pengajuan siswa, pelacakan status, monitoring staf, konfirmasi/reschedule, penyelesaian, dan pembatalan siswa.
 */
class CounselingBookingTest extends TestCase
{
    use DatabaseTransactions;

    private function actingAsStaff(): User
    {
        $staff = User::create([
            'name'     => 'Staf BK Uji Booking',
            'email'    => 'staff.booking.' . uniqid() . '@sekolah.ac.id',
            'password' => bcrypt('password'),
            'role'     => 'staff',
        ]);

        Sanctum::actingAs($staff);

        return $staff;
    }

    public function test_public_can_fetch_counselors_modes_and_slots(): void
    {
        $this->getJson('/api/counselors')
            ->assertOk()
            ->assertJsonStructure(['counselors', 'session_modes', 'time_slots']);
    }

    public function test_student_can_create_and_track_booking_status(): void
    {
        $tomorrow = now()->addDay()->toDateString();

        $createRes = $this->postJson('/api/bookings', [
            'student_name'    => 'Siswa Uji Booking',
            'student_contact' => '08123456789',
            'session_mode'    => 'Daring Anonim (Chat/Audio Call)',
            'requested_date'  => $tomorrow,
            'requested_slot'  => '10:00 - 11:00 WIB',
            'notes'           => 'Ingin berkonsultasi mengenai tekanan belajar.',
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('booking.status', 'Menunggu')
            ->assertJsonPath('booking.requested_date', $tomorrow)
            ->assertJsonPath('booking.requested_slot', '10:00 - 11:00 WIB');

        $bookingCode = $createRes->json('booking_code');
        $this->assertMatchesRegularExpression('/^BK-[A-Z0-9]{6}$/', $bookingCode);

        // READ via daftar kode milik siswa
        $this->getJson("/api/bookings?codes={$bookingCode}")
            ->assertOk()
            ->assertJsonFragment(['booking_code' => $bookingCode, 'status' => 'Menunggu']);

        // READ detail via booking_code
        $this->getJson("/api/bookings/{$bookingCode}")
            ->assertOk()
            ->assertJsonPath('booking.booking_code', $bookingCode);
    }

    public function test_booking_validation_rejects_past_date_and_invalid_slot(): void
    {
        $this->postJson('/api/bookings', [
            'student_name'   => 'Siswa Uji',
            'session_mode'   => 'Mode Tidak Valid',
            'requested_date' => now()->subDay()->toDateString(),
            'requested_slot' => '25:00 WIB',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['session_mode', 'requested_date', 'requested_slot']);
    }

    public function test_staff_can_view_confirm_reschedule_and_complete_booking(): void
    {
        $staff = $this->actingAsStaff();
        $date1 = now()->addDays(2)->toDateString();
        $date2 = now()->addDays(3)->toDateString();

        $booking = CounselingBooking::create([
            'student_name'   => 'Siswa Reschedule Uji',
            'session_mode'   => 'Tatap Muka di Ruang BK',
            'requested_date' => $date1,
            'requested_slot' => '08:00 - 09:00 WIB',
            'status'         => 'Menunggu',
        ]);

        // READ daftar & KPI staff
        $this->getJson("/api/admin/bookings?status=Menunggu&search={$booking->booking_code}")
            ->assertOk()
            ->assertJsonStructure(['data', 'counts' => ['all', 'Menunggu', 'Dikonfirmasi', 'Selesai', 'Dibatalkan']])
            ->assertJsonFragment(['booking_code' => $booking->booking_code]);

        // UPDATE: Reschedule & Konfirmasi
        $rescheduleRes = $this->putJson("/api/admin/bookings/{$booking->id}", [
            'status'         => 'Dikonfirmasi',
            'confirmed_date' => $date2,
            'confirmed_slot' => '15:00 - 16:00 WIB',
            'staff_notes'    => 'Jadwal dipindahkan ke Ruang BK Lt. 2 pukul 15:00 WIB.',
        ]);

        $rescheduleRes->assertOk()
            ->assertJsonPath('booking.status', 'Dikonfirmasi')
            ->assertJsonPath('booking.confirmed_date', $date2)
            ->assertJsonPath('booking.confirmed_slot', '15:00 - 16:00 WIB')
            ->assertJsonPath('booking.handled_by', $staff->name);

        // UPDATE: Tandai Selesai
        $this->putJson("/api/admin/bookings/{$booking->id}", [
            'status'      => 'Selesai',
            'staff_notes' => 'Sesi konseling selesai dilaksanakan.',
        ])->assertOk()
            ->assertJsonPath('booking.status', 'Selesai');

        // Guard: booking berstatus Selesai tidak dapat diubah lagi
        $this->putJson("/api/admin/bookings/{$booking->id}", [
            'status' => 'Dibatalkan',
        ])->assertUnprocessable();
    }

    public function test_student_can_cancel_pending_booking_and_cannot_cancel_completed_booking(): void
    {
        $booking = CounselingBooking::create([
            'student_name'   => 'Siswa Batal Uji',
            'session_mode'   => 'Daring Anonim (Chat/Audio Call)',
            'requested_date' => now()->addDays(2)->toDateString(),
            'requested_slot' => '13:00 - 14:00 WIB',
            'status'         => 'Menunggu',
        ]);

        // Siswa mengajukan pembatalan
        $cancelRes = $this->putJson("/api/bookings/{$booking->booking_code}/cancel", [
            'reason' => 'Berhalangan hadir karena jadwal ekstrakurikuler.',
        ]);

        $cancelRes->assertOk()
            ->assertJsonPath('booking.status', 'Dibatalkan');

        $this->assertStringContainsString('Berhalangan hadir', $cancelRes->json('booking.notes'));

        // Membatalkan lagi yang sudah Dibatalkan harus ditolak 422
        $this->putJson("/api/bookings/{$booking->booking_code}/cancel")
            ->assertUnprocessable();
    }

    public function test_unauthenticated_user_cannot_access_staff_booking_routes(): void
    {
        $this->getJson('/api/admin/bookings')->assertUnauthorized();
    }
}
