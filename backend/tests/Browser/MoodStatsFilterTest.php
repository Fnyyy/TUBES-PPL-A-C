<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-16.3 (Positive): Staf BK melihat widget statistik agregat mood & mengganti filter rentang waktu.
 */
class MoodStatsFilterTest extends DuskTestCase
{
    public function testStaffCanFilterMoodStatisticsRange(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->waitForText('Pemantauan Kondisi Emosional Siswa', 10)
                ->press('30 Hari')
                ->pause(600)
                ->press('Semua')
                ->pause(600)
                ->press('7 Hari')
                ->pause(600)
                ->assertSee('Pemantauan Kondisi Emosional Siswa');
        });
    }
}
