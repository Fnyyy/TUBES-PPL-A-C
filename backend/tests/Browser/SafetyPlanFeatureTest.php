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

    public function testSafetyPlanRequiresAccessCodeBeforeOpening(): void
    {
        $this->browse(function (Browser $browser) {
            $this->clearBrowserState($browser);
            $browser->visit('http://localhost:3000/safety-plan')
                ->waitFor('input[placeholder="Masukkan kode akses"]', 15);

            $browser->script("const form=[...document.forms].find((item)=>item.querySelector('input[placeholder=\\\"Masukkan kode akses\\\"]')); if(!form) throw new Error('Access code form not found'); form.requestSubmit();");
            $browser->waitFor('[role="alert"]', 15)
                ->assertSee('Masukkan kode akses terlebih dahulu.');
        });
    }
}
