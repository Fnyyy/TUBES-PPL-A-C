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
 * PBI-02: Lampiran bukti laporan (upload & preview aman).
 */
class ReportEvidenceTest extends TestCase
{
    use RefreshDatabase;
    use CreatesCounselors;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Storage::fake('public');
        $this->seedAccessControl();
    }

    private function submitWith(UploadedFile $file)
    {
        return $this->post('/api/reports', [
            'category_id' => Category::create(['name' => 'Cyberbullying'])->id,
            'description' => 'Tangkapan layar pesan ancaman yang dikirim berulang kali di media sosial.',
            'photo' => $file,
        ], ['Accept' => 'application/json']);
    }

    public function test_image_evidence_is_stored_on_private_disk(): void
    {
        $this->submitWith(UploadedFile::fake()->image('chat.png'))->assertCreated();

        $path = Report::first()->photo_path;
        $this->assertStringStartsWith('reports/evidence/', $path);
        Storage::disk('local')->assertExists($path);
        Storage::disk('public')->assertMissing($path);
    }

    public function test_pdf_evidence_is_accepted(): void
    {
        $this->submitWith(UploadedFile::fake()->create('bukti.pdf', 200, 'application/pdf'))
            ->assertCreated();
    }

    public function test_unsupported_file_type_is_rejected(): void
    {
        $this->submitWith(UploadedFile::fake()->create('skrip.exe', 10, 'application/octet-stream'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('photo');
    }

    public function test_file_larger_than_5mb_is_rejected(): void
    {
        $this->submitWith(UploadedFile::fake()->image('besar.jpg')->size(5121))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('photo');
    }

    public function test_authorized_counselor_can_view_evidence(): void
    {
        $this->submitWith(UploadedFile::fake()->image('chat.png'))->assertCreated();
        $report = Report::first();

        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $response = $this->get("/api/reports/{$report->id}/evidence");
        $response->assertOk();
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
    }

    public function test_guest_cannot_view_evidence(): void
    {
        $this->submitWith(UploadedFile::fake()->image('chat.png'))->assertCreated();

        $this->getJson('/api/reports/' . Report::first()->id . '/evidence')->assertUnauthorized();
    }

    public function test_counselor_outside_scope_cannot_view_evidence(): void
    {
        $school = $this->makeInstitution();
        $report = $this->makeReport([
            'source' => 'school',
            'institution_id' => $school->id,
            'photo_path' => 'reports/evidence/rahasia.png',
        ]);
        Storage::disk('local')->put('reports/evidence/rahasia.png', 'isi');

        Sanctum::actingAs($this->makeUserWithRole('public_counselor'));

        $this->getJson("/api/reports/{$report->id}/evidence")->assertNotFound();
    }

    public function test_report_without_evidence_returns_404(): void
    {
        $report = $this->makeReport();
        Sanctum::actingAs($this->makeUserWithRole('super_admin'));

        $this->getJson("/api/reports/{$report->id}/evidence")->assertNotFound();
    }
}
