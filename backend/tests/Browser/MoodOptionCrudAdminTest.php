<?php

namespace Tests\Browser;

use App\Models\MoodOption;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * TC-16.2 (Positive): Admin melakukan CRUD opsi mood (Tambah, Edit, Nonaktifkan, Hapus).
 */
class MoodOptionCrudAdminTest extends DuskTestCase
{
    public function testAdminCanCreateEditToggleAndDeleteMoodOption(): void
    {
        $initialLabel = 'DuskMood_' . time();
        $updatedLabel = $initialLabel . '_Edit';

        try {
            $this->browse(function (Browser $browser) use ($initialLabel, $updatedLabel) {
                $browser->visit('http://localhost:3000/login')
                    ->waitFor('input[type="email"]', 10)
                    ->type('input[type="email"]', 'bk@sekolah.ac.id')
                    ->type('input[type="password"]', 'password')
                    ->press('Masuk ke Dashboard')
                    ->waitForLocation('/dashboard', 10)
                    ->visit('http://localhost:3000/dashboard/mood')
                    ->waitForText('Kelola Opsi Mood', 10)
                    ->waitFor('input[placeholder="Contoh: Sedih, Cemas, Baik..."]', 10)
                    ->pause(600);

                // CREATE
                $browser->script("
                    const input = document.querySelector('input[placeholder=\"Contoh: Sedih, Cemas, Baik...\"]');
                    if (input) {
                        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                        setter.call(input, " . json_encode($initialLabel) . ");
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                        input.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                ");

                $browser->pause(300)
                    ->script("
                        const btn = document.querySelector('form button[type=\"submit\"]');
                        if (btn) btn.click();
                    ");

                $browser->waitForText('berhasil ditambahkan', 10)
                    ->waitUntilMissingText('Memuat daftar...', 10)
                    ->waitForText($initialLabel, 10)
                    ->pause(300);

                // EDIT (pilih container baris terdalam agar tidak klik opsi lain)
                $browser->script("
                    const rows = Array.from(document.querySelectorAll('div'))
                        .filter(el => el.textContent && el.textContent.includes(" . json_encode($initialLabel) . ")
                            && Array.from(el.querySelectorAll('button')).some(b => b.textContent && b.textContent.trim() === 'Edit'));
                    const row = rows[rows.length - 1];
                    const editBtn = row ? Array.from(row.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'Edit') : null;
                    if (editBtn) editBtn.click();
                ");

                $browser->waitForText('Edit Opsi Mood', 10)
                    ->pause(300)
                    ->script("
                        const input = document.querySelector('input[placeholder=\"Contoh: Sedih, Cemas, Baik...\"]');
                        if (input) {
                            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                            setter.call(input, " . json_encode($updatedLabel) . ");
                            input.dispatchEvent(new Event('input', { bubbles: true }));
                            input.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    ");

                $browser->pause(300)
                    ->script("
                        const btn = document.querySelector('form button[type=\"submit\"]');
                        if (btn) btn.click();
                    ");

                $browser->waitForText('berhasil diperbarui', 10)
                    ->waitUntilMissingText('Memuat daftar...', 10)
                    ->waitForText($updatedLabel, 10)
                    ->pause(300);

                // NONAKTIFKAN
                $browser->script("
                    const rows = Array.from(document.querySelectorAll('div'))
                        .filter(el => el.textContent && el.textContent.includes(" . json_encode($updatedLabel) . ")
                            && Array.from(el.querySelectorAll('button')).some(b => b.textContent && b.textContent.trim() === 'Nonaktifkan'));
                    const row = rows[rows.length - 1];
                    const toggleBtn = row ? Array.from(row.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'Nonaktifkan') : null;
                    if (toggleBtn) toggleBtn.click();
                ");

                $browser->waitForText('dinonaktifkan', 10)
                    ->waitUntilMissingText('Memuat daftar...', 10)
                    ->waitForText('Aktifkan', 10)
                    ->pause(300);

                // HAPUS (ikuti pola SoalKuisDeleteTest: bypass native confirm() di headless Chrome)
                $browser->script("
                    window.confirm = () => true;
                    const rows = Array.from(document.querySelectorAll('div'))
                        .filter(el => el.textContent && el.textContent.includes(" . json_encode($updatedLabel) . ")
                            && Array.from(el.querySelectorAll('button')).some(b => b.textContent && b.textContent.trim() === 'Hapus'));
                    const row = rows[rows.length - 1];
                    const delBtn = row ? Array.from(row.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'Hapus') : null;
                    if (delBtn) delBtn.click();
                ");

                $browser->waitForText('berhasil dihapus', 10);
            });

            $this->assertDatabaseMissing('mood_options', ['label' => $initialLabel]);
            $this->assertDatabaseMissing('mood_options', ['label' => $updatedLabel]);
        } finally {
            MoodOption::whereIn('label', [$initialLabel, $updatedLabel])->delete();
        }
    }
}
