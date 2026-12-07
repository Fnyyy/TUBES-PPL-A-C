<?php

namespace Tests\Browser;

use App\Models\SoalKuis;
use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

class SoalKuisUpdateTest extends DuskTestCase
{
    public function testUpdateSoalKuisValidationFails(): void
    {
        $aktifCount = SoalKuis::aktif()->count();

        // Pastikan tepat MIN_AKTIF (3) soal aktif agar aturan batas minimal terpicu
        if ($aktifCount < SoalKuis::MIN_AKTIF) {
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
        } elseif ($aktifCount > SoalKuis::MIN_AKTIF) {
            SoalKuis::aktif()
                ->orderByDesc('id_soal')
                ->limit($aktifCount - SoalKuis::MIN_AKTIF)
                ->update(['status' => 'nonaktif']);
        }

        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/login')
                ->waitFor('input[type="email"]', 10)
                ->type('input[type="email"]', 'bk@sekolah.ac.id')
                ->type('input[type="password"]', 'password')
                ->press('Masuk ke Dashboard')
                ->waitForLocation('/dashboard', 10)
                ->visit('http://localhost:3000/dashboard/soal-kuis')
                ->waitForText('Kelola Soal Kuis', 10)
                ->waitFor('tbody tr:first-child button:nth-of-type(2)', 10)
                ->pause(300)
                ->script("document.querySelector('tbody tr:first-child button:nth-of-type(2)').click();");

            $browser->waitForText('Minimal 3 soal aktif harus tersisa.', 10)
                ->assertSee('Minimal 3 soal aktif harus tersisa.');
        });
    }
}
