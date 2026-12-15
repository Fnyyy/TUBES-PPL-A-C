<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Report;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Concerns\CreatesCounselors;
use Tests\TestCase;

/**
 * PBI 1-3: alur lengkap satu laporan dari pengiriman anonim sampai pelacakan tiket.
 */
class ReportLifecycleTest extends TestCase
{
    use RefreshDatabase;
    use CreatesCounselors;

    public function test_school_report_full_lifecycle(): void
    {
        Storage::fake('local');
        $this->seedAccessControl();

        $category = Category::create(['name' => 'Perundungan Verbal']);
        $school = $this->makeInstitution('SMA-A');
        $otherSchool = $this->makeInstitution('SMA-B');
        $adminA = $this->makeUserWithRole('school_admin', $school->id);
        $adminB = $this->makeUserWithRole('school_admin', $otherSchool->id);

        // 1. Pelapor (tanpa login) mengirim laporan sekolah beserta bukti.
        $code = $this->post('/api/reports', [
            'source' => 'school',
            'institution_id' => $school->id,
            'category_id' => $category->id,
            'severity' => 'Parah',
            'perpetrator_name' => 'Kakak kelas 12',
            'incident_location' => 'Kantin',
            'description' => 'Saya dipalak dan diancam setiap istirahat oleh kakak kelas di kantin.',
            'photo' => UploadedFile::fake()->image('bukti.jpg'),
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->json('tracking_code');

        $this->assertMatchesRegularExpression('/^[A-Z0-9]{6}$/i', $code);
        $report = Report::where('tracking_code', $code)->firstOrFail();
        $this->assertSame('Pending', $report->status);
        Storage::disk('local')->assertExists($report->photo_path);

        // 2. Admin sekolah institusi tersebut melihatnya; admin sekolah lain tidak.
        Sanctum::actingAs($adminA);
        $this->getJson('/api/dashboard/reports')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.tracking_code', $code);

        $this->app['auth']->forgetGuards();
        Sanctum::actingAs($adminB);
        $this->getJson('/api/dashboard/reports')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/reports/{$report->id}")->assertNotFound();
        $this->getJson("/api/reports/{$report->id}/evidence")->assertNotFound();
        $this->putJson("/api/reports/{$report->id}/status", ['status' => 'Ditanggapi'])->assertNotFound();
        $this->postJson("/api/reports/{$report->id}/respond", ['message' => 'Mencoba menyusup.'])->assertNotFound();

        // 3. Admin sekolah yang berwenang membuka bukti.
        $this->app['auth']->forgetGuards();
        Sanctum::actingAs($adminA);
        $this->get("/api/reports/{$report->id}/evidence")
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        // 4. Memo internal lalu tanggapan untuk pelapor, lalu ubah status.
        $this->postJson("/api/reports/{$report->id}/respond", [
            'message' => 'RAHASIA: koordinasi dengan wali kelas 12.',
            'is_internal' => true,
        ])->assertOk();
        $this->assertSame('Pending', $report->fresh()->status);

        $this->postJson("/api/reports/{$report->id}/respond", [
            'message' => 'Terima kasih sudah melapor, kami sedang menindaklanjuti.',
        ])->assertOk();
        $this->assertSame('Investigating', $report->fresh()->status);

        $this->putJson("/api/reports/{$report->id}/status", ['status' => 'Ditanggapi'])->assertOk();

        // Konselor melihat seluruh riwayat, termasuk memo internal.
        $this->getJson("/api/reports/{$report->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data.responses');

        // 5. Pelapor melacak tiket: status terbaru dan hanya tanggapan non-internal.
        $track = $this->getJson('/api/reports/track/' . strtolower($code))->assertOk();
        $track->assertJsonPath('report.status', 'Ditanggapi')
            ->assertJsonPath('report.handled_by', 'Guru BK ' . $school->name)
            ->assertJsonCount(1, 'report.responses')
            ->assertJsonPath('report.responses.0.message', 'Terima kasih sudah melapor, kami sedang menindaklanjuti.');
        $this->assertStringNotContainsString('RAHASIA', $track->getContent());
        $this->assertStringNotContainsString('Kakak kelas 12', $track->getContent());
        $this->assertStringNotContainsString($report->photo_path, $track->getContent());

        // 6. Audit trail memuat aksi yang sesuai, tanpa isi pesan.
        foreach (['report_internal_memo_added', 'report_responded', 'report_status_updated'] as $action) {
            $this->assertDatabaseHas('activity_logs', [
                'action' => $action,
                'user_id' => $adminA->id,
                'subject_type' => Report::class,
                'subject_id' => $report->id,
            ]);
        }
        $this->assertDatabaseMissing('activity_logs', ['user_id' => $adminB->id]);
        $this->assertDatabaseCount('activity_logs', 3);
        $this->assertDatabaseMissing('activity_logs', ['description' => 'RAHASIA: koordinasi dengan wali kelas 12.']);
        $this->assertStringNotContainsString(
            'RAHASIA',
            \App\Models\ActivityLog::all()->toJson()
        );
    }
}
