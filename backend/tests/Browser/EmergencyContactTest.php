<?php

namespace Tests\Browser;

use App\Models\EmergencyContact;
use Illuminate\Support\Str;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class EmergencyContactTest extends DuskTestCase
{
    private const CONTACT_PREFIX = 'Dusk Kontak';

    private const SEL_NAME = 'input[placeholder="Contoh: SAPA 129"]';
    private const SEL_PHONE = 'input[placeholder="Contoh: 129 atau 08111129129"]';
    private const SEL_HOURS = 'input[placeholder="Contoh: 24 Jam / Senin-Jumat"]';
    private const SEL_DESCRIPTION = 'input[placeholder="Catatan singkat layanan bantuan"]';
    private const SEL_SEARCH = 'input[placeholder="Cari kontak darurat..."]';

    protected function setUp(): void
    {
        parent::setUp();
        $this->cleanUpTestData();
    }

    protected function tearDown(): void
    {
        $this->cleanUpTestData();
        parent::tearDown();
    }

    private function cleanUpTestData(): void
    {
        EmergencyContact::where(
            'institution_name',
            'like',
            self::CONTACT_PREFIX . '%'
        )->delete();
    }

    private function loginAsAdmin(Browser $browser): Browser
    {
        return $browser
            ->visit('http://localhost:3000/login')
            ->waitFor('input[type="email"]', 20)
            ->type('input[type="email"]', env('DUSK_ADMIN_EMAIL'))
            ->type('input[type="password"]', env('DUSK_ADMIN_PASSWORD'))
            ->press('Masuk')
            ->waitUntil(
                "window.localStorage.getItem('youtheal_token') !== null",
                20
            );
    }

    private function openEmergencyContactPage(Browser $browser): Browser
    {
        $this->loginAsAdmin($browser)
            ->visit('http://localhost:3000/pbi-456')
            ->waitForText('Kategori, Tingkat Keparahan & Kontak Darurat', 20);

        // Pilih tab PBI-06 berdasarkan teks tombol.
        $browser->script("
            const button = [...document.querySelectorAll('button')]
                .find(b => b.innerText.includes('Kontak Darurat'));

            if (!button) {
                throw new Error('Tab PBI-06 tidak ditemukan');
            }

            button.click();
        ");

        // Tunggu sampai komponen PBI-06 benar-benar tampil.
        return $browser
            ->waitFor(self::SEL_SEARCH, 20)
            ->waitFor(self::SEL_NAME, 20)
            ->waitUntil(
                "document.body.innerText.includes('Memuat kontak darurat...') === false",
                20
            );
    }

    private function createTestContact(string $suffix = 'Data'): EmergencyContact
    {
        return EmergencyContact::create([
            'institution_name' => self::CONTACT_PREFIX . ' ' . $suffix . ' ' . Str::random(5),
            'phone_number' => '08' . random_int(100000000, 999999999),
            'description' => 'Data pengujian Dusk',
            'operational_hours' => '24 Jam',
            'sort_order' => 1,
            'is_active' => true,
        ]);
    }

    /**
     * TC-06-01
     * Menampilkan daftar kontak darurat.
     * Jenis: Positif
     */
    public function test_tc_06_01_menampilkan_daftar_kontak_darurat(): void
    {
        $contact = $this->createTestContact('Tampil');

        $this->browse(function (Browser $browser) use ($contact) {
            $this->openEmergencyContactPage($browser);

            $browser
                ->assertSee($contact->institution_name)
                ->assertSee($contact->phone_number)
                ->assertSee('Layanan')
                ->assertSee('Nomor')
                ->assertSee('Jam Layanan')
                ->assertSee('Status')
                ->assertSee('Aksi');
        });
    }

    /**
     * TC-06-02
     * Menambahkan kontak darurat.
     * Jenis: Positif
     */
    public function test_tc_06_02_menambahkan_kontak_darurat(): void
    {
        $name = self::CONTACT_PREFIX . ' Tambah ' . Str::random(8);
        $phone = '08' . random_int(100000000, 999999999);

        $this->browse(function (Browser $browser) use ($name, $phone) {
            $this->openEmergencyContactPage($browser);

            $browser
                ->type(self::SEL_NAME, $name)
                ->type(self::SEL_PHONE, $phone)
                ->clear(self::SEL_HOURS)
                ->type(self::SEL_HOURS, '24 Jam')
                ->type(
                    self::SEL_DESCRIPTION,
                    'Kontak darurat untuk pengujian tambah'
                )
                ->press('Tambah')
                ->waitForText('berhasil ditambahkan', 15)
                ->assertSee($name);
        });

        $this->assertDatabaseHas('emergency_contacts', [
            'institution_name' => $name,
            'phone_number' => EmergencyContact::normalizePhone($phone),
            'operational_hours' => '24 Jam',
        ]);
    }

    /**
     * TC-06-03
     * Validasi nama dan nomor kontak kosong.
     * Jenis: Negatif
     */
    public function test_tc_06_03_validasi_kontak_darurat_kosong(): void
    {
        $this->browse(function (Browser $browser) {
            $this->openEmergencyContactPage($browser);

            $browser
                ->press('Tambah')
                ->waitForText(
                    'Nama layanan dan nomor kontak darurat wajib diisi.',
                    10
                )
                ->assertSee(
                    'Nama layanan dan nomor kontak darurat wajib diisi.'
                );
        });

        $this->assertDatabaseMissing('emergency_contacts', [
            'institution_name' => self::CONTACT_PREFIX . ' Kosong',
        ]);
    }

    /**
     * TC-06-04
     * Mengedit kontak darurat.
     * Jenis: Positif
     */
    public function test_tc_06_04_mengedit_kontak_darurat(): void
    {
        $contact = $this->createTestContact('Edit');
        $newName = self::CONTACT_PREFIX . ' Hasil Edit ' . Str::random(5);

        $this->browse(function (Browser $browser) use ($contact, $newName) {
            $this->openEmergencyContactPage($browser);

            $browser->script("
                const rows = [...document.querySelectorAll('tbody tr')];
                const row = rows.find(r =>
                    r.innerText.includes(" . json_encode($contact->institution_name) . ")
                );

                if (!row) {
                    throw new Error('Baris kontak darurat tidak ditemukan');
                }

                const editButton = [...row.querySelectorAll('button')]
                    .find(b => b.innerText.trim() === 'Edit');

                if (!editButton) {
                    throw new Error('Tombol Edit tidak ditemukan');
                }

                editButton.click();
            ");

            $browser
                ->clear(self::SEL_NAME)
                ->type(self::SEL_NAME, $newName)
                ->press('Update')
                ->waitForText('berhasil diperbarui', 15)
                ->assertSee($newName);
        });

        $this->assertDatabaseHas('emergency_contacts', [
            'id' => $contact->id,
            'institution_name' => $newName,
        ]);
    }

    /**
     * TC-06-05
     * Mencari kontak darurat.
     * Jenis: Positif
     */
    public function test_tc_06_05_mencari_kontak_darurat(): void
    {
        $contact = $this->createTestContact('Cari');

        $this->browse(function (Browser $browser) use ($contact) {
            $this->openEmergencyContactPage($browser);

            $browser
                ->type(self::SEL_SEARCH, $contact->institution_name)
                ->assertSee($contact->institution_name)
                ->assertSee('Total: 1 kontak');
        });
    }

    /**
     * TC-06-06
     * Menghapus kontak darurat.
     * Jenis: Positif
     */
    public function test_tc_06_06_menghapus_kontak_darurat(): void
    {
        $contact = $this->createTestContact('Hapus');

        $this->browse(function (Browser $browser) use ($contact) {
            $this->openEmergencyContactPage($browser);

            $browser->assertSee($contact->institution_name);

            $browser->script("
                const rows = [...document.querySelectorAll('tbody tr')];
                const row = rows.find(r =>
                    r.innerText.includes(" . json_encode($contact->institution_name) . ")
                );

                if (!row) {
                    throw new Error('Baris kontak darurat tidak ditemukan');
                }

                const deleteButton = [...row.querySelectorAll('button')]
                    .find(b => b.innerText.trim() === 'Hapus');

                if (!deleteButton) {
                    throw new Error('Tombol Hapus tidak ditemukan');
                }

                deleteButton.click();
            ");

            $browser
                ->waitForText('berhasil dihapus', 15)
                ->waitUntil(
                    "!Array.from(document.querySelectorAll('tbody tr')).some(row => row.innerText.includes(" .
                    json_encode($contact->institution_name) . "))",
                    15
                );
        });

        $this->assertDatabaseMissing('emergency_contacts', [
            'id' => $contact->id,
        ]);
    }
}
