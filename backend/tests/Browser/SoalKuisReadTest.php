<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class SoalKuisReadTest extends DuskTestCase
{
    public function testViewSoalKuisList(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->visit('http://localhost:3000/dashboard/soal-kuis')
                ->waitForText('Kelola Soal Kuis', 10)
                ->assertSee('Total Soal')
                ->assertSee('Soal Aktif');
        });
    }
}
