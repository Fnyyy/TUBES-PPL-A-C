<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Concerns\CreatesCounselors;
use Tests\TestCase;

/**
 * PBI-03: Tindak lanjut & tanggapan laporan oleh konselor / Guru BK.
 */
class ReportFollowUpTest extends TestCase
{
    use RefreshDatabase;
    use CreatesCounselors;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedAccessControl();
    }

    public function test_counselor_can_update_status_and_it_is_audited(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $report = $this->makeReport();

        $this->putJson("/api/reports/{$report->id}/status", ['status' => 'Investigating'])->assertOk();

        $this->assertDatabaseHas('reports', ['id' => $report->id, 'status' => 'Investigating']);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'report_status_updated',
            'subject_id' => $report->id,
        ]);
    }

    public function test_invalid_status_is_rejected(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $report = $this->makeReport();

        $this->putJson("/api/reports/{$report->id}/status", ['status' => 'Selesai'])
            ->assertUnprocessable();
    }

    public function test_response_to_reporter_moves_pending_to_investigating(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $report = $this->makeReport();

        $this->postJson("/api/reports/{$report->id}/respond", [
            'message' => 'Terima kasih sudah melapor, kami akan menghubungi wali kelas.',
        ])->assertOk();

        $this->assertDatabaseHas('reports', ['id' => $report->id, 'status' => 'Investigating']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'report_responded']);
    }

    public function test_internal_memo_does_not_change_status_or_reach_reporter(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $report = $this->makeReport();

        $this->postJson("/api/reports/{$report->id}/respond", [
            'message' => 'Rujuk ke psikolog mitra, kasus berulang.',
            'is_internal' => true,
        ])->assertOk();

        $this->postJson("/api/reports/{$report->id}/respond", [
            'message' => 'Laporanmu sedang kami tangani.',
        ])->assertOk();

        $this->assertDatabaseHas('report_responses', ['report_id' => $report->id, 'is_internal' => true]);

        // Pelapor (publik) hanya melihat tanggapan non-internal.
        $this->getJson("/api/reports/track/{$report->tracking_code}")
            ->assertOk()
            ->assertJsonCount(1, 'report.responses')
            ->assertJsonPath('report.responses.0.message', 'Laporanmu sedang kami tangani.');
    }

    public function test_detail_shows_full_history_including_internal_memo_for_counselor(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $report = $this->makeReport();

        $this->postJson("/api/reports/{$report->id}/respond", ['message' => 'Memo internal', 'is_internal' => true]);
        $this->postJson("/api/reports/{$report->id}/respond", ['message' => 'Tanggapan pelapor']);

        $this->getJson("/api/reports/{$report->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data.responses')
            ->assertJsonPath('data.responses.0.is_internal', true);
    }

    public function test_counselor_outside_scope_cannot_follow_up(): void
    {
        $school = $this->makeInstitution();
        $report = $this->makeReport(['source' => 'school', 'institution_id' => $school->id]);
        Sanctum::actingAs($this->makeUserWithRole('public_counselor'));

        $this->putJson("/api/reports/{$report->id}/status", ['status' => 'Ditanggapi'])->assertNotFound();
        $this->postJson("/api/reports/{$report->id}/respond", ['message' => 'x'])->assertNotFound();
        $this->getJson("/api/reports/{$report->id}")->assertNotFound();
    }

    public function test_tracking_shows_who_handles_the_report(): void
    {
        $school = $this->makeInstitution('SMA-TRACK');
        $schoolReport = $this->makeReport(['source' => 'school', 'institution_id' => $school->id]);
        $publicReport = $this->makeReport();

        $this->getJson("/api/reports/track/{$schoolReport->tracking_code}")
            ->assertOk()
            ->assertJsonPath('report.source', 'school')
            ->assertJsonPath('report.handled_by', "Guru BK {$school->name}");

        $this->getJson("/api/reports/track/{$publicReport->tracking_code}")
            ->assertOk()
            ->assertJsonPath('report.handled_by', 'Konselor Publik YouthHeal');
    }

    public function test_tracking_dates_are_iso8601(): void
    {
        $report = $this->makeReport();

        $createdAt = $this->getJson("/api/reports/track/{$report->tracking_code}")
            ->assertOk()
            ->json('report.created_at');

        $this->assertNotFalse(\DateTimeImmutable::createFromFormat(\DateTimeInterface::ATOM, $createdAt));
    }

    public function test_tracking_unknown_code_returns_404(): void
    {
        $this->getJson('/api/reports/track/ZZZZZZ')->assertNotFound();
    }

    public function test_tracking_is_case_insensitive(): void
    {
        $report = $this->makeReport();

        $this->getJson('/api/reports/track/' . strtolower($report->tracking_code))
            ->assertOk()
            ->assertJsonPath('report.tracking_code', $report->tracking_code);
    }

    public function test_non_numeric_report_id_returns_404_on_all_counselor_actions(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson('/api/reports/abc/evidence')->assertNotFound();
        $this->putJson('/api/reports/abc/status', ['status' => 'Pending'])->assertNotFound();
        $this->postJson('/api/reports/abc/respond', ['message' => 'Halo'])->assertNotFound();
    }
}
