<?php

namespace Tests\Browser;

use App\Models\SoalKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class SoalKuisDeleteTest extends DuskTestCase
{
    public function testDeleteSoalKuis(): void
    {
        // Pastikan minimal ada 3 soal aktif terlebih dahulu
        $aktifCount = SoalKuis::aktif()->count();
        for ($i = $aktifCount; $i < SoalKuis::MIN_AKTIF; $i++) {
            SoalKuis::create([
                'pertanyaan' => 'Soal Seed Dusk ' . ($i + 1),
                'pilihan_a'  => 'Ya',
                'pilihan_b'  => 'Tidak',
                'bobot_a'    => 1,
                'bobot_b'    => 0,
                'status'     => 'aktif',
                'urutan'     => $i + 1,
            ]);
        }

        // Buat 1 soal tambahan khusus untuk diuji hapus di browser
        $pertanyaan = 'Soal Uji Dusk Delete ' . time();
        SoalKuis::create([
            'pertanyaan' => $pertanyaan,
            'pilihan_a'  => 'Ya',
            'pilihan_b'  => 'Tidak',
            'bobot_a'    => 1,
            'bobot_b'    => 0,
            'status'     => 'aktif',
            'urutan'     => (int) SoalKuis::max('urutan') + 1,
        ]);

        $this->browse(function (Browser $browser) use ($pertanyaan) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->visit('http://localhost:3000/dashboard/soal-kuis')
                ->waitForText('Kelola Soal Kuis', 10)
                ->waitForText($pertanyaan, 10)
                ->pause(300)
                ->script([
                    'window.confirm = () => true;',
                    "document.querySelector('tbody tr:last-child button.btn-danger').click();",
                ]);

            $browser->waitForText('Soal kuis berhasil dihapus.', 10)
                ->assertDontSee($pertanyaan);
        });
    }
}
