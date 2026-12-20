<?php

namespace Tests\Browser;

use App\Models\Tag;
use Facebook\WebDriver\Exception\TimeoutException;
use Illuminate\Support\Str;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * Pengujian browser untuk modul Manajemen Tag (CRUD sederhana, sisi admin).
 *
 * Frontend (Next.js) dan backend (Laravel) harus sudah berjalan sebelum test dijalankan.
 * Test tidak memakai DatabaseMigrations; semua data uji diberi awalan "Dusk Tag" lalu
 * dihapus otomatis di setUp dan tearDown, jadi data asli tidak tersentuh.
 */
class TagManagementTest extends DuskTestCase
{
    private const TAG_PREFIX = 'Dusk Tag';

    private const ADMIN_TAG_PATH = '/dashboard/tag-artikel-faq';

    private const SEL_NAME   = 'input[placeholder="Contoh: Kesehatan Mental"]';
    private const SEL_SEARCH = 'input[placeholder="Cari nama atau slug tag..."]';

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

    /**
     * TC-TAG-01 — Menambah tag baru
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin
     * Hasil diharapkan: Tag tersimpan (slug otomatis) dan tampil di daftar
     */
    public function test_tc_tag_01_tambah_tag(): void
    {
        $name = $this->uniqueName('Baru');
        $slug = Str::slug($name);

        $this->browse(function (Browser $browser) use ($name, $slug) {
            $this->openAdminTags($browser);
            $this->openTagModal($browser)
                ->type(self::SEL_NAME, $name)
                ->waitForText('Slug:', 5)
                ->press('Simpan Tag')
                ->waitForText('Tag berhasil ditambahkan!', 10)
                ->waitUntilMissingText('Memuat daftar tag...', 15);

            $this->searchAdminTag($browser, $name)
                ->assertSee($name)
                ->assertSee($slug);

            $this->assertDatabaseHas('tags', [
                'name' => $name,
                'slug' => $slug,
            ]);
        });
    }

    /**
     * TC-TAG-02 — Penolakan form tag yang tidak valid
     * Jenis Pengujian : Negatif
     * Prakondisi      : Login sebagai Admin
     * Hasil diharapkan: Tombol simpan nonaktif (nama kosong atau hanya simbol),
     *                   tidak ada tag baru, dan tidak ada pesan sukses
     */
    public function test_tc_tag_02_form_tag_tidak_valid_ditolak(): void
    {
        $before = Tag::count();

        $this->browse(function (Browser $browser) use ($before) {
            $this->openAdminTags($browser);
            $this->openTagModal($browser)
                ->assertButtonDisabled('Simpan Tag');   // nama kosong

            // Nama hanya simbol: slug kosong, tombol tetap nonaktif
            $browser->type(self::SEL_NAME, '@@@')
                ->pause(300)
                ->assertButtonDisabled('Simpan Tag')
                ->assertPresent(self::SEL_NAME)   // modal masih terbuka
                ->assertDontSee('Tag berhasil ditambahkan!');

            $this->assertSame($before, Tag::count());
        });
    }

    /**
     * TC-TAG-03 — Mengubah nama tag
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin, tag sudah ada
     * Hasil diharapkan: Perubahan tersimpan (slug ikut berubah) dan tampil di daftar
     */
    public function test_tc_tag_03_ubah_tag(): void
    {
        $tag     = $this->createTag('Ubah');
        $newName = $this->uniqueName('Diubah');

        $this->browse(function (Browser $browser) use ($tag, $newName) {
            $this->openAdminTags($browser);
            $this->searchAdminTag($browser, $tag->name)
                ->press('Edit')
                ->waitFor(self::SEL_NAME, 10)
                ->type(self::SEL_NAME, $newName)
                ->press('Simpan Perubahan')
                ->waitForText('Tag berhasil diperbarui!', 10)
                ->waitUntilMissingText('Memuat daftar tag...', 15)
                ->pause(500);

            $this->searchAdminTag($browser, $newName)
                ->assertSee($newName);

            $this->assertDatabaseHas('tags', [
                'id'   => $tag->id,
                'name' => $newName,
                'slug' => Str::slug($newName),
            ]);
        });
    }

    /**
     * TC-TAG-04 — Menghapus tag
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin, tag sudah ada
     * Hasil diharapkan: Tag terhapus dari daftar dan basis data
     */
    public function test_tc_tag_04_hapus_tag(): void
    {
        $tag = $this->createTag('Hapus');

        $this->browse(function (Browser $browser) use ($tag) {
            $this->openAdminTags($browser);
            $this->searchAdminTag($browser, $tag->name)
                ->press('Hapus')
                ->waitForDialog(10)
                ->acceptDialog()
                ->waitForText('Tag berhasil dihapus!', 10)
                ->assertDontSee($tag->name);

            $this->assertDatabaseMissing('tags', ['id' => $tag->id]);
        });
    }

    // ------------------------------------------------------------------
    // Helper
    // ------------------------------------------------------------------

    private function frontend(string $path = '/'): string
    {
        return rtrim(env('DUSK_FRONTEND_URL', 'http://localhost:3000'), '/') . $path;
    }

    /**
     * Penanda berhasil login: token tersimpan di localStorage.
     */
    private function loginAsAdmin(Browser $browser): Browser
    {
        return $browser
            ->visit($this->frontend('/login'))
            ->waitFor('input[type="email"]', 20)
            ->type('input[type="email"]', env('DUSK_ADMIN_EMAIL'))
            ->type('input[type="password"]', env('DUSK_ADMIN_PASSWORD'))
            ->press('Masuk')
            ->waitUntil("window.localStorage.getItem('youtheal_token') !== null", 20);
    }

    /**
     * Login, buka halaman admin tag, lalu tunggu daftarnya selesai dimuat
     * (tanda bahwa React sudah aktif dan siap menerima klik).
     */
    private function openAdminTags(Browser $browser): Browser
    {
        return $this->loginAsAdmin($browser)
            ->visit($this->frontend(self::ADMIN_TAG_PATH))
            ->waitForText('Manajemen Tag', 20)
            ->waitUntilMissingText('Memuat daftar tag...', 20)
            ->pause(1500);   // beri waktu React selesai aktif sebelum berinteraksi
    }

    /**
     * Klik "+ Tambah Tag" dan ulangi bila klik pertama diabaikan (halaman belum aktif).
     */
    private function openTagModal(Browser $browser): Browser
    {
        for ($i = 0; $i < 3; $i++) {
            $browser->press('+ Tambah Tag');

            try {
                return $browser->waitFor(self::SEL_NAME, 4);
            } catch (TimeoutException $e) {
                $browser->pause(1000);
            }
        }

        return $browser->waitFor(self::SEL_NAME, 5);
    }

    /**
     * Cari tag di halaman admin dan tunggu sampai tabel hanya menyisakan satu baris,
     * supaya tombol Edit/Hapus yang ditekan pasti milik tag itu.
     */
    private function searchAdminTag(Browser $browser, string $name): Browser
    {
        // Ketikan bisa diabaikan bila halaman belum aktif, jadi ulangi sampai tersaring
        for ($i = 0; $i < 3; $i++) {
            $browser->type(self::SEL_SEARCH, $name)->pause(700);

            $rows = $browser->script("return document.querySelectorAll('tbody tr').length")[0];

            if ($rows === 1) {
                return $browser;
            }
        }

        return $browser->waitUntil("document.querySelectorAll('tbody tr').length === 1", 10);
    }

    private function uniqueName(string $suffix): string
    {
        return self::TAG_PREFIX . ' ' . $suffix . ' ' . Str::random(6);
    }

    private function createTag(string $suffix): Tag
    {
        $name = $this->uniqueName($suffix);

        return Tag::create([
            'name' => $name,
            'slug' => Str::slug($name),
        ]);
    }

    private function cleanUpTestData(): void
    {
        Tag::where('name', 'like', self::TAG_PREFIX . '%')->delete();
    }
}