<?php

namespace Tests\Browser;

use App\Models\MoodLog;
use App\Models\MoodOption;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-16.1 (Positive): Siswa mengklik mood di beranda tanpa login dan sistem mencatat log anonim.
 */
class MoodTrackerCreateLogTest extends DuskTestCase
{
    public function testStudentCanClickMoodAndRecordAnonymousLog(): void
    {
        $option = MoodOption::firstOrCreate(
            ['label' => 'Sedih'],
            ['emoji' => '😢', 'color' => '#3b82f6', 'is_active' => true, 'sort_order' => 1]
        );
        if (! $option->is_active) {
            $option->update(['is_active' => true]);
        }

        $beforeCount = MoodLog::where('mood_option_id', $option->id)->count();

        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000')
                ->waitForText('YouthHeal', 10)
                ->pause(1200)
                ->script("window.scrollTo({ top: 950, behavior: 'instant' });");

            $browser->pause(800)
                ->script("
                    const btn = Array.from(document.querySelectorAll('button'))
                        .find(el => el.textContent && el.textContent.includes('Sedih'));
                    if (btn) {
                        btn.scrollIntoView({ behavior: 'instant', block: 'center' });
                    }
                ");

            $browser->waitForText('Sedih', 10)
                ->pause(500)
                ->script("
                    const btn = Array.from(document.querySelectorAll('button'))
                        .find(el => el.textContent && el.textContent.includes('Sedih'));
                    if (btn) btn.click();
                ");

            $browser->waitForText('Jadwalkan Sesi Konseling', 10)
                ->pause(1500);
        });

        // Tunggu hingga request POST /api/mood-logs benar-benar selesai tersimpan di DB (maks 5 detik)
        $afterCount = $beforeCount;
        for ($i = 0; $i < 20; $i++) {
            $afterCount = MoodLog::where('mood_option_id', $option->id)->count();
            if ($afterCount > $beforeCount) {
                break;
            }
            usleep(250000);
        }

        $this->assertGreaterThan($beforeCount, $afterCount);

        // Bersihkan log terbaru yang dibuat oleh test
        MoodLog::where('mood_option_id', $option->id)->latest('id')->first()?->delete();
    }
}
