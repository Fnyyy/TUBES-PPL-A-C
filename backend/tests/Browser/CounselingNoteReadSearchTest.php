<?php

namespace Tests\Browser;

use App\Models\CounselingNote;
use App\Models\User;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-17.3 (Positive): Guru BK mencari dan membaca kembali riwayat catatan konseling siswa (Read).
 */
class CounselingNoteReadSearchTest extends DuskTestCase
{
    public function testCounselorCanSearchAndReadNoteDetail(): void
    {
        $counselor = User::where('email', 'bk@sekolah.ac.id')->firstOrFail();
        $student = 'DuskCari_' . time();
        $content = 'Ringkasan sesi konseling uji pencarian riwayat siswa oleh Guru BK.';

        $note = CounselingNote::create([
            'user_id'      => $counselor->id,
            'student_name' => $student,
            'session_date' => now()->toDateString(),
            'content'      => $content,
            'addendums'    => [],
        ]);

        try {
            $this->browse(function (Browser $browser) use ($student, $content) {
                $browser->visit('http://localhost:3000/login')
                    ->waitFor('input[type="email"]', 10)
                    ->type('input[type="email"]', 'bk@sekolah.ac.id')
                    ->type('input[type="password"]', 'password')
                    ->press('Masuk ke Dashboard')
                    ->waitForLocation('/dashboard', 10)
                    ->visit('http://localhost:3000/dashboard/catatan-konseling')
                    ->waitFor('#search-notes', 10)
                    ->waitForText($student, 10)
                    ->pause(500);

                $browser->script("
                    const input = document.querySelector('#search-notes');
                    if (input) {
                        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                        setter.call(input, '{$student}');
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                        input.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                ");

                $browser->pause(600)
                    ->waitForText($student, 10);

                $browser->script("
                    const btn = Array.from(document.querySelectorAll('ul button'))
                        .find(el => el.textContent && el.textContent.includes('{$student}'));
                    if (btn) btn.click();
                ");

                $browser->waitForText('TEKS ASLI TERKUNCI', 10)
                    ->assertSee($content);
            });
        } finally {
            $note->delete();
        }
    }
}
