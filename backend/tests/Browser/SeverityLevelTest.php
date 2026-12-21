<?php

namespace Tests\Browser;

use App\Models\SeverityLevel;
use Illuminate\Support\Str;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class SeverityLevelTest extends DuskTestCase
{
    private const LEVEL_PREFIX = 'Dusk Level';

    private const SEL_NAME = 'input[placeholder="Contoh: Kritis / Tinggi"]';
    private const SEL_ORDER = 'input[type="number"]';
    private const SEL_DESCRIPTION = 'input[placeholder="Keterangan penanganan prioritas"]';
    private const SEL_SEARCH = 'input[placeholder="Cari tingkat keparahan..."]';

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
        SeverityLevel::where('name', 'like', self::LEVEL_PREFIX . '%')->delete();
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

    private function openSeverityPage(Browser $browser): Browser
    {
        $this->loginAsAdmin($browser)
            ->visit('http://localhost:3000/pbi-456')
            ->waitForText('Kategori, Tingkat Keparahan & Kontak Darurat', 20);

        $browser->script("
            const button = [...document.querySelectorAll('button')]
                .find(b => b.innerText.includes('Keparahan'));

            if (!button) {
                throw new Error('Tab PBI-05 tidak ditemukan');
            }

            button.click();
        ");

        return $browser
            ->waitForText('Manajemen Tingkat Keparahan / Skala Prioritas', 20)
            ->waitUntil(
                "document.body.innerText.includes('Memuat tingkat keparahan...') === false",
                20
            );
    }

    private function createTestLevel(string $suffix = 'Data'): SeverityLevel
    {
        return SeverityLevel::create([
            'name' => self::LEVEL_PREFIX . ' ' . $suffix . ' ' . Str::random(5),
            'level_order' => 1,
            'badge_color' => '#f59e0b',
            'description' => 'Data pengujian Dusk',
            'is_active' => true,
        ]);
    }

    /**
     * TC-05-01
     * Menampilkan daftar tingkat keparahan.
     * Jenis: Positif
     */
    public function test_tc_05_01_menampilkan_daftar_tingkat_keparahan(): void
    {
        $level = $this->createTestLevel('Tampil');

        $this->browse(function (Browser $browser) use ($level) {
            $this->openSeverityPage($browser);

            $browser
                ->assertSee($level->name)
                ->assertSee('Urutan')
                ->assertSee('Level')
                ->assertSee('Deskripsi')
                ->assertSee('Status')
                ->assertSee('Aksi');
        });
    }

    /**
     * TC-05-02
     * Menambahkan tingkat keparahan.
     * Jenis: Positif
     */
    public function test_tc_05_02_menambahkan_tingkat_keparahan(): void
    {
        $name = self::LEVEL_PREFIX . ' Tambah ' . Str::random(8);

        $this->browse(function (Browser $browser) use ($name) {
            $this->openSeverityPage($browser);

            $browser
                ->type(self::SEL_NAME, $name)
                ->clear(self::SEL_ORDER)
                ->type(self::SEL_ORDER, '2')
                ->type(
                    self::SEL_DESCRIPTION,
                    'Tingkat keparahan untuk pengujian tambah'
                )
                ->press('Tambah')
                ->waitForText('berhasil ditambahkan', 15)
                ->assertSee($name);
        });

        $this->assertDatabaseHas('severity_levels', [
            'name' => $name,
            'level_order' => 2,
        ]);
    }

    /**
     * TC-05-03
     * Validasi nama tingkat keparahan kosong.
     * Jenis: Negatif
     */
    public function test_tc_05_03_validasi_nama_tingkat_keparahan_kosong(): void
    {
        $this->browse(function (Browser $browser) {
            $this->openSeverityPage($browser);

            $browser
                ->press('Tambah')
                ->waitForText('Nama tingkat keparahan wajib diisi.', 10)
                ->assertSee('Nama tingkat keparahan wajib diisi.');
        });

        $this->assertDatabaseMissing('severity_levels', [
            'name' => self::LEVEL_PREFIX . ' Kosong',
        ]);
    }

    /**
     * TC-05-04
     * Mengedit tingkat keparahan.
     * Jenis: Positif
     */
    public function test_tc_05_04_mengedit_tingkat_keparahan(): void
    {
        $level = $this->createTestLevel('Edit');
        $newName = self::LEVEL_PREFIX . ' Hasil Edit ' . Str::random(5);

        $this->browse(function (Browser $browser) use ($level, $newName) {
            $this->openSeverityPage($browser);

            $browser->script("
                const rows = [...document.querySelectorAll('tbody tr')];
                const row = rows.find(r =>
                    r.innerText.includes(" . json_encode($level->name) . ")
                );

                if (!row) {
                    throw new Error('Baris tingkat keparahan tidak ditemukan');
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

        $this->assertDatabaseHas('severity_levels', [
            'id' => $level->id,
            'name' => $newName,
        ]);
    }

    /**
     * TC-05-05
     * Mencari tingkat keparahan.
     * Jenis: Positif
     */
    public function test_tc_05_05_mencari_tingkat_keparahan(): void
    {
        $level = $this->createTestLevel('Cari');

        $this->browse(function (Browser $browser) use ($level) {
            $this->openSeverityPage($browser);

            $browser
                ->type(self::SEL_SEARCH, $level->name)
                ->assertSee($level->name)
                ->assertSee('Total: 1 level');
        });
    }

    /**
     * TC-05-06
     * Menghapus tingkat keparahan.
     * Jenis: Positif
     */
    public function test_tc_05_06_menghapus_tingkat_keparahan(): void
    {
        $level = $this->createTestLevel('Hapus');

        $this->browse(function (Browser $browser) use ($level) {
            $this->openSeverityPage($browser);

            $browser->assertSee($level->name);

            $browser->script("
                const rows = [...document.querySelectorAll('tbody tr')];
                const row = rows.find(r =>
                    r.innerText.includes(" . json_encode($level->name) . ")
                );

                if (!row) {
                    throw new Error('Baris tingkat keparahan tidak ditemukan');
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
                    json_encode($level->name) . "))",
                    15
                );
        });

        $this->assertDatabaseMissing('severity_levels', [
            'id' => $level->id,
        ]);
    }
}
