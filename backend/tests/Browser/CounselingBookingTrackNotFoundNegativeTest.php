<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-18.2 (Negative): Pelacakan kode booking yang tidak terdaftar menampilkan pesan error.
 */
class CounselingBookingTrackNotFoundNegativeTest extends DuskTestCase
{
    public function testUnknownBookingCodeShowsNotFoundError(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/konseling')
                ->waitFor('#lookup-code', 10)
                ->type('#lookup-code', 'BK-ZZZZ99')
                ->press('Lacak')
                ->waitForText('Kode booking tidak ditemukan', 10);
        });
    }
}
