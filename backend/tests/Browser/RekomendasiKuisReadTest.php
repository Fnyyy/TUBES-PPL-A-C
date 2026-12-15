<?php

namespace Tests\Browser;

use App\Models\HasilKuis;
use App\Models\RekomendasiKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class RekomendasiKuisReadTest extends DuskTestCase
{
    public function testReadRekomendasiKuisListAndHomepage(): void
    {
        RekomendasiKuis::firstOrCreate(
            ['hasil' => HasilKuis::KATEGORI_INDIKASI],
            [
                'judul'     => '⚠ Indikasi Kuat Perundungan',
                'pesan'     => 'Pola kejadian menunjukkan tanda perundungan terstruktur.',
                'cta_label' => 'Buat Laporan Sekarang',
                'cta_url'   => '/report',
                'status'    => 'aktif',
            ]
        );

        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->visit('http://localhost:3000/dashboard/rekomendasi-kuis')
                ->waitForText('Pesan Rekomendasi Hasil Kuis', 10)
                ->waitForText('Total Pesan', 10)
                ->waitForText(HasilKuis::KATEGORI_INDIKASI, 10);
        });
    }
}
