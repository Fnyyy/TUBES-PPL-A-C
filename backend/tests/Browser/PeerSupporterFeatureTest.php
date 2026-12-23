<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class PeerSupporterFeatureTest extends PbiCrudBrowserTestCase
{
    public function testAdminCanOpenPeerSupporterRegistrationForm(): void
    {
        $this->browse(function (Browser $browser) {
            $this->loginAsAdmin($browser);

            $browser->visit('http://localhost:3000/dashboard/peer-supporters')
                ->waitForText('Program Duta / Peer Supporter', 15)
                ->assertSee('Daftar Peer Supporter');

            $browser->script("const button=[...document.querySelectorAll('button')].find((item)=>item.innerText.includes('Tambah Peer Supporter')); if(!button) throw new Error('Peer Supporter create button not found'); button.click();");
            $browser->waitFor('input[type="checkbox"]', 10)
                ->assertPresent('input[placeholder="nama@email.com"]')
                ->assertSee('Simpan Data');
        });
    }
}
