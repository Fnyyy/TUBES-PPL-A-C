<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;

class AnnouncementCrudTest extends PbiCrudBrowserTestCase
{
    public function test_admin_can_create_read_update_and_delete_announcement(): void
    {
        $title = 'Dusk Announcement ' . uniqid();
        $updatedTitle = $title . ' Updated';
        $this->browse(function (Browser $browser) use ($title, $updatedTitle) {
            $this->loginAsAdmin($browser);
            $browser->press('Pengumuman & Mitra')
                ->waitFor('#announcement-create', 5)
                ->pause(500);
            $this->clickById($browser, 'announcement-create');
            $browser->waitForText('Buat Pengumuman Publik & Mitra', 5)
                ->waitFor('#announcement-title', 5)
                ->select('select.form-select', 'umum');
            $this->setControlledField($browser, '#announcement-title', $title);
            $this->setControlledField($browser, '#announcement-content', 'Dusk CRUD announcement content.', 'HTMLTextAreaElement');
            $browser->assertInputValue('#announcement-title', $title)
                ->assertInputValue('#announcement-content', 'Dusk CRUD announcement content.');
            $this->clickById($browser, 'announcement-submit');
            $browser->waitForText($title, 10)
                ->assertSee($title);

            $this->clickRowAction($browser, $title, 'Edit');
            $browser->waitForText('Edit Pengumuman Publik & Mitra', 5);
            $this->setControlledField($browser, '#announcement-title', $updatedTitle);
            $this->clickById($browser, 'announcement-submit');
            $browser->waitForText($updatedTitle, 10)
                ->assertSee($updatedTitle);

            $this->clickRowAction($browser, $updatedTitle, 'Hapus');
            $browser->waitForText('Hapus Pengumuman?', 5);
            $this->clickById($browser, 'announcement-delete-confirm');
            $browser->waitUntilMissingText($updatedTitle, 10)
                ->assertDontSee($updatedTitle);
        });
    }
}
