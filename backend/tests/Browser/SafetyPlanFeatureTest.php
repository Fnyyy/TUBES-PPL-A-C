<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class SafetyPlanFeatureTest extends PbiCrudBrowserTestCase
{
    public function testSafetyPlanCreateAndAccessCodeFormsAreAvailable(): void
    {
        $this->browse(function (Browser $browser) {
            $this->clearBrowserState($browser);
            $browser->visit('http://localhost:3000/safety-plan')
                ->waitForText('Rencana Keamanan Pribadi', 15)
                ->assertSee('Buat Rencana Keamanan')
                ->assertPresent('input[placeholder="Masukkan kode akses"]')
                ->assertPresent('textarea#warning_signs')
                ->assertPresent('textarea#coping_strategies')
                ->assertPresent('textarea#trusted_people')
                ->assertPresent('textarea#safe_places');
        });
    }

}
