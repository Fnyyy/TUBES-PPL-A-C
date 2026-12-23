<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class RolePermissionFeatureTest extends PbiCrudBrowserTestCase
{
    public function testAdminCanSelectRoleAndViewPermissionControls(): void
    {
        $this->browse(function (Browser $browser) {
            $this->loginAsAdmin($browser);

            $browser->visit('http://localhost:3000/dashboard/roles')
                ->waitForText('Manajemen Role', 15)
                ->waitFor('button.role-card', 15)
                ->click('button.role-card')
                ->waitFor('.permission-panel', 10)
                ->assertPresent('input[type="checkbox"]')
                ->assertSee('Simpan Perubahan');
        });
    }
}
