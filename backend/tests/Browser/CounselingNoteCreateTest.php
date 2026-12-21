<?php

namespace Tests\Browser;

use App\Models\CounselingNote;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-17.2 (Positive): Guru BK menambahkan catatan rahasia pasca-sesi konseling (Create).
 */
class CounselingNoteCreateTest extends DuskTestCase
{
    public function testCounselorCanCreateConfidentialNote(): void
    {
        $student = 'DuskSiswa_' . time();
        $noteText = 'Catatan rahasia uji coba otomatis Dusk setelah sesi konseling selesai.';

        try {
            $this->browse(function (Browser $browser) use ($student, $noteText) {
                $browser->visit('http://localhost:3000/login')
                    ->waitFor('input[type="email"]', 10)
                    ->type('input[type="email"]', 'bk@sekolah.ac.id')
                    ->type('input[type="password"]', 'password')
                    ->press('Masuk ke Dashboard')
                    ->waitForLocation('/dashboard', 10)
                    ->visit('http://localhost:3000/dashboard/catatan-konseling')
                    ->waitForText('Catatan & Rekam Hasil Konseling', 10)
                    ->waitFor('button[aria-controls="form-catatan-baru"]', 10)
                    ->pause(600)
                    ->script("
                        const btn = document.querySelector('button[aria-controls=\"form-catatan-baru\"]');
                        if (btn) btn.click();
                    ");

                $browser->waitFor('#student-name', 10)
                    ->pause(300)
                    ->script("
                        const setVal = (el, val) => {
                            if (!el) return;
                            const proto = el.tagName === 'TEXTAREA'
                                ? window.HTMLTextAreaElement.prototype
                                : window.HTMLInputElement.prototype;
                            Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val);
                            el.dispatchEvent(new Event('input', { bubbles: true }));
                            el.dispatchEvent(new Event('change', { bubbles: true }));
                        };
                        setVal(document.querySelector('#student-name'), " . json_encode($student) . ");
                        setVal(document.querySelector('#note-content'), " . json_encode($noteText) . ");
                    ");

                $browser->pause(300)
                    ->script("
                        const btn = document.querySelector('#form-catatan-baru button[type=\"submit\"]');
                        if (btn) btn.click();
                    ");

                $browser->waitForText('berhasil disimpan', 10)
                    ->waitForText($student, 10)
                    ->waitForText('TEKS ASLI TERKUNCI', 10)
                    ->assertSee($noteText);
            });

            $this->assertDatabaseHas('counseling_notes', ['student_name' => $student]);
        } finally {
            CounselingNote::where('student_name', $student)->delete();
        }
    }
}
