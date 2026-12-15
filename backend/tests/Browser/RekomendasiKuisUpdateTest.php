<?php

namespace Tests\Browser;

use App\Models\HasilKuis;
use App\Models\RekomendasiKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class RekomendasiKuisUpdateTest extends DuskTestCase
{
    public function testUpdateRekomendasiKuisMessage(): void
    {
        $rek = RekomendasiKuis::firstOrCreate(
            ['hasil' => HasilKuis::KATEGORI_KONFLIK],
            [
                'judul'  => '✓ Kemungkinan Konflik Interpersonal',
                'pesan'  => 'Pesan awal konflik interpersonal.',
                'status' => 'aktif',
            ]
        );

        $updatedPesan = 'Pesan rekomendasi diperbarui via Dusk ' . time();

        $this->browse(function (Browser $browser) use ($rek, $updatedPesan) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->visit('http://localhost:3000/dashboard/rekomendasi-kuis')
                ->waitForText('Pesan Rekomendasi Hasil Kuis', 10)
                ->waitForText($rek->pesan, 10)
                ->pause(300)
                ->script("
                    const rows = Array.from(document.querySelectorAll('tbody tr'));
                    const target = rows.find(r => r.textContent && r.textContent.includes('" . addslashes($rek->hasil) . "'));
                    const editBtn = target ? target.querySelector('button') : null;
                    if (editBtn) editBtn.click();
                ");

            $browser->waitForText('Perbarui Pesan Rekomendasi', 10)
                ->pause(200)
                ->script("
                    const ta = document.querySelector('textarea.form-textarea');
                    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
                    setter.call(ta, '{$updatedPesan}');
                    ta.dispatchEvent(new Event('input', { bubbles: true }));
                    ta.dispatchEvent(new Event('change', { bubbles: true }));
                ");

            $browser->pause(200)
                ->script("document.querySelector('form button[type=\"submit\"]').click();");

            $browser->waitForText('Pesan rekomendasi berhasil diperbarui.', 10)
                ->waitForText($updatedPesan, 10);
        });
    }
}
