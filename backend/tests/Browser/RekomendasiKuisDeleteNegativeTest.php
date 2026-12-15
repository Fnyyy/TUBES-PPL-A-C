<?php

namespace Tests\Browser;

use App\Models\HasilKuis;
use App\Models\RekomendasiKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class RekomendasiKuisDeleteNegativeTest extends DuskTestCase
{
    public function testDeleteLastActiveRekomendasiFails(): void
    {
        // Pastikan hanya ada tepat 1 pesan aktif untuk KATEGORI_INDIKASI
        $allIndikasi = RekomendasiKuis::aktif()->where('hasil', HasilKuis::KATEGORI_INDIKASI)->get();
        if ($allIndikasi->isEmpty()) {
            RekomendasiKuis::create([
                'hasil'     => HasilKuis::KATEGORI_INDIKASI,
                'judul'     => '⚠ Indikasi Kuat Perundungan',
                'pesan'     => 'Pesan rekomendasi minimal satu aktif.',
                'cta_label' => 'Buat Laporan Sekarang',
                'cta_url'   => '/report',
                'status'    => 'aktif',
            ]);
        } elseif ($allIndikasi->count() > 1) {
            $allIndikasi->slice(1)->each(fn (RekomendasiKuis $item) => $item->update(['status' => 'nonaktif']));
        }

        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 20)
                ->visit('http://localhost:3000/dashboard/rekomendasi-kuis')
                ->waitForText('Pesan Rekomendasi Hasil Kuis', 10)
                ->waitForText(HasilKuis::KATEGORI_INDIKASI, 10)
                ->pause(300)
                ->script([
                    'window.confirm = () => true;',
                    "const rows = Array.from(document.querySelectorAll('tbody tr'));
                     const target = rows.find(r => r.textContent && r.textContent.includes('" . HasilKuis::KATEGORI_INDIKASI . "') && r.textContent.includes('aktif'));
                     const delBtn = target ? target.querySelector('button.btn-danger') : null;
                     if (delBtn) delBtn.click();",
                ]);

            $browser->waitForText('Minimal 1 pesan aktif harus tersisa', 10)
                ->assertSee('Minimal 1 pesan aktif harus tersisa');
        });
    }
}
