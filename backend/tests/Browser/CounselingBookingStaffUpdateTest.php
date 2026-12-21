<?php

namespace Tests\Browser;

use App\Models\CounselingBooking;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-18.3 (Positive): Staf BK melakukan reschedule, konfirmasi, dan menandai booking sebagai Selesai (Update).
 */
class CounselingBookingStaffUpdateTest extends DuskTestCase
{
    public function testStaffCanRescheduleConfirmAndCompleteBooking(): void
    {
        $booking = CounselingBooking::create([
            'student_name'   => 'DuskStaffUpd_' . time(),
            'session_mode'   => 'Tatap Muka di Ruang BK',
            'requested_date' => now()->addDays(2)->toDateString(),
            'requested_slot' => '08:00 - 09:00 WIB',
            'notes'          => 'Uji konfirmasi & reschedule staf BK.',
            'status'         => 'Menunggu',
        ]);

        try {
            $this->browse(function (Browser $browser) use ($booking) {
                $browser->visit('http://localhost:3000/login')
                    ->waitFor('input[type="email"]', 10)
                    ->type('input[type="email"]', 'bk@sekolah.ac.id')
                    ->type('input[type="password"]', 'password')
                    ->press('Masuk ke Dashboard')
                    ->waitForLocation('/dashboard', 10)
                    ->visit('http://localhost:3000/dashboard/jadwal-konseling')
                    ->waitForText('Daftar & Status Jadwal Konseling', 10)
                    ->waitForText($booking->booking_code, 10)
                    ->pause(600);

                $browser->script("
                    const input = document.querySelector('input[aria-label=\"Cari kode booking atau nama siswa\"]');
                    if (input) {
                        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                        setter.call(input, '{$booking->booking_code}');
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                        input.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                ");

                $browser->pause(600)
                    ->waitForText($booking->booking_code, 10)
                    ->script("
                        const row = Array.from(document.querySelectorAll('tbody tr'))
                            .find(r => r.textContent && r.textContent.includes('{$booking->booking_code}'));
                        const btn = row ? Array.from(row.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'Lihat') : null;
                        if (btn) btn.click();
                    ");

                $browser->waitFor('#staff-notes', 10)
                    ->pause(300)
                    ->script("
                        const slotBtn = Array.from(document.querySelectorAll('button'))
                            .find(b => b.textContent && b.textContent.trim() === '15:00 - 16:00 WIB');
                        if (slotBtn) slotBtn.click();
                    ");

                $browser->waitForText('RESCHEDULE', 10)
                    ->pause(250)
                    ->script("
                        const ta = document.querySelector('#staff-notes');
                        if (ta) {
                            const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
                            setter.call(ta, 'Dipindah ke Ruang BK Lt. 2 pukul 15:00 WIB.');
                            ta.dispatchEvent(new Event('input', { bubbles: true }));
                            ta.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    ");

                $browser->pause(250)
                    ->script("
                        const btn = Array.from(document.querySelectorAll('button'))
                            .find(b => b.textContent && b.textContent.includes('Simpan Reschedule'));
                        if (btn) btn.click();
                    ");

                $browser->waitForText('berhasil di-reschedule', 10)
                    ->pause(300)
                    ->script("
                        const btn = Array.from(document.querySelectorAll('button'))
                            .find(b => b.textContent && b.textContent.trim() === 'Tandai Selesai');
                        if (btn) btn.click();
                    ");

                $browser->pause(250)
                    ->script("
                        const btn = Array.from(document.querySelectorAll('button'))
                            .find(b => b.textContent && b.textContent.trim() === 'Tandai Sesi Selesai');
                        if (btn) btn.click();
                    ");

                $browser->waitForText('Booking berstatus final (Selesai).', 10);
            });

            $this->assertSame('Selesai', $booking->fresh()->status);
        } finally {
            $booking->delete();
        }
    }
}
