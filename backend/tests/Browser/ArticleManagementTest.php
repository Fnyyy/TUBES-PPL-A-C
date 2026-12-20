<?php

namespace Tests\Browser;

use App\Models\Article;
use App\Models\Tag;
use Illuminate\Support\Str;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * Pengujian browser untuk modul Artikel Edukasi (PBI-10) beserta integrasi tag (KAN-8).
 *
 * Frontend (Next.js) dan backend (Laravel) harus sudah berjalan sebelum test dijalankan.
 * Test tidak memakai DatabaseMigrations; semua data uji diberi awalan "Dusk" lalu dihapus
 * otomatis di setUp dan tearDown, jadi data asli tidak tersentuh.
 *
 * Catatan stabilitas: halaman Next.js tampil dulu sebagai HTML sebelum React aktif (hydration).
 * Klik atau ketikan sebelum itu diabaikan, jadi setiap test menunggu sampai tulisan
 * "Memuat ..." hilang (tanda data sudah diambil, artinya halaman sudah aktif) sebelum berinteraksi.
 */
class ArticleManagementTest extends DuskTestCase
{
    private const TITLE_PREFIX = 'Dusk Artikel';
    private const TAG_PREFIX   = 'Dusk Tag';

    private const SEL_TITLE   = 'input[placeholder="Masukkan judul artikel"]';
    private const SEL_EXCERPT = 'textarea[placeholder="Tuliskan ringkasan singkat artikel..."]';
    private const SEL_CONTENT = 'textarea[placeholder="Tuliskan isi artikel edukasi..."]';
    private const SEL_SEARCH_ADMIN  = 'input[placeholder="Cari judul artikel..."]';
    private const SEL_SEARCH_PUBLIC = 'input[placeholder="Cari judul atau ringkasan artikel..."]';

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
     * TC-10-01 — Publikasi artikel edukasi dan pratinjau ringkasan di beranda & dashboard
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin
     * Hasil diharapkan: Artikel (beserta tag) muncul di seksi edukasi beranda
     *                   dan kartu overview Artikel Edukasi di dashboard
     */
    public function test_tc_10_01_publikasi_artikel_tampil_di_beranda_dan_dashboard(): void
    {
        $tag   = $this->createTag('A');
        $title = $this->uniqueTitle('Publikasi');

        $this->browse(function (Browser $browser) use ($tag, $title) {
            $this->openAdminArticles($browser)
                ->press('+ Tambah Artikel')
                ->waitFor(self::SEL_TITLE, 10)
                ->type(self::SEL_TITLE, $title)
                ->type(self::SEL_EXCERPT, 'Ringkasan artikel uji Dusk.')
                ->type(self::SEL_CONTENT, 'Isi artikel edukasi untuk pengujian Dusk.')
                ->press($tag->name)
                ->press('Simpan Artikel')
                ->waitForText('Artikel berhasil ditambahkan!', 10)
                ->waitForText($title, 15);   // daftar dimuat ulang setelah pesan sukses

            // State basis data: artikel tersimpan dan tag tertaut
            $this->assertDatabaseHas('articles', ['title' => $title]);

            $article = Article::where('title', $title)->firstOrFail();

            $this->assertDatabaseHas('taggables', [
                'tag_id'        => $tag->id,
                'taggable_id'   => $article->id,
                'taggable_type' => Article::class,
            ]);

            // Beranda: artikel terbaru tampil beserta chip tag-nya
            $browser->visit($this->frontend('/'))
                ->scrollIntoView('#artikel')
                ->waitForText($title, 15)
                ->assertSee($tag->name);

            // Dashboard: kartu overview Artikel Edukasi
            // TODO: sesuaikan rute dan isi kartu overview (misalnya jumlah artikel)
            $browser->visit($this->frontend('/dashboard'))
                ->waitForText('Artikel Edukasi', 15)
                ->assertSee('Artikel Edukasi');
        });
    }

    /**
     * TC-10-02 — Penolakan form artikel yang kosong
     * Jenis Pengujian : Negatif
     * Prakondisi      : Login sebagai Admin
     * Hasil diharapkan: Form tidak terkirim, tidak ada artikel baru, dan tidak ada pesan sukses
     */
    public function test_tc_10_02_form_artikel_kosong_ditolak(): void
    {
        $before = Article::count();

        $this->browse(function (Browser $browser) use ($before) {
            $this->openAdminArticles($browser)
                ->press('+ Tambah Artikel')
                ->waitFor(self::SEL_TITLE, 10)
                ->press('Simpan Artikel')   // field wajib diisi, ditahan validasi browser
                ->pause(500)
                ->assertPresent(self::SEL_TITLE)   // modal masih terbuka
                ->assertDontSee('Artikel berhasil ditambahkan!');

            $this->assertSame($before, Article::count());
        });
    }

    /**
     * TC-10-03 — Mengubah judul artikel
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin, artikel sudah ada
     * Hasil diharapkan: Perubahan tersimpan dan tampil di daftar
     */
    public function test_tc_10_03_ubah_artikel(): void
    {
        $article  = $this->createArticle('Ubah');
        $newTitle = $this->uniqueTitle('Diubah');

        $this->browse(function (Browser $browser) use ($article, $newTitle) {
            $this->openAdminArticles($browser);
            $this->searchAdminArticle($browser, $article->title)
                ->press('Edit')
                ->waitFor(self::SEL_TITLE, 10)
                ->type(self::SEL_TITLE, $newTitle)
                ->press('Simpan Perubahan')
                ->waitForText('Artikel berhasil diperbarui!', 10)
                ->pause(500)
                ->type(self::SEL_SEARCH_ADMIN, $newTitle)   // type() memanggil clear + sendKeys
                ->waitForText($newTitle, 15);

            $this->assertDatabaseHas('articles', [
                'id'    => $article->id,
                'title' => $newTitle,
            ]);
        });
    }

    /**
     * TC-10-04 — Menghapus artikel
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin, artikel (dengan tag) sudah ada
     * Hasil diharapkan: Artikel dan relasi tag-nya terhapus
     */
    public function test_tc_10_04_hapus_artikel(): void
    {
        $tag     = $this->createTag('B');
        $article = $this->createArticle('Hapus', [$tag]);

        $this->browse(function (Browser $browser) use ($article) {
            $this->openAdminArticles($browser);
            $this->searchAdminArticle($browser, $article->title)
                ->press('Hapus')
                ->waitForDialog(10)
                ->acceptDialog()
                ->waitForText('Artikel berhasil dihapus!', 10)
                ->assertDontSee($article->title);

            $this->assertDatabaseMissing('articles', ['id' => $article->id]);
            $this->assertDatabaseMissing('taggables', [
                'taggable_id'   => $article->id,
                'taggable_type' => Article::class,
            ]);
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
     * TODO: sesuaikan selector dengan halaman login yang sebenarnya.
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
     * Login, buka halaman admin artikel, lalu tunggu daftarnya selesai dimuat
     * (tanda bahwa React sudah aktif dan siap menerima klik).
     */
    private function openAdminArticles(Browser $browser): Browser
    {
        return $this->loginAsAdmin($browser)
            ->visit($this->frontend('/dashboard/artikel'))
            ->waitForText('Manajemen Artikel', 20)
            ->waitUntilMissingText('Memuat daftar artikel...', 20);
    }

    /**
     * Cari artikel di halaman admin dan tunggu sampai tabel hanya menyisakan satu baris,
     * supaya tombol Edit/Hapus yang ditekan pasti milik artikel itu.
     */
    private function searchAdminArticle(Browser $browser, string $title): Browser
    {
        return $browser
            ->type(self::SEL_SEARCH_ADMIN, $title)
            ->waitUntil("document.querySelectorAll('tbody tr').length === 1", 10);
    }

    private function uniqueTitle(string $suffix): string
    {
        return self::TITLE_PREFIX . ' ' . $suffix . ' ' . Str::random(6);
    }

    private function createTag(string $suffix): Tag
    {
        $name = self::TAG_PREFIX . ' ' . $suffix . ' ' . Str::random(4);

        return Tag::create([
            'name' => $name,
            'slug' => Str::slug($name),
        ]);
    }

    /**
     * @param  Tag[]  $tags
     */
    private function createArticle(string $suffix, array $tags = []): Article
    {
        $article = Article::create([
            'title'   => $this->uniqueTitle($suffix),
            'excerpt' => 'Ringkasan artikel uji Dusk.',
            'content' => 'Isi artikel uji Dusk.',
        ]);

        if ($tags) {
            $article->tags()->sync(collect($tags)->pluck('id')->all());
        }

        return $article;
    }

    private function cleanUpTestData(): void
    {
        Article::where('title', 'like', self::TITLE_PREFIX . '%')
            ->get()
            ->each(function (Article $article) {
                $article->tags()->detach();
                $article->delete();
            });

        // Relasi taggables ikut terhapus lewat cascade pada tabel pivot
        Tag::where('name', 'like', self::TAG_PREFIX . '%')->delete();
    }
}