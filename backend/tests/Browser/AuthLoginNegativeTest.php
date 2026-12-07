<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class AuthLoginNegativeTest extends DuskTestCase
{
    public function testLoginWithInvalidCredentialsFails(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password-salah-123')
                ->press('Masuk ke Dashboard')
                ->waitForText('Email atau password salah.', 10)
                ->assertSee('Email atau password salah.')
                ->assertPathIs('/login');
        });
    }
}
