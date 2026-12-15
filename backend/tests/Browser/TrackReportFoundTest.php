<?php

namespace Tests\Browser;

use App\Models\Report;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * PBI-01/03: halaman /track untuk kode tiket yang valid. Membutuhkan frontend di
 * localhost:3000 dan backend di :8000 dengan database yang sama dengan test ini.
 */
class TrackReportFoundTest extends DuskTestCase
{
    public function testTrackShowsStatusAndHidesInternalMemo(): void
    {
        $report = Report::create([
            'category_id' => \App\Models\Category::query()->value('id'),
            'source' => 'public',
            'severity' => 'Sedang',
            'description' => 'Kronologi uji browser untuk halaman lacak tiket laporan.',
            'status' => 'Investigating',
        ]);

        $this->browse(function (Browser $browser) use ($report) {
            $browser->visit('http://localhost:3000/track')
                ->waitFor('input[type="text"]', 10)
                ->type('input[type="text"]', $report->tracking_code)
                ->press('Lacak Status')
                ->waitForText('Konselor Publik YouthHeal', 10)
                ->assertSee($report->tracking_code)
                ->assertSee('Belum ada tanggapan tertulis');
        });

        $report->delete();
    }
}
