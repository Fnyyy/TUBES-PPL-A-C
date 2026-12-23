<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class ActivityLogFeatureTest extends PbiCrudBrowserTestCase
{
    public function testAdminCanViewAndFilterActivityLogs(): void
    {
        $this->browse(function (Browser $browser) {
            $this->loginAsAdmin($browser);

            $browser->visit('http://localhost:3000/dashboard/activity-logs')
                ->waitForText('Activity Logs', 15)
                ->assertSee('Export CSV')
                ->assertPresent('input[placeholder="Cari email pengguna..."]');

            $this->setControlledField(
                $browser,
                'input[placeholder="Cari email pengguna..."]',
                'unknown-user@example.test'
            );
            $browser->press('Terapkan filter')
                ->assertInputValue(
                    'input[placeholder="Cari email pengguna..."]',
                    'unknown-user@example.test'
                );
        });
    }
}
