<?php

namespace Tests\Browser;

use App\Models\CounselingBooking;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-18.1 (Positive): Siswa mengajukan jadwal konseling dan melihat statusnya via kode booking (Create & Read).
 */
class CounselingBookingCreateTrackTest extends DuskTestCase
{
    public function testStudentCanCreateAndTrackBooking(): void
    {
        $student = 'DuskBooking_' . time();

        try {
            $this->browse(function (Browser $browser) use ($student) {
                $browser->visit('http://localhost:3000/konseling')
                    ->waitForText('Jadwalkan Sesi Konseling Bersama YouthHeal', 10)
                    ->press('10:00 - 11:00 WIB')
                    ->type('#student-name', $student)
                    ->type('#booking-notes', 'Uji pengajuan jadwal konseling otomatis menggunakan Dusk.')
                    ->press('Ajukan Jadwal Konseling')
                    ->waitForText('Pengajuan Jadwal Berhasil Dikirim!', 10)
                    ->waitForText($student, 10)
                    ->assertSee('Menunggu');
            });

            $booking = CounselingBooking::where('student_name', $student)->first();
            $this->assertNotNull($booking);
            $this->assertSame('Menunggu', $booking->status);
            $this->assertMatchesRegularExpression('/^BK-[A-Z0-9]{6}$/', $booking->booking_code);
        } finally {
            CounselingBooking::where('student_name', $student)->delete();
        }
    }
}
