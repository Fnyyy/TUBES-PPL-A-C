<?php

namespace Tests\Browser;

use App\Models\Category;
use Illuminate\Support\Str;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class CategoryManagementTest extends DuskTestCase
{
    private const CATEGORY_PREFIX = 'Dusk Kategori';

    private const SEL_NAME = 'input[placeholder="Contoh: Cyberbullying"]';
    private const SEL_DESCRIPTION = 'input[placeholder="Penjelasan kategori perundungan"]';
    private const SEL_SEARCH = 'input[placeholder="Cari kategori..."]';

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
        Category::where('name', 'like', self::CATEGORY_PREFIX . '%')->delete();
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

    private function openCategoryPage(Browser $browser): Browser
    {
        return $this->loginAsAdmin($browser)
            ->visit('http://localhost:3000/pbi-456')
            ->waitForText('Kategori, Tingkat Keparahan & Kontak Darurat', 20)
            ->press('PBI-04 · Kategori')
            ->waitForText('PBI-04 · Manajemen Kategori Perundungan', 20)
            ->waitUntil(
                "document.body.innerText.includes('Memuat data kategori') === false",
                20
            );
    }

    private function createTestCategory(string $suffix = 'Data'): Category
    {
        return Category::create([
            'name' => self::CATEGORY_PREFIX . ' ' . $suffix,
            'slug' => Str::slug(self::CATEGORY_PREFIX . ' ' . $suffix)
                . '-' . Str::random(5),
            'description' => 'Data pengujian Dusk',
            'is_active' => true,
        ]);
    }

    /**
     * TC-04-01
     * Menampilkan daftar kategori perundungan.
     * Jenis: Positif
     */
    public function test_tc_04_01_menampilkan_daftar_kategori(): void
    {
        $category = $this->createTestCategory('Tampil');

        $this->browse(function (Browser $browser) use ($category) {
            $this->openCategoryPage($browser);

            $browser
                ->assertSee($category->name)
                ->assertSee('Nama')
                ->assertSee('Deskripsi')
                ->assertSee('Status')
                ->assertSee('Aksi');
        });
    }

    /**
     * TC-04-02
     * Menambahkan kategori baru.
     * Jenis: Positif
     */
    public function test_tc_04_02_menambahkan_kategori(): void
    {
        $name = self::CATEGORY_PREFIX . ' Tambah ' . Str::random(8);

        $this->browse(function (Browser $browser) use ($name) {
            $this->openCategoryPage($browser);

            $browser
                ->type(self::SEL_NAME, $name)
                ->type(self::SEL_DESCRIPTION, 'Kategori untuk pengujian tambah')
                ->press('Tambah')
                ->waitForText('berhasil ditambahkan', 15)
                ->assertSee($name);
        });

        $this->assertDatabaseHas('categories', [
            'name' => $name,
        ]);
    }

    /**
     * TC-04-03
     * Menambahkan kategori tanpa nama.
     * Jenis: Negatif
     */
    public function test_tc_04_03_validasi_nama_kategori_kosong(): void
    {
        $this->browse(function (Browser $browser) {
            $this->openCategoryPage($browser);

            $browser
                ->press('Tambah')
                ->waitForText('Nama kategori wajib diisi.', 10)
                ->assertSee('Nama kategori wajib diisi.');
        });

        $this->assertDatabaseMissing('categories', [
            'name' => self::CATEGORY_PREFIX . ' Kosong',
        ]);
    }

    /**
     * TC-04-04
     * Mengedit kategori.
     * Jenis: Positif
     */
    public function test_tc_04_04_mengedit_kategori(): void
    {
        $category = $this->createTestCategory('Edit');
        $newName = self::CATEGORY_PREFIX . ' Hasil Edit';

        $this->browse(function (Browser $browser) use ($category, $newName) {
            $this->openCategoryPage($browser);

            $browser
                ->with('tr', function (Browser $row) {
                    $row->press('Edit');
                })
                ->clear(self::SEL_NAME)
                ->type(self::SEL_NAME, $newName)
                ->press('Update')
                ->waitForText('berhasil diperbarui', 15)
                ->assertSee($newName);
        });

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'name' => $newName,
        ]);
    }

    /**
     * TC-04-05
     * Mencari kategori.
     * Jenis: Positif
     */
    public function test_tc_04_05_mencari_kategori(): void
    {
        $category = $this->createTestCategory('Cari');

        $this->browse(function (Browser $browser) use ($category) {
            $this->openCategoryPage($browser);

            $browser
                ->type(self::SEL_SEARCH, $category->name)
                ->assertSee($category->name)
                ->assertSee('Total: 1 kategori');
        });
    }

    /**
     * TC-04-06
     * Menonaktifkan kategori.
     * Jenis: Positif
     */
    public function test_tc_04_06_menonaktifkan_kategori(): void
    {
        $category = $this->createTestCategory('Nonaktif');

        $this->browse(function (Browser $browser) use ($category) {
            $this->openCategoryPage($browser);

            $browser
                ->with('tr', function (Browser $row) {
                    $row->press('Nonaktifkan');
                })
                ->waitForText('diubah menjadi Nonaktif', 15)
                ->assertSee('Nonaktif');
        });

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'is_active' => false,
        ]);
    }

    /**
     * TC-04-07
     * Mengaktifkan kategori.
     * Jenis: Positif
     */
    public function test_tc_04_07_mengaktifkan_kategori(): void
    {
        $category = $this->createTestCategory('Aktifkan');
        $category->update(['is_active' => false]);

        $this->browse(function (Browser $browser) use ($category) {
            $this->openCategoryPage($browser);

            $browser
                ->with('tr', function (Browser $row) {
                    $row->press('Aktifkan');
                })
                ->waitForText('diubah menjadi Aktif', 15)
                ->assertSee('Aktif');
        });

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'is_active' => true,
        ]);
    }

    /**
     * TC-04-08
     * Menghapus kategori.
     * Jenis: Positif
     */
    public function test_tc_04_08_menghapus_kategori(): void
{
    $category = $this->createTestCategory('Hapus');

    $this->browse(function (Browser $browser) use ($category) {
        $this->openCategoryPage($browser);

        $browser->assertSee($category->name);

        $browser->script("
            const rows = [...document.querySelectorAll('tbody tr')];
            const row = rows.find(r => r.innerText.includes(" . json_encode($category->name) . "));
            if (!row) throw new Error('Baris kategori tidak ditemukan');

            const buttons = [...row.querySelectorAll('button')];
            const deleteButton = buttons.find(b => b.innerText.trim() === 'Hapus');
            if (!deleteButton) throw new Error('Tombol Hapus tidak ditemukan');

            deleteButton.click();
        ");

        $browser
    ->waitForText('berhasil dihapus', 15)
    ->assertScript(
        "return [...document.querySelectorAll('tbody tr')].some(row => row.innerText.includes(" . json_encode($category->name) . "))",
        false
    );
    });

    $this->assertDatabaseMissing('categories', [
        'id' => $category->id,
    ]);
}
}
