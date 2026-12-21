<?php

namespace Tests\Browser;

use App\Models\CounselingNote;
use App\Models\User;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-17.4 (Positive): Guru BK menambahkan addendum tanpa mengubah atau menghapus teks asli (Update).
 */
class CounselingNoteAddendumTest extends DuskTestCase
{
    public function testCounselorCanAppendAddendumWithoutModifyingOriginalText(): void
    {
        $counselor = User::where('email', 'bk@sekolah.ac.id')->firstOrFail();
        $student = 'DuskAddendum_' . time();
        $originalText = 'Teks asli hasil konseling pertama yang harus tetap utuh permanen.';
        $addendumText = 'Perkembangan lanjutan: siswa menunjukkan progres positif minggu ini.';

        $note = CounselingNote::create([
            'user_id'      => $counselor->id,
            'student_name' => $student,
            'session_date' => now()->toDateString(),
            'content'      => $originalText,
            'addendums'    => [],
        ]);

        try {
            $this->browse(function (Browser $browser) use ($student, $originalText, $addendumText) {
                $browser->visit('http://localhost:3000/login')
                    ->waitFor('input[type="email"]', 10)
                    ->type('input[type="email"]', 'bk@sekolah.ac.id')
                    ->type('input[type="password"]', 'password')
                    ->press('Masuk ke Dashboard')
                    ->waitForLocation('/dashboard', 10)
                    ->visit('http://localhost:3000/dashboard/catatan-konseling')
                    ->waitFor('#search-notes', 10)
                    ->waitForText($student, 10)
                    ->pause(600);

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

                $browser->waitFor('#addendum-content', 10)
                    ->pause(400)
                    ->script("
                        const ta = document.querySelector('#addendum-content');
                        if (ta) {
                            const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
                            setter.call(ta, " . json_encode($addendumText) . ");
                            ta.dispatchEvent(new Event('input', { bubbles: true }));
                            ta.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    ");

                $browser->pause(300)
                    ->script("
                        const btn = Array.from(document.querySelectorAll('button[type=\"submit\"]'))
                            .find(b => b.textContent && b.textContent.includes('Tambah Addendum'));
                        if (btn) btn.click();
                    ");

                $browser->waitForText('ADDENDUM #1', 10)
                    ->assertSee($addendumText)
                    ->assertSee($originalText);
            });

            $fresh = $note->fresh();
            $this->assertSame($originalText, $fresh->content);
            $this->assertCount(1, $fresh->addendums);
        } finally {
            $note->delete();
        }
    }
}
