<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\EmergencyContact;
use App\Models\Report;
use App\Models\SeverityLevel;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PbiMasterDataTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsAdmin(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        return $user;
    }

    public function test_can_list_public_categories_severity_levels_and_emergency_contacts(): void
    {
        Category::create([
            'name' => 'Perundungan Verbal',
            'slug' => 'perundungan-verbal',
            'description' => 'Ejekan dan hinaan lisan',
            'is_active' => true,
        ]);

        SeverityLevel::create([
            'name' => 'Tinggi',
            'level_order' => 3,
            'badge_color' => '#f97316',
            'description' => 'Perlu penanganan cepat',
            'is_active' => true,
        ]);

        EmergencyContact::create([
            'institution_name' => 'Call Center 112',
            'phone_number' => '112',
            'operational_hours' => '24 Jam',
            'description' => 'Layanan darurat nasional',
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/categories');

        

$response->assertStatus(200)
    ->assertJsonPath('success', true);

        $this->getJson('/api/severity-levels')
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->getJson('/api/emergency-contacts')
            ->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_admin_can_create_update_and_delete_category_pbi_04(): void
    {
        $this->actingAsAdmin();

        $createRes = $this->postJson('/api/admin/categories', [
            'name' => 'Perundungan Siber',
            'description' => 'Gangguan melalui media sosial atau pesan daring',
            'is_active' => true,
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.slug', 'perundungan-siber');

        $id = $createRes->json('data.id');

        $this->putJson("/api/admin/categories/{$id}", [
            'name' => 'Perundungan Siber (Cyberbullying)',
            'is_active' => false,
        ])->assertStatus(200)
            ->assertJsonPath('data.is_active', false);

        $this->deleteJson("/api/admin/categories/{$id}")
            ->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_used_category_cannot_be_deleted_but_can_be_deactivated_pbi_04(): void
    {
        $this->actingAsAdmin();

        $category = Category::create([
            'name' => 'Perundungan Relasional',
            'slug' => 'perundungan-relasional',
            'description' => 'Pengucilan sosial',
            'is_active' => true,
        ]);

        $report = Report::create([
            'category_id' => $category->id,
            'source' => 'public',
            'description' => 'Kronologi laporan siswa yang sudah tercatat pada kategori ini.',
        ]);

        $this->deleteJson("/api/admin/categories/{$category->id}")
            ->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('reports', ['id' => $report->id]);

        $this->patchJson("/api/admin/categories/{$category->id}/toggle-status")
            ->assertStatus(200)
            ->assertJsonPath('data.is_active', false);
    }

    public function test_admin_can_create_update_and_delete_severity_level_pbi_05(): void
    {
        $this->actingAsAdmin();

        $baseline = SeverityLevel::create([
            'name' => 'Ringan',
            'level_order' => 1,
            'badge_color' => '#22c55e',
            'description' => 'Level dasar aktif',
            'is_active' => true,
        ]);

        $createRes = $this->postJson('/api/admin/severity-levels', [
            'name' => 'Kritis',
            'level_order' => 4,
            'badge_color' => '#dc2626',
            'description' => 'Ancaman keselamatan langsung',
            'is_active' => true,
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.level_order', 4);

        $id = $createRes->json('data.id');

        $this->putJson("/api/admin/severity-levels/{$id}", [
            'level_order' => 5,
            'badge_color' => '#991b1b',
        ])->assertStatus(200)
            ->assertJsonPath('data.level_order', 5);

        $this->deleteJson("/api/admin/severity-levels/{$id}")
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        // PBI-05: minimal satu level aktif harus tetap tersedia.
        $this->deleteJson("/api/admin/severity-levels/{$baseline->id}")
            ->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->patchJson("/api/admin/severity-levels/{$baseline->id}/toggle-status")
            ->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_admin_can_create_update_and_delete_emergency_contact_pbi_06(): void
    {
        $this->actingAsAdmin();

        $createRes = $this->postJson('/api/admin/emergency-contacts', [
            'institution_name' => 'SAPA 129',
            'phone_number' => '081234567890',
            'operational_hours' => '24 Jam',
            'description' => 'Pendampingan korban kekerasan',
            'is_active' => true,
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.phone_number', '+6281234567890');

        $id = $createRes->json('data.id');

        $this->putJson("/api/admin/emergency-contacts/{$id}", [
            'operational_hours' => 'Senin - Jumat (08.00 - 17.00 WIB)',
        ])->assertStatus(200)
            ->assertJsonPath('data.operational_hours', 'Senin - Jumat (08.00 - 17.00 WIB)');

        $this->deleteJson("/api/admin/emergency-contacts/{$id}")
            ->assertStatus(200)
            ->assertJsonPath('success', true);
    }
}