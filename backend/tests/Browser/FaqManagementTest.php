<?php

namespace Tests\Browser;

use App\Models\Faq;
use Facebook\WebDriver\Exception\TimeoutException;
use Illuminate\Support\Str;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * Pengujian browser untuk modul Manajemen FAQ (CRUD sederhana, sisi admin).
 *
 * Frontend (Next.js) dan backend (Laravel) harus sudah berjalan sebelum test dijalankan.
 * Test tidak memakai DatabaseMigrations; semua data uji diberi awalan "Dusk FAQ" lalu
 * dihapus otomatis di setUp dan tearDown, jadi data asli tidak tersentuh.
 */
class FaqManagementTest extends DuskTestCase
{
    private const FAQ_PREFIX    = 'Dusk FAQ';
    private const ADMIN_FAQ_PATH = '/dashboard/faq';

    private const SEL_QUESTION = 'input[placeholder="Contoh: Apakah identitas pelapor dirahasiakan?"]';
    private const SEL_ANSWER   = 'textarea[placeholder="Tuliskan jawaban yang jelas dan mudah dipahami..."]';
    private const SEL_SEARCH   = 'input[placeholder="Cari pertanyaan, jawaban, atau tag..."]';
    private const SEL_STATUS   = 'button[title="Klik untuk mengubah status"]';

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
     * TC-FAQ-01 — Menambah FAQ baru
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin
     * Hasil diharapkan: FAQ tersimpan (aktif) dan tampil di daftar
     */
    public function test_tc_faq_01_tambah_faq(): void
    {
        $question = $this->uniqueQuestion('Baru');

        $this->browse(function (Browser $browser) use ($question) {
            $this->openAdminFaqs($browser);
            $this->openFaqModal($browser)
                ->type(self::SEL_QUESTION, $question)
                ->type(self::SEL_ANSWER, 'Jawaban FAQ uji Dusk.')
                ->press('Simpan FAQ')
                ->waitForText('FAQ berhasil ditambahkan!', 10)
                ->waitUntilMissingText('Memuat daftar FAQ...', 15)
                ->pause(500);

            $this->searchAdminFaq($browser, $question)
                ->assertSee($question);

            $this->assertDatabaseHas('faqs', [
                'question'  => $question,
                'is_active' => true,
            ]);
        });
    }

    /**
     * TC-FAQ-02 — Penolakan form FAQ yang kosong
     * Jenis Pengujian : Negatif
     * Prakondisi      : Login sebagai Admin
     * Hasil diharapkan: Form tidak terkirim, tidak ada FAQ baru, dan tidak ada pesan sukses
     */
    public function test_tc_faq_02_form_faq_kosong_ditolak(): void
    {
        $before = Faq::count();

        $this->browse(function (Browser $browser) use ($before) {
            $this->openAdminFaqs($browser);
            $this->openFaqModal($browser)
                ->press('Simpan FAQ')   // field wajib diisi, ditahan validasi browser
                ->pause(500)
                ->assertPresent(self::SEL_QUESTION)   // modal masih terbuka
                ->assertDontSee('FAQ berhasil ditambahkan!');

            $this->assertSame($before, Faq::count());
        });
    }

    /**
     * TC-FAQ-03 — Mengubah pertanyaan FAQ
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin, FAQ sudah ada
     * Hasil diharapkan: Perubahan tersimpan dan tampil di daftar
     */
    public function test_tc_faq_03_ubah_faq(): void
    {
        $faq         = $this->createFaq('Ubah');
        $newQuestion = $this->uniqueQuestion('Diubah');

        $this->browse(function (Browser $browser) use ($faq, $newQuestion) {
            $this->openAdminFaqs($browser);
            $this->searchAdminFaq($browser, $faq->question)
                ->press('Edit')
                ->waitFor(self::SEL_QUESTION, 10)
                ->type(self::SEL_QUESTION, $newQuestion)
                ->press('Simpan Perubahan')
                ->waitForText('FAQ berhasil diperbarui!', 10)
                ->waitUntilMissingText('Memuat daftar FAQ...', 15)
                ->pause(500);

            $this->searchAdminFaq($browser, $newQuestion)
                ->assertSee($newQuestion);

            $this->assertDatabaseHas('faqs', [
                'id'       => $faq->id,
                'question' => $newQuestion,
            ]);
        });
    }

    /**
     * TC-FAQ-04 — Menghapus FAQ
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin, FAQ sudah ada
     * Hasil diharapkan: FAQ terhapus dari daftar dan basis data
     */
    public function test_tc_faq_04_hapus_faq(): void
    {
        $faq = $this->createFaq('Hapus');

        $this->browse(function (Browser $browser) use ($faq) {
            $this->openAdminFaqs($browser);
            $this->searchAdminFaq($browser, $faq->question)
                ->press('Hapus')
                ->waitForDialog(10)
                ->acceptDialog()
                ->waitForText('FAQ berhasil dihapus!', 10)
                ->assertDontSee($faq->question);

            $this->assertDatabaseMissing('faqs', ['id' => $faq->id]);
        });
    }

    /**
     * TC-FAQ-05 — Menonaktifkan FAQ dari tabel
     * Jenis Pengujian : Positif
     * Prakondisi      : Login sebagai Admin, FAQ aktif sudah ada
     * Hasil diharapkan: Status FAQ berubah menjadi nonaktif
     */
    public function test_tc_faq_05_nonaktifkan_faq(): void
    {
        $faq = $this->createFaq('Status');

        $this->browse(function (Browser $browser) use ($faq) {
            $this->openAdminFaqs($browser);
            $this->searchAdminFaq($browser, $faq->question)
                ->click(self::SEL_STATUS)
                ->waitForText('FAQ berhasil dinonaktifkan.', 10);

            $this->assertDatabaseHas('faqs', [
                'id'        => $faq->id,
                'is_active' => false,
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
     * Login, buka halaman admin FAQ, lalu tunggu daftarnya selesai dimuat
     * (tanda bahwa React sudah aktif dan siap menerima klik).
     */
    private function openAdminFaqs(Browser $browser): Browser
    {
        return $this->loginAsAdmin($browser)
            ->visit($this->frontend(self::ADMIN_FAQ_PATH))
            ->waitForText('Manajemen FAQ', 20)
            ->waitUntilMissingText('Memuat daftar FAQ...', 20)
            ->pause(1500);   // beri waktu React selesai aktif sebelum berinteraksi
    }

    /**
     * Klik "+ Tambah FAQ" dan ulangi bila klik pertama diabaikan (halaman belum aktif).
     */
    private function openFaqModal(Browser $browser): Browser
    {
        for ($i = 0; $i < 3; $i++) {
            $browser->press('+ Tambah FAQ');

            try {
                return $browser->waitFor(self::SEL_QUESTION, 4);
            } catch (TimeoutException $e) {
                $browser->pause(1000);
            }
        }

        return $browser->waitFor(self::SEL_QUESTION, 5);
    }

    /**
     * Cari FAQ di halaman admin dan tunggu sampai tabel hanya menyisakan satu baris,
     * supaya tombol Edit/Hapus/status yang ditekan pasti milik FAQ itu.
     */
    private function searchAdminFaq(Browser $browser, string $question): Browser
    {
        // Ketikan bisa diabaikan bila halaman belum aktif, jadi ulangi sampai tersaring
        for ($i = 0; $i < 3; $i++) {
            $browser->type(self::SEL_SEARCH, $question)->pause(700);

            $rows = $browser->script("return document.querySelectorAll('tbody tr').length")[0];

            if ($rows === 1) {
                return $browser;
            }
        }

        return $browser->waitUntil("document.querySelectorAll('tbody tr').length === 1", 10);
    }

    private function uniqueQuestion(string $suffix): string
    {
        return self::FAQ_PREFIX . ' ' . $suffix . ' ' . Str::random(6);
    }

    private function createFaq(string $suffix): Faq
    {
        return Faq::create([
            'question'   => $this->uniqueQuestion($suffix),
            'answer'     => 'Jawaban FAQ uji Dusk.',
            'sort_order' => 0,
            'is_active'  => true,
        ]);
    }

    private function cleanUpTestData(): void
    {
        Faq::where('question', 'like', self::FAQ_PREFIX . '%')
            ->get()
            ->each(function (Faq $faq) {
                if (method_exists($faq, 'tags')) {
                    $faq->tags()->detach();
                }

                $faq->delete();
            });
    }
}