<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

/**
 * PBI-01: halaman /report. Membutuhkan frontend di localhost:3000, backend di :8000
 * dan data seeder (kategori perundungan).
 */
class ReportSubmitTest extends DuskTestCase
{
    public function testSubmitButtonStaysDisabledUntilDescriptionHas30Characters(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/report')
                ->waitFor('textarea', 10)
                ->type('textarea', 'Terlalu pendek')
                ->assertDisabled('button[type="submit"]')
                ->type('textarea', 'Kronologi yang cukup panjang untuk memenuhi batas minimal 30 karakter.')
                ->assertEnabled('button[type="submit"]');
        });
    }

    public function testPublicReportShowsTrackingCode(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/report')
                ->waitFor('input[name="category"]', 10)
                ->radio('category', $browser->attribute('input[name="category"]', 'value'))
                ->type('textarea', 'Saya diejek dan dikucilkan teman sekelas di grup WhatsApp setiap hari.')
                ->press('Kirim Laporan Secara Anonim')
                ->waitForText('Laporan Berhasil Terkirim', 15)
                ->assertSee('Kode Pelacakan');
        });
    }

    public function testSchoolReportWithoutInstitutionShowsValidationError(): void
    {
        $this->browse(function (Browser $browser) {
            $browser->visit('http://localhost:3000/report')
                ->waitFor('input[name="category"]', 10)
                ->radio('category', $browser->attribute('input[name="category"]', 'value'))
                ->radio('source', 'school')
                ->type('textarea', 'Saya diejek dan dikucilkan teman sekelas di grup WhatsApp setiap hari.')
                ->press('Kirim Laporan Secara Anonim')
                ->waitForText('Pilih sekolah/institusi mitra tujuan laporan', 10)
                ->assertSee('Pilih sekolah/institusi mitra tujuan laporan');
        });
    }
}
