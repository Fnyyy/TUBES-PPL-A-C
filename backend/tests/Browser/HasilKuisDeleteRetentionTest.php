<?php

namespace Tests\Browser;

use App\Models\HasilKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class HasilKuisDeleteRetentionTest extends DuskTestCase
{
    public function testDeleteHasilKuisRetentionBeforeDate(): void
    {
        HasilKuis::create([
            'skor_total'     => 1,
            'skor_maksimal'  => 3,
            'kategori_hasil' => HasilKuis::KATEGORI_KONFLIK,
            'tanggal'        => '2025-01-15 10:00:00',
        ]);

        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->visit('http://localhost:3000/dashboard/hasil-kuis')
                ->waitForText('Kebijakan Retensi Data', 10)
                ->pause(300)
                ->script([
                    "const input = document.querySelector('input[type=\"date\"]');
                     const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                     setter.call(input, '2026-01-01');
                     input.dispatchEvent(new Event('input', { bubbles: true }));
                     input.dispatchEvent(new Event('change', { bubbles: true }));",
                    'window.confirm = () => true;',
                ]);

            $browser->pause(200)
                ->script("document.querySelector('button.btn-danger').click();");

            $browser->waitForText('data hasil kuis sebelum 2026-01-01 berhasil dihapus.', 10)
                ->assertSee('berhasil dihapus.');
        });
    }
}
