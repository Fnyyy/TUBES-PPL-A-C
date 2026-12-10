<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Institution;
use App\Models\Report;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * PBI-01: Formulir laporan perundungan anonim.
 */
class ReportSubmissionTest extends TestCase
{
    use RefreshDatabase;

    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();
        $this->category = Category::create(['name' => 'Perundungan Verbal']);
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'category_id' => $this->category->id,
            'severity' => 'Sedang',
            'description' => 'Saya terus diejek di grup kelas setiap hari selama dua minggu terakhir.',
        ], $overrides);
    }

    public function test_public_report_is_created_with_tracking_code(): void
    {
        $response = $this->postJson('/api/reports', $this->payload());

        $response->assertCreated()->assertJsonStructure(['message', 'tracking_code']);

        $code = $response->json('tracking_code');
        $this->assertMatchesRegularExpression('/^[A-Z0-9]{6}$/', $code);

        $this->assertDatabaseHas('reports', [
            'tracking_code' => $code,
            'source' => 'public',
            'institution_id' => null,
            'status' => 'Pending',
        ]);
    }

    public function test_tracking_codes_are_unique(): void
    {
        $first = $this->postJson('/api/reports', $this->payload())->json('tracking_code');
        $second = $this->postJson('/api/reports', $this->payload())->json('tracking_code');

        $this->assertNotSame($first, $second);
    }

    public function test_description_must_be_at_least_30_characters(): void
    {
        $this->postJson('/api/reports', $this->payload(['description' => 'Terlalu pendek.']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('description');

        $this->assertSame(0, Report::count());
    }

    public function test_incident_date_cannot_be_in_the_future(): void
    {
        $this->postJson('/api/reports', $this->payload(['incident_date' => now()->addDay()->toDateString()]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('incident_date');
    }

    public function test_school_report_requires_an_institution(): void
    {
        $this->postJson('/api/reports', $this->payload(['source' => 'school']))
            ->assertUnprocessable();

        $this->assertSame(0, Report::count());
    }

    public function test_school_report_rejects_inactive_institution(): void
    {
        $inactive = Institution::create([
            'name' => 'Sekolah Nonaktif',
            'code' => 'NONAKTIF',
            'is_active' => false,
        ]);

        $this->postJson('/api/reports', $this->payload([
            'source' => 'school',
            'institution_id' => $inactive->id,
        ]))->assertUnprocessable();
    }

    public function test_school_report_is_routed_to_active_institution(): void
    {
        $school = Institution::create([
            'name' => 'SMA Negeri 1 Bandung',
            'code' => 'SMAN-1-BDG',
            'is_active' => true,
        ]);

        $this->postJson('/api/reports', $this->payload([
            'source' => 'school',
            'institution_id' => $school->id,
        ]))->assertCreated();

        $this->assertDatabaseHas('reports', [
            'source' => 'school',
            'institution_id' => $school->id,
        ]);
    }

    public function test_public_report_ignores_institution_id(): void
    {
        $school = Institution::create(['name' => 'SMA X', 'code' => 'SMA-X', 'is_active' => true]);

        $this->postJson('/api/reports', $this->payload([
            'source' => 'public',
            'institution_id' => $school->id,
        ]))->assertCreated();

        $this->assertDatabaseHas('reports', ['source' => 'public', 'institution_id' => null]);
    }

    public function test_public_institution_list_only_shows_active_ones(): void
    {
        Institution::create(['name' => 'Aktif', 'code' => 'AKTIF', 'is_active' => true]);
        Institution::create(['name' => 'Nonaktif', 'code' => 'OFF', 'is_active' => false]);

        $this->getJson('/api/institutions')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Aktif');
    }

    public function test_inactive_category_is_rejected(): void
    {
        $inactive = Category::create(['name' => 'Kategori Lama', 'is_active' => false]);

        $this->postJson('/api/reports', $this->payload(['category_id' => $inactive->id]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('category_id');

        $this->assertDatabaseCount('reports', 0);
    }

    public function test_track_endpoint_is_rate_limited(): void
    {
        for ($i = 0; $i < 30; $i++) {
            $this->getJson('/api/reports/track/ZZZZZZ')->assertNotFound();
        }

        $this->getJson('/api/reports/track/ZZZZZZ')->assertStatus(429);
    }
}
