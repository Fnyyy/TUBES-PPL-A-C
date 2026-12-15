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

    public function test_dashboard_is_paginated_with_15_reports_per_page(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        for ($i = 0; $i < 17; $i++) {
            $this->makeReport();
        }

        $this->getJson('/api/dashboard/reports')
            ->assertOk()
            ->assertJsonCount(15, 'data')
            ->assertJsonPath('current_page', 1)
            ->assertJsonPath('last_page', 2)
            ->assertJsonPath('total', 17);

        $this->getJson('/api/dashboard/reports?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('current_page', 2)
            ->assertJsonPath('total', 17);
    }

    public function test_pagination_keeps_filters_and_reports_total_of_filtered_result(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        for ($i = 0; $i < 16; $i++) {
            $this->makeReport(['status' => 'Pending']);
        }
        $this->makeReport(['status' => 'Ditanggapi']);

        $this->getJson('/api/dashboard/reports?status=Pending&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('total', 16)
            ->assertJsonPath('last_page', 2);
    }

    public function test_invalid_page_parameter_is_rejected(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson('/api/dashboard/reports?page=0')->assertUnprocessable();
        $this->getJson('/api/dashboard/reports?page=abc')->assertUnprocessable();
    }

    public function test_priority_sort_orders_by_severity_then_unanswered_then_latest(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $ringan = $this->makeReport(['severity' => 'Ringan', 'status' => 'Pending']);
        $tanpa = $this->makeReport(['severity' => null, 'status' => 'Pending']);
        $parahDitanggapi = $this->makeReport(['severity' => 'Parah', 'status' => 'Ditanggapi']);
        $parahPendingLama = $this->makeReport(['severity' => 'Parah', 'status' => 'Pending']);
        $parahPendingBaru = $this->makeReport(['severity' => 'Parah', 'status' => 'Pending']);
        $sedang = $this->makeReport(['severity' => 'Sedang', 'status' => 'Investigating']);

        $parahPendingLama->forceFill(['created_at' => now()->subDays(2)])->save();
        $parahDitanggapi->forceFill(['created_at' => now()->addMinute()])->save();

        $ids = collect($this->getJson('/api/dashboard/reports?sort=priority')->assertOk()->json('data'))->pluck('id')->all();

        $this->assertSame([
            $parahPendingBaru->id,
            $parahPendingLama->id,
            $parahDitanggapi->id,
            $sedang->id,
            $ringan->id,
            $tanpa->id,
        ], $ids);
    }

    public function test_default_sort_is_latest_first(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
        $parahLama = $this->makeReport(['severity' => 'Parah']);
        $ringanBaru = $this->makeReport(['severity' => 'Ringan']);
        $parahLama->forceFill(['created_at' => now()->subDay()])->save();

        foreach (['/api/dashboard/reports', '/api/dashboard/reports?sort=latest'] as $url) {
            $this->getJson($url)->assertOk()->assertJsonPath('data.0.id', $ringanBaru->id);
        }
    }

    public function test_priority_sort_respects_filters_and_role_scope(): void
    {
        $school = $this->makeInstitution();
        Sanctum::actingAs($this->makeUserWithRole('public_counselor'));
        $this->makeReport(['source' => 'school', 'institution_id' => $school->id, 'severity' => 'Parah']);
        $publik = $this->makeReport(['source' => 'public', 'severity' => 'Ringan']);

        $this->getJson('/api/dashboard/reports?sort=priority')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $publik->id);
    }

    public function test_invalid_sort_value_is_rejected(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson('/api/dashboard/reports?sort=oldest')->assertUnprocessable();
    }

    public function test_filter_by_date_range_is_inclusive_and_respects_role_scope(): void
    {
        $school = $this->makeInstitution();
        Sanctum::actingAs($this->makeUserWithRole('public_counselor'));

        $before = $this->makeReport(['source' => 'public']);
        $startDay = $this->makeReport(['source' => 'public']);
        $endDayLate = $this->makeReport(['source' => 'public']);
        $after = $this->makeReport(['source' => 'public']);
        $schoolInRange = $this->makeReport(['source' => 'school', 'institution_id' => $school->id]);

        $before->forceFill(['created_at' => '2026-11-30 23:59:59'])->save();
        $startDay->forceFill(['created_at' => '2026-12-01 00:00:00'])->save();
        $endDayLate->forceFill(['created_at' => '2026-12-05 23:45:00'])->save();
        $after->forceFill(['created_at' => '2026-12-06 00:00:01'])->save();
        $schoolInRange->forceFill(['created_at' => '2026-12-03 12:00:00'])->save();

        $ids = collect(
            $this->getJson('/api/dashboard/reports?date_from=2026-12-01&date_to=2026-12-05')
                ->assertOk()
                ->json('data')
        )->pluck('id')->all();

        $this->assertSame([$endDayLate->id, $startDay->id], $ids);
    }

    public function test_invalid_date_range_is_rejected(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson('/api/dashboard/reports?date_from=12-01-2026')->assertUnprocessable();
        $this->getJson('/api/dashboard/reports?date_to=bukan-tanggal')->assertUnprocessable();
        $this->getJson('/api/dashboard/reports?date_from=2026-12-10&date_to=2026-12-05')->assertUnprocessable();
    }
}
