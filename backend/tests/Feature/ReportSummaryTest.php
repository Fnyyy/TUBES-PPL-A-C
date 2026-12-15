<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Concerns\CreatesCounselors;
use Tests\TestCase;

/**
 * PBI-01: Ringkasan statistik laporan untuk dashboard konselor dan isolasi per role.
 */
class ReportSummaryTest extends TestCase
{
    use RefreshDatabase;
    use CreatesCounselors;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedAccessControl();
    }

    public function test_guest_cannot_access_summary(): void
    {
        $this->getJson('/api/dashboard/reports/summary')->assertUnauthorized();
    }

    public function test_user_without_permission_is_forbidden(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('unknown_role'));

        $this->getJson('/api/dashboard/reports/summary')->assertForbidden();
    }

    public function test_empty_summary_returns_zero_counts(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson('/api/dashboard/reports/summary')
            ->assertOk()
            ->assertExactJson([
                'total' => 0,
                'by_status' => ['Pending' => 0, 'Investigating' => 0, 'Ditanggapi' => 0],
                'by_source' => ['public' => 0, 'school' => 0],
                'by_severity' => ['Ringan' => 0, 'Sedang' => 0, 'Parah' => 0],
                'last_7_days' => 0,
            ]);
    }

    public function test_super_admin_gets_counts_by_status_source_and_severity(): void
    {
        $institution = $this->makeInstitution();
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->makeReport(['status' => 'Pending', 'severity' => 'Ringan']);
        $this->makeReport(['status' => 'Pending', 'severity' => 'Parah']);
        $this->makeReport(['status' => 'Investigating', 'severity' => 'Sedang']);
        $this->makeReport([
            'status' => 'Ditanggapi',
            'severity' => 'Parah',
            'source' => 'school',
            'institution_id' => $institution->id,
        ]);

        $this->getJson('/api/dashboard/reports/summary')
            ->assertOk()
            ->assertJsonPath('total', 4)
            ->assertJsonPath('by_status.Pending', 2)
            ->assertJsonPath('by_status.Investigating', 1)
            ->assertJsonPath('by_status.Ditanggapi', 1)
            ->assertJsonPath('by_source.public', 3)
            ->assertJsonPath('by_source.school', 1)
            ->assertJsonPath('by_severity.Ringan', 1)
            ->assertJsonPath('by_severity.Sedang', 1)
            ->assertJsonPath('by_severity.Parah', 2);
    }

    public function test_last_7_days_excludes_older_reports(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->makeReport();
        $old = $this->makeReport();
        $old->forceFill(['created_at' => now()->subDays(10)])->save();

        $this->getJson('/api/dashboard/reports/summary')
            ->assertOk()
            ->assertJsonPath('total', 2)
            ->assertJsonPath('last_7_days', 1);
    }

    public function test_public_counselor_only_counts_public_reports(): void
    {
        $institution = $this->makeInstitution();
        Sanctum::actingAs($this->makeUserWithRole('public_counselor'));

        $this->makeReport(['source' => 'public']);
        $this->makeReport(['source' => 'school', 'institution_id' => $institution->id]);

        $this->getJson('/api/dashboard/reports/summary')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('by_source.public', 1)
            ->assertJsonPath('by_source.school', 0);
    }

    public function test_school_admin_only_counts_own_institution_reports(): void
    {
        $own = $this->makeInstitution('SMA-A');
        $other = $this->makeInstitution('SMA-B');
        Sanctum::actingAs($this->makeUserWithRole('school_admin', $own->id));

        $this->makeReport(['source' => 'school', 'institution_id' => $own->id, 'severity' => 'Parah']);
        $this->makeReport(['source' => 'school', 'institution_id' => $other->id]);
        $this->makeReport(['source' => 'public']);

        $this->getJson('/api/dashboard/reports/summary')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('by_source.school', 1)
            ->assertJsonPath('by_source.public', 0)
            ->assertJsonPath('by_severity.Parah', 1);
    }
}
