<?php

namespace Tests\Browser;

use App\Models\CounselingBooking;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-18.4 (Positive): Siswa mengajukan pembatalan booking sehingga status berubah menjadi Dibatalkan (Update).
 */
class CounselingBookingStudentCancelTest extends DuskTestCase
{
    public function testStudentCanCancelPendingBooking(): void
    {
        $booking = CounselingBooking::create([
            'student_name'   => 'DuskCancel_' . time(),
            'session_mode'   => 'Daring Anonim (Chat/Audio Call)',
            'requested_date' => now()->addDays(3)->toDateString(),
            'requested_slot' => '13:00 - 14:00 WIB',
            'notes'          => 'Uji pembatalan booking oleh siswa.',
            'status'         => 'Menunggu',
        ]);

        try {
            $this->browse(function (Browser $browser) use ($booking) {
                $browser->visit('http://localhost:3000/konseling')
                    ->waitFor('#lookup-code', 10)
                    ->type('#lookup-code', $booking->booking_code)
                    ->press('Lacak')
                    ->waitForText($booking->booking_code, 10)
                    ->press('Ajukan Pembatalan')
                    ->waitFor("#cancel-reason-{$booking->id}", 10)
                    ->type("#cancel-reason-{$booking->id}", 'Ada kegiatan OSIS di jam tersebut.')
                    ->press('Ya, Batalkan Jadwal')
                    ->waitForText('kini berstatus Dibatalkan', 10)
                    ->assertSee('Dibatalkan');
            });

            $this->assertSame('Dibatalkan', $booking->fresh()->status);
        } finally {
            $booking->delete();
        }
    }
}
