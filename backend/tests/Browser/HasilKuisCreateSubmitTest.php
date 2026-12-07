<?php

namespace Tests\Browser;

use App\Models\HasilKuis;
use App\Models\SoalKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class HasilKuisCreateSubmitTest extends DuskTestCase
{
    public function testSubmitQuizRecordsHasilKuis(): void
    {
        $totalQuestions = SoalKuis::aktif()->count();
        if ($totalQuestions === 0) {
            $totalQuestions = 3; // FALLBACK_QUIZ di beranda berisi 3 pertanyaan
        }

        $beforeCount = HasilKuis::count();

        $this->browse(function (Browser $browser) use ($totalQuestions) {
            $browser->visit('http://localhost:3000')
                ->waitForText('YouthHeal', 10)
                ->script("window.scrollTo(0, 950);");

            $browser->waitForText('DETEKSI DINI // EVALUASI', 10)
                ->pause(600);

            for ($i = 0; $i < $totalQuestions; $i++) {
                $browser->script("
                    const badge = Array.from(document.querySelectorAll('.tech-badge'))
                        .find(el => el.textContent && el.textContent.includes('DETEKSI DINI'));
                    const card = badge ? badge.closest('.spotlight-card') : null;
                    const btn = card ? card.querySelector('button.btn-pill-primary') : null;
                    if (btn) btn.click();
                ");
                $browser->pause(250);
            }

            $browser->waitForText('Ulangi Kuis', 10)
                ->pause(1200);
        });

        $this->assertGreaterThan($beforeCount, HasilKuis::count());
    }
}
