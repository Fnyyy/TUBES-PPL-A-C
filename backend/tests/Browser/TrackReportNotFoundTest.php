<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class TrackReportNotFoundTest extends DuskTestCase
{
    public function testTrackReportWithInvalidCodeShowsNotFound(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/track')
                ->waitFor('input[type="text"]', 10)
                ->type('input[type="text"]', 'ZZZZZZ')
                ->press('Lacak Status')
                ->waitForText('Laporan Tidak Ditemukan', 10)
                ->assertSee('Laporan Tidak Ditemukan');
        });
    }
}
