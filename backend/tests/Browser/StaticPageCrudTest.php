<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class StaticPageCrudTest extends PbiCrudBrowserTestCase
{
    public function test_admin_can_create_read_update_and_delete_static_page(): void
    {
        $title = 'Dusk Static Page ' . uniqid();
        $updatedTitle = $title . ' Updated';
        $slug = strtolower(str_replace(' ', '-', $title));

        $this->browse(function (Browser $browser) use ($title, $updatedTitle, $slug) {
            $this->loginAsAdmin($browser);
            $browser->press('Halaman Statis')
                ->waitFor('#static-page-create', 5);
            $this->clickById($browser, 'static-page-create');
            $browser->waitFor('#static-page-title', 5);
            $this->setControlledField($browser, '#static-page-title', $title);
            $this->setControlledField($browser, '#static-page-slug', $slug);
            $this->setContentEditable($browser, '[contenteditable="true"]', 'Dusk static page content for CRUD verification.');
            $this->clickById($browser, 'static-page-submit');
            $browser->waitForText($title, 10)
                ->assertSee($title);

            $this->clickRowAction($browser, $title, 'Edit');
            $browser->waitFor('#static-page-title', 5);
            $this->setControlledField($browser, '#static-page-title', $updatedTitle);
            $this->clickById($browser, 'static-page-submit');
            $browser->waitForText($updatedTitle, 10)
                ->assertSee($updatedTitle);

            $this->clickRowAction($browser, $updatedTitle, 'Hapus');
            $browser->waitFor('section[role="alertdialog"]', 5);
            $this->clickById($browser, 'static-page-delete-confirm');
            $browser->waitUntilMissingText($updatedTitle, 10)
                ->assertDontSee($updatedTitle);
        });
    }
}
