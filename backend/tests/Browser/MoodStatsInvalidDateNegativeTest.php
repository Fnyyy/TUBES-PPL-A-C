<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-16.4 (Negative): Filter tanggal kustom grafik mood menolak tanggal akhir sebelum tanggal mulai.
 */
class MoodStatsInvalidDateNegativeTest extends DuskTestCase
{
    public function testInvalidCustomDateRangeShowsValidationError(): void
    {
        $start = now()->toDateString();
        $end = now()->subDays(5)->toDateString();

        $this->browse(function (Browser $browser) use ($start, $end) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->waitForText('Pemantauan Kondisi Emosional Siswa', 10)
                ->pause(800);

            $browser->script("
                const kustomSpan = Array.from(document.querySelectorAll('span'))
                    .find(s => s.textContent && s.textContent.trim() === 'Kustom:');
                const container = kustomSpan ? kustomSpan.parentElement : document;
                const dates = Array.from(container.querySelectorAll('input[type=\"date\"]'));
                if (dates.length >= 2) {
                    const setVal = (el, val) => {
                        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                        setter.call(el, val);
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                        el.dispatchEvent(new Event('change', { bubbles: true }));
                    };
                    setVal(dates[0], '{$start}');
                    setVal(dates[1], '{$end}');
                }
            ");

            $browser->pause(350)
                ->script("
                    const kustomSpan = Array.from(document.querySelectorAll('span'))
                        .find(s => s.textContent && s.textContent.trim() === 'Kustom:');
                    const container = kustomSpan ? kustomSpan.parentElement : document;
                    const applyBtn = Array.from(container.querySelectorAll('button'))
                        .find(b => b.textContent && b.textContent.trim() === 'Terapkan');
                    if (applyBtn) applyBtn.click();
                ");

            $browser->waitForText('Tanggal akhir tidak boleh sebelum tanggal mulai.', 10);
        });
    }
}
