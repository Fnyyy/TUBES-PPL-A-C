<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Concerns\CreatesCounselors;
use Tests\TestCase;

/**
 * PBI-01: Dashboard konselor (filter status, pencarian, kanal, urgensi) dan batas akses per role.
 */
class ReportDashboardTest extends TestCase
{
    use RefreshDatabase;
    use CreatesCounselors;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedAccessControl();
    }

    public function test_guest_cannot_access_dashboard(): void
    {
        $this->getJson('/api/dashboard/reports')->assertUnauthorized();
    }

    public function test_user_without_permission_is_forbidden(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('unknown_role'));

        $this->getJson('/api/dashboard/reports')->assertForbidden();
    }

    public function test_filter_by_status(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $this->makeReport(['status' => 'Pending']);
        $this->makeReport(['status' => 'Ditanggapi']);

        $this->getJson('/api/dashboard/reports?status=Ditanggapi')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.status', 'Ditanggapi');
    }

    public function test_search_by_tracking_code_and_description(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $target = $this->makeReport(['description' => 'Kejadian di kantin sekolah saat jam istirahat pertama.']);
        $this->makeReport();

        $this->getJson('/api/dashboard/reports?search=' . strtolower($target->tracking_code))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/dashboard/reports?search=kantin')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $target->id);
    }

    public function test_search_by_perpetrator_name(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $target = $this->makeReport(['perpetrator_name' => 'Inisial R kelas 11B']);
        $this->makeReport(['perpetrator_name' => 'Tidak diketahui']);

        $this->getJson('/api/dashboard/reports?search=11B')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $target->id);
    }

    public function test_filter_by_source_and_severity(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $school = $this->makeInstitution();
        $this->makeReport(['source' => 'public', 'severity' => 'Parah']);
        $this->makeReport(['source' => 'school', 'institution_id' => $school->id, 'severity' => 'Parah']);
        $this->makeReport(['source' => 'school', 'institution_id' => $school->id, 'severity' => 'Ringan']);

        $this->getJson('/api/dashboard/reports?source=school')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/dashboard/reports?source=school&severity=Parah')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.institution.name', $school->name);
    }

    public function test_invalid_filter_value_is_rejected(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson('/api/dashboard/reports?status=Selesai')->assertUnprocessable();
    }

    public function test_public_counselor_only_sees_public_reports(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('public_counselor'));
        $school = $this->makeInstitution();
        $this->makeReport(['source' => 'public']);
        $this->makeReport(['source' => 'school', 'institution_id' => $school->id]);

        $this->getJson('/api/dashboard/reports')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.source', 'public');
    }

    public function test_school_admin_only_sees_own_institution_reports(): void
    {
        $mine = $this->makeInstitution('SMA-A');
        $other = $this->makeInstitution('SMA-B');
        Sanctum::actingAs($this->makeUserWithRole('school_admin', $mine->id));

        $this->makeReport(['source' => 'school', 'institution_id' => $mine->id]);
        $this->makeReport(['source' => 'school', 'institution_id' => $other->id]);
        $this->makeReport(['source' => 'public']);

        $this->getJson('/api/dashboard/reports')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.institution_id', $mine->id);
    }
}
