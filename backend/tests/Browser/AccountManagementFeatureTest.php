<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class AccountManagementFeatureTest extends PbiCrudBrowserTestCase
{
    public function testAdminCanOpenAccountCreationForm(): void
    {
        $this->browse(function (Browser $browser) {
            $this->loginAsAdmin($browser);

            $browser->visit('http://localhost:3000/dashboard/accounts')
                ->waitForText('Manajemen Akun', 15)
                ->assertSee('+ Tambah Akun');

            $browser->script("const button=[...document.querySelectorAll('button')].find((item)=>item.innerText.includes('Tambah Akun')); if(!button) throw new Error('Account create button not found'); button.click();");
            $browser->waitFor('input[placeholder="nama@email.com"]', 10)
                ->assertPresent('select')
                ->assertSee('Simpan Akun');
        });
    }
}
