<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class TestimonialCrudTest extends PbiCrudBrowserTestCase
{
    public function test_admin_can_create_read_update_and_delete_testimonial(): void
    {
        $alias = 'Dusk Story ' . uniqid();
        $updatedAlias = $alias . ' Updated';
        $this->browse(function (Browser $browser) use ($alias, $updatedAlias) {
            $this->loginAsAdmin($browser);
            $browser->press('Cerita Pemulihan')
                ->waitFor('#testimonial-create', 5);
            $this->clickById($browser, 'testimonial-create');
            $browser
                ->waitForText('Tambah Testimoni', 5)
                ->waitFor('#testimonial-alias', 5);
            $this->setControlledField($browser, '#testimonial-alias', $alias);
            $this->setControlledField($browser, '#testimonial-content', 'This Dusk test story describes a recovery journey and protects identity.', 'HTMLTextAreaElement');
            $this->clickById($browser, 'testimonial-submit');
            $browser->waitFor('section[role="alertdialog"]', 5);
            $this->clickById($browser, 'testimonial-publish-confirm');
            $browser
                ->waitForText($alias, 10)
                ->assertSee($alias);

            $this->clickRowAction($browser, $alias, 'Edit');
            $browser->waitFor('#testimonial-alias', 5);
            $this->setControlledField($browser, '#testimonial-alias', $updatedAlias);
            $this->setControlledField($browser, '#testimonial-content', 'Updated recovery story content for the automated browser test.', 'HTMLTextAreaElement');
            $this->clickById($browser, 'testimonial-submit');
            $browser->waitFor('section[role="alertdialog"]', 5);
            $this->clickById($browser, 'testimonial-publish-confirm');
            $browser->waitForText($updatedAlias, 10)
                ->assertSee($updatedAlias);

            $this->clickRowAction($browser, $updatedAlias, 'Hapus');
            $browser->waitFor('section[role="alertdialog"]', 5);
            $this->clickById($browser, 'testimonial-delete-confirm');
            $browser->waitUntilMissingText($updatedAlias, 10)
                ->assertDontSee($updatedAlias);
        });
    }
}
