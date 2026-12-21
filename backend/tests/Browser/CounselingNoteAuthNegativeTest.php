<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-17.1 (Negative): Pengguna tanpa login diarahkan ke /login saat membuka /dashboard/catatan-konseling.
 */
class CounselingNoteAuthNegativeTest extends DuskTestCase
{
    public function testUnauthenticatedUserIsRedirectedToLogin(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000')
                ->script("localStorage.removeItem('youtheal_token'); localStorage.removeItem('youtheal_user');");

            $browser->visit('http://localhost:3000/dashboard/catatan-konseling')
                ->waitForLocation('/login', 10)
                ->assertSee('Portal Konselor');
        });
    }
}
