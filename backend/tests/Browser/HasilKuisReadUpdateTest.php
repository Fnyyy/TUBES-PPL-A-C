<?php

namespace Tests\Browser;

use App\Models\HasilKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class HasilKuisReadUpdateTest extends DuskTestCase
{
    public function testReadStatistikAndUpdateKategori(): void
    {
        $hasil = HasilKuis::create([
            'skor_total'     => 3,
            'skor_maksimal'  => 3,
            'kategori_hasil' => HasilKuis::KATEGORI_INDIKASI,
            'tanggal'        => now(),
        ]);

        $this->browse(function (Browser $browser) use ($hasil) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->visit('http://localhost:3000/dashboard/hasil-kuis')
                ->waitForText('Statistik & Riwayat Kuis', 10)
                ->assertSee('Total Pengerjaan Kuis')
                ->waitForText('#' . $hasil->id, 10)
                ->pause(300)
                ->script("document.querySelector('tbody tr:first-child button').click();");

            $browser->waitForText('Koreksi Kategori Hasil', 10)
                ->select('select.form-select', HasilKuis::KATEGORI_KONFLIK)
                ->pause(200)
                ->script("Array.from(document.querySelectorAll('button[type=\"submit\"]')).find(b => b.textContent && b.textContent.includes('Simpan Koreksi')).click();");

            $browser->waitForText('Kategori hasil kuis berhasil diperbarui.', 10)
                ->assertSee('Kategori hasil kuis berhasil diperbarui.');
        });
    }
}
