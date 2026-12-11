<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\ReportResponse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Concerns\CreatesCounselors;
use Tests\TestCase;

/**
 * PBI-01: Ekspor CSV laporan untuk konselor, termasuk isolasi role dan privasi kolom.
 */
class ReportExportTest extends TestCase
{
    use RefreshDatabase;
    use CreatesCounselors;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedAccessControl();
    }

    private function csv(string $query = ''): array
    {
        $response = $this->get('/api/dashboard/reports/export' . $query);
        $response->assertOk();

        return [$response, $response->streamedContent()];
    }

    public function test_guest_and_user_without_permission_are_rejected(): void
    {
        $this->getJson('/api/dashboard/reports/export')->assertUnauthorized();

        Sanctum::actingAs($this->makeUserWithRole('unknown_role'));
        $this->getJson('/api/dashboard/reports/export')->assertForbidden();
    }

    public function test_csv_has_download_headers_bom_and_column_header(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $report = $this->makeReport(['incident_location' => 'Kantin', 'incident_date' => '2026-01-05']);
        ReportResponse::create([
            'report_id' => $report->id,
            'user_id' => auth()->id() ?? $this->makeUserWithRole('super_admin')->id,
            'message' => 'Tanggapan publik',
            'is_internal' => false,
        ]);

        [$response, $body] = $this->csv();

        $this->assertStringContainsString('text/csv', $response->headers->get('Content-Type'));
        $this->assertStringContainsString('attachment; filename=laporan-youthheal-', $response->headers->get('Content-Disposition'));
        $this->assertStringStartsWith("\xEF\xBB\xBF", $body);

        $lines = preg_split('/\r?\n/', trim(substr($body, 3)));
        $this->assertSame(
            ['Kode Tiket', 'Kanal', 'Institusi', 'Kategori', 'Urgensi', 'Status',
                'Tanggal Kejadian', 'Lokasi', 'Tanggal Lapor', 'Jumlah Tanggapan'],
            str_getcsv($lines[0], ',', '"', '')
        );
        $this->assertCount(2, $lines);
        $this->assertStringContainsString($report->tracking_code, $lines[1]);
        $this->assertStringContainsString('Kantin', $lines[1]);
        $this->assertStringEndsWith(',1', $lines[1]);
    }

    public function test_sensitive_data_is_not_exported(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $report = $this->makeReport([
            'perpetrator_name' => 'Budi Rahasia',
            'description' => 'Kronologi lengkap yang sangat rahasia dan tidak boleh diekspor.',
            'photo_path' => 'reports/evidence/rahasia-bukti.jpg',
        ]);
        ReportResponse::create([
            'report_id' => $report->id,
            'user_id' => $this->makeUserWithRole('super_admin')->id,
            'message' => 'Memo internal sensitif',
            'is_internal' => true,
        ]);

        [, $body] = $this->csv();

        $this->assertStringContainsString($report->tracking_code, $body);
        foreach (['Budi Rahasia', 'Kronologi lengkap', 'rahasia-bukti', 'reports/evidence', 'Memo internal sensitif'] as $secret) {
            $this->assertStringNotContainsString($secret, $body);
        }
    }

    public function test_public_counselor_only_exports_public_reports(): void
    {
        $institution = $this->makeInstitution();
        $public = $this->makeReport();
        $school = $this->makeReport(['source' => 'school', 'institution_id' => $institution->id]);

        Sanctum::actingAs($this->makeUserWithRole('public_counselor'));
        [, $body] = $this->csv();

        $this->assertStringContainsString($public->tracking_code, $body);
        $this->assertStringNotContainsString($school->tracking_code, $body);
    }

    public function test_school_admin_only_exports_own_institution(): void
    {
        $own = $this->makeInstitution('SMA-A');
        $other = $this->makeInstitution('SMA-B');
        $mine = $this->makeReport(['source' => 'school', 'institution_id' => $own->id]);
        $theirs = $this->makeReport(['source' => 'school', 'institution_id' => $other->id]);
        $public = $this->makeReport();

        Sanctum::actingAs($this->makeUserWithRole('school_admin', $own->id));
        [, $body] = $this->csv();

        $this->assertStringContainsString($mine->tracking_code, $body);
        $this->assertStringContainsString('Sekolah SMA-A', $body);
        $this->assertStringNotContainsString($theirs->tracking_code, $body);
        $this->assertStringNotContainsString($public->tracking_code, $body);
    }

    public function test_filters_are_applied(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $match = $this->makeReport(['status' => 'Investigating', 'severity' => 'Parah', 'incident_location' => 'Lapangan']);
        $wrongStatus = $this->makeReport(['status' => 'Pending', 'severity' => 'Parah', 'incident_location' => 'Lapangan']);
        $wrongSeverity = $this->makeReport(['status' => 'Investigating', 'severity' => 'Ringan', 'incident_location' => 'Lapangan']);

        [, $body] = $this->csv('?status=Investigating&severity=Parah&search=Lapangan&source=public');

        $this->assertStringContainsString($match->tracking_code, $body);
        $this->assertStringNotContainsString($wrongStatus->tracking_code, $body);
        $this->assertStringNotContainsString($wrongSeverity->tracking_code, $body);
    }

    public function test_invalid_filter_is_rejected(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson('/api/dashboard/reports/export?status=Selesai')->assertStatus(422);
        $this->getJson('/api/dashboard/reports/export?sort=acak')->assertStatus(422);
        $this->getJson('/api/dashboard/reports/export?date_from=2026-12-10&date_to=2026-12-01')->assertStatus(422);
    }

    public function test_date_range_filter_is_applied_and_logged_on_export(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $outside = $this->makeReport();
        $inside = $this->makeReport();
        $outside->forceFill(['created_at' => '2026-11-15 10:00:00'])->save();
        $inside->forceFill(['created_at' => '2026-12-03 18:30:00'])->save();

        [, $body] = $this->csv('?date_from=2026-12-01&date_to=2026-12-05');

        $this->assertStringContainsString($inside->tracking_code, $body);
        $this->assertStringNotContainsString($outside->tracking_code, $body);

        $log = ActivityLog::where('action', 'reports_exported')->latest('id')->first();
        $this->assertSame(
            ['date_from' => '2026-12-01', 'date_to' => '2026-12-05'],
            $log->new_values['filters']
        );
    }

    public function test_priority_sort_is_applied(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $ringan = $this->makeReport(['severity' => 'Ringan']);
        $parah = $this->makeReport(['severity' => 'Parah']);

        [, $body] = $this->csv('?sort=priority');

        $this->assertLessThan(strpos($body, $ringan->tracking_code), strpos($body, $parah->tracking_code));
    }

    public function test_formula_injection_is_neutralised(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $this->makeReport(['incident_location' => '=HYPERLINK("http://x")']);

        [, $body] = $this->csv();

        $this->assertStringContainsString("'=HYPERLINK", $body);
    }

    public function test_export_is_recorded_in_activity_log_with_filters(): void
    {
        $user = $this->makeUserWithRole('super_admin');
        Sanctum::actingAs($user);
        $this->makeReport(['status' => 'Pending']);
        $this->makeReport(['status' => 'Ditanggapi']);

        $this->csv('?status=Pending&search=');

        $log = ActivityLog::where('action', 'reports_exported')->first();
        $this->assertNotNull($log);
        $this->assertSame($user->id, $log->user_id);
        $this->assertSame(['status' => 'Pending'], $log->new_values['filters']);
        $this->assertSame(1, $log->new_values['total']);
    }
}
