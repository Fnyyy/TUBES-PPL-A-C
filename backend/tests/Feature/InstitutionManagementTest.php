<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Institution;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Concerns\CreatesCounselors;
use Tests\TestCase;

/**
 * Pengelolaan institusi mitra: CRUD, nonaktif soft, otorisasi, dan dampaknya ke daftar publik.
 */
class InstitutionManagementTest extends TestCase
{
    use RefreshDatabase;
    use CreatesCounselors;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedAccessControl();
    }

    private function actAsAdmin(): void
    {
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));
    }

    private function payload(array $override = []): array
    {
        return array_merge([
            'name' => 'SMA Negeri 1 Contoh',
            'code' => 'sman1-contoh',
            'institution_type' => 'school',
            'address' => 'Jl. Contoh No. 1',
        ], $override);
    }

    public function test_guest_is_unauthorized(): void
    {
        $this->getJson('/api/v1/institutions')->assertUnauthorized();
        $this->postJson('/api/v1/institutions', $this->payload())->assertUnauthorized();
    }

    public function test_roles_without_permission_get_403(): void
    {
        $institution = $this->makeInstitution();

        foreach (['public_counselor', 'school_admin'] as $role) {
            Sanctum::actingAs($this->makeUserWithRole($role, $institution->id));

            $this->getJson('/api/v1/institutions')->assertForbidden();
            $this->postJson('/api/v1/institutions', $this->payload())->assertForbidden();
            $this->putJson("/api/v1/institutions/{$institution->id}", ['name' => 'X'])->assertForbidden();
            $this->patchJson("/api/v1/institutions/{$institution->id}/deactivate")->assertForbidden();
        }

        $this->assertTrue($institution->fresh()->is_active);
        $this->assertSame(0, Institution::where('code', 'SMAN1-CONTOH')->count());
    }

    public function test_store_creates_institution_with_uppercase_code_and_logs(): void
    {
        $this->actAsAdmin();

        $this->postJson('/api/v1/institutions', $this->payload(['code' => '  sman1-contoh ']))
            ->assertCreated()
            ->assertJsonPath('data.code', 'SMAN1-CONTOH')
            ->assertJsonPath('data.is_active', true);

        $this->assertDatabaseHas('institutions', ['code' => 'SMAN1-CONTOH', 'institution_type' => 'school']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'institution_created']);
    }

    public function test_store_validates_required_fields_and_type(): void
    {
        $this->actAsAdmin();

        $this->postJson('/api/v1/institutions', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'code', 'institution_type']);

        $this->postJson('/api/v1/institutions', $this->payload(['institution_type' => 'company']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['institution_type']);

        foreach (['school', 'university', 'other'] as $i => $type) {
            $this->postJson('/api/v1/institutions', $this->payload(['code' => "T{$i}", 'institution_type' => $type]))
                ->assertCreated();
        }
    }

    public function test_store_rejects_duplicate_code_case_insensitively(): void
    {
        $this->actAsAdmin();
        $this->makeInstitution('DUP-01');

        $this->postJson('/api/v1/institutions', $this->payload(['code' => 'dup-01']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);
    }

    public function test_index_includes_inactive_and_supports_search_and_filter(): void
    {
        $this->actAsAdmin();
        $active = Institution::create(['name' => 'SMA Mawar', 'code' => 'MAWAR', 'is_active' => true]);
        Institution::create(['name' => 'SMK Melati', 'code' => 'MELATI', 'is_active' => false]);
        $this->makeReport(['source' => 'school', 'institution_id' => $active->id]);

        $this->getJson('/api/v1/institutions')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'SMA Mawar')
            ->assertJsonPath('data.0.reports_count', 1);

        $this->getJson('/api/v1/institutions?search=melati')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'MELATI');

        $this->getJson('/api/v1/institutions?search=mawar')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'MAWAR');

        $this->getJson('/api/v1/institutions?is_active=0')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'MELATI');

        $this->getJson('/api/v1/institutions?is_active=1')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'MAWAR');
    }

    public function test_update_changes_fields_and_logs_only_when_changed(): void
    {
        $this->actAsAdmin();
        $institution = $this->makeInstitution('LAMA');

        $this->putJson("/api/v1/institutions/{$institution->id}", [
            'name' => 'Nama Baru',
            'code' => 'baru',
            'institution_type' => 'university',
        ])->assertOk()->assertJsonPath('data.code', 'BARU');

        $this->assertDatabaseHas('institutions', ['id' => $institution->id, 'name' => 'Nama Baru', 'institution_type' => 'university']);
        $this->assertSame(1, ActivityLog::where('action', 'institution_updated')->count());

        // Tanpa perubahan nilai: tidak mencatat log baru.
        $this->putJson("/api/v1/institutions/{$institution->id}", ['name' => 'Nama Baru'])->assertOk();
        $this->assertSame(1, ActivityLog::where('action', 'institution_updated')->count());
    }

    public function test_update_allows_keeping_own_code_but_rejects_other_institution_code(): void
    {
        $this->actAsAdmin();
        $a = $this->makeInstitution('AAA');
        $this->makeInstitution('BBB');

        $this->putJson("/api/v1/institutions/{$a->id}", ['code' => 'aaa'])->assertOk();

        $this->putJson("/api/v1/institutions/{$a->id}", ['code' => 'BBB'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);
        $this->putJson("/api/v1/institutions/{$a->id}", ['institution_type' => 'bogus'])
            ->assertUnprocessable();
    }

    public function test_update_can_reactivate_institution(): void
    {
        $this->actAsAdmin();
        $institution = Institution::create(['name' => 'Off', 'code' => 'OFF', 'is_active' => false]);

        $this->putJson("/api/v1/institutions/{$institution->id}", ['is_active' => true])->assertOk();

        $this->assertTrue($institution->fresh()->is_active);
    }

    public function test_update_and_deactivate_unknown_institution_return_404(): void
    {
        $this->actAsAdmin();

        $this->putJson('/api/v1/institutions/9999', ['name' => 'X'])->assertNotFound();
        $this->patchJson('/api/v1/institutions/9999/deactivate')->assertNotFound();
    }

    public function test_deactivate_is_soft_and_keeps_existing_reports(): void
    {
        $this->actAsAdmin();
        $institution = $this->makeInstitution('SOFT');
        $report = $this->makeReport(['source' => 'school', 'institution_id' => $institution->id]);

        $this->patchJson("/api/v1/institutions/{$institution->id}/deactivate")
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('institutions', ['id' => $institution->id, 'is_active' => false]);
        $this->assertDatabaseHas('reports', ['id' => $report->id, 'institution_id' => $institution->id]);
        $this->assertSame(1, ActivityLog::where('action', 'institution_deactivated')->count());

        // Idempoten: menonaktifkan ulang tidak menambah log.
        $this->patchJson("/api/v1/institutions/{$institution->id}/deactivate")->assertOk();
        $this->assertSame(1, ActivityLog::where('action', 'institution_deactivated')->count());
    }

    public function test_deactivated_institution_disappears_from_public_list(): void
    {
        $this->actAsAdmin();
        $keep = $this->makeInstitution('KEEP');
        $gone = $this->makeInstitution('GONE');

        $this->getJson('/api/institutions')->assertJsonCount(2, 'data');

        $this->patchJson("/api/v1/institutions/{$gone->id}/deactivate")->assertOk();

        $this->getJson('/api/institutions')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $keep->id);
    }

    public function test_public_list_does_not_leak_management_fields(): void
    {
        $this->makeInstitution('PUB');

        $this->getJson('/api/institutions')
            ->assertOk()
            ->assertJsonMissingPath('data.0.code')
            ->assertJsonMissingPath('data.0.is_active');
    }

    public function test_reactivated_institution_returns_to_public_list(): void
    {
        $this->actAsAdmin();
        $institution = Institution::create(['name' => 'Balik', 'code' => 'BALIK', 'is_active' => false]);

        $this->getJson('/api/institutions')->assertJsonCount(0, 'data');

        $this->putJson("/api/v1/institutions/{$institution->id}", ['is_active' => true])->assertOk();

        $this->getJson('/api/institutions')->assertJsonCount(1, 'data');
    }
}
