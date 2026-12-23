<?php

namespace Tests\Browser;

use App\Models\Category;
use App\Models\Report;
use Illuminate\Support\Facades\Storage;
use Laravel\Dusk\Browser;

/**
 * PBI-02 & PBI-03: E2E browser test tindak lanjut konselor di dashboard,
 * pratinjau bukti lampiran privat, tanggapan publik vs memo internal,
 * serta verifikasi visibilitas pada halaman lacak tiket pelapor (/track).
 */
class ReportCounselorFollowUpTest extends PbiCrudBrowserTestCase
{
    public function testCounselorCanPreviewEvidenceRespondAddInternalMemoAndUpdateStatus(): void
    {
        $categoryId = Category::query()->where('is_active', true)->value('id')
            ?? Category::create(['name' => 'Cyberbullying E2E', 'is_active' => true])->id;

        $evidencePath = 'reports/evidence/dusk-sample-evidence.png';
        $img = imagecreatetruecolor(24, 24);
        ob_start();
        imagepng($img);
        $pngBytes = (string) ob_get_clean();
        imagedestroy($img);
        Storage::disk('local')->put($evidencePath, $pngBytes);

        $report = Report::create([
            'category_id' => $categoryId,
            'source' => 'public',
            'severity' => 'Parah',
            'description' => 'Kronologi uji E2E Dusk PBI-02 dan PBI-03 pada dashboard konselor.',
            'photo_path' => $evidencePath,
            'status' => 'Pending',
        ]);

        $publicReply = 'Tim konselor telah menerima laporan dan menjadwalkan pendampingan.';
        $internalMemo = 'MEMO RAHASIA INTERNAL: koordinasi tertutup dengan psikolog mitra.';

        try {
            $this->browse(function (Browser $browser) use ($report, $publicReply, $internalMemo) {
                $this->loginAsAdmin($browser);

                $browser->waitForText($report->tracking_code, 15);
                $this->clickRowAction($browser, $report->tracking_code, 'Kelola');

                $browser->waitForText('RINCIAN LAPORAN', 10)
                    ->assertSee($report->description)
                    ->press('Lihat Bukti')
                    ->waitFor('img[alt="Bukti lampiran laporan"]', 10);

                // Kirim tanggapan ke pelapor (otomatis memajukan status dari Pending -> Investigating)
                $this->setControlledField($browser, 'form textarea.form-textarea', $publicReply, 'HTMLTextAreaElement');
                $browser->press('Kirim Catatan Konselor')
                    ->waitForText($publicReply, 10);

                // Tambah memo internal konselor (tidak boleh bocor ke halaman /track pelapor)
                $browser->press('Memo internal konselor');
                $this->setControlledField($browser, 'form textarea.form-textarea', $internalMemo, 'HTMLTextAreaElement');
                $browser->press('Simpan Memo Internal')
                    ->waitForText($internalMemo, 10);

                // Perbarui status menjadi Ditanggapi
                $browser->press('Set Ditanggapi')
                    ->waitForText('Ditanggapi', 10);

                // Verifikasi dari sisi pelapor anonim di halaman /track
                $browser->visit('http://localhost:3000/track?code=' . $report->tracking_code)
                    ->waitForText($publicReply, 15)
                    ->assertSee($publicReply)
                    ->assertDontSee($internalMemo);
            });
        } finally {
            $report->responses()->delete();
            $report->delete();
            Storage::disk('local')->delete($evidencePath);
        }
    }
}
