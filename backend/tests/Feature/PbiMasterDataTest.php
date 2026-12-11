<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\EmergencyContact;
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
            'name' => 'Call Center 112',
            'phone_number' => '112',
            'service_type' => 'Darurat Umum',
            'operating_hours' => '24 Jam',
            'description' => 'Layanan darurat nasional',
            'is_active' => true,
        ]);

        $this->getJson('/api/categories')
            ->assertStatus(200)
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

    public function test_admin_can_create_update_and_delete_severity_level_pbi_05(): void
    {
        $this->actingAsAdmin();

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
    }

    public function test_admin_can_create_update_and_delete_emergency_contact_pbi_06(): void
    {
        $this->actingAsAdmin();

        $createRes = $this->postJson('/api/admin/emergency-contacts', [
            'name' => 'SAPA 129',
            'phone_number' => '081234567890',
            'service_type' => 'Perlindungan Anak',
            'operating_hours' => '24 Jam',
            'description' => 'Pendampingan korban kekerasan',
            'is_active' => true,
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.phone_number', '+6281234567890');

        $id = $createRes->json('data.id');

        $this->putJson("/api/admin/emergency-contacts/{$id}", [
            'operating_hours' => 'Senin - Jumat (08.00 - 17.00 WIB)',
        ])->assertStatus(200)
            ->assertJsonPath('data.operating_hours', 'Senin - Jumat (08.00 - 17.00 WIB)');

        $this->deleteJson("/api/admin/emergency-contacts/{$id}")
            ->assertStatus(200)
            ->assertJsonPath('success', true);
    }
}