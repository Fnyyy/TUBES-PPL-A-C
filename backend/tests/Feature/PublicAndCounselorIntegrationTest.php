<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Category;
use App\Models\CounselingNote;
use App\Models\MoodOption;
use App\Models\PeerSupporter;
use App\Models\Report;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PublicAndCounselorIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function makeStaff(string $role = 'admin', string $emailSuffix = '1'): User
    {
        return User::create([
            'name'     => "Konselor YouthHeal {$emailSuffix}",
            'email'    => "konselor.{$role}.{$emailSuffix}." . uniqid() . '@sekolah.ac.id',
            'password' => bcrypt('password'),
            'role'     => $role,
        ]);
    }

    public function test_public_categories_endpoint_hides_inactive_categories(): void
    {
        Category::create([
            'name'        => 'Perundungan Fisik',
            'slug'        => 'perundungan-fisik',
            'description' => 'Kekerasan fisik langsung terhadap siswa.',
            'is_active'   => true,
        ]);

        Category::create([
            'name'        => 'Kategori Arsip Lama',
            'slug'        => 'kategori-arsip-lama',
            'description' => 'Sudah tidak dipakai pada formulir publik.',
            'is_active'   => false,
        ]);

        $res = $this->getJson('/api/categories?is_active=true');
        $res->assertOk();

        $payload = $res->json('data') ?? $res->json();
        $names = collect($payload)->pluck('name')->all();

        $this->assertContains('Perundungan Fisik', $names);
        $this->assertNotContains('Kategori Arsip Lama', $names);
    }

    public function test_anonymous_report_submission_rejects_short_description_and_inactive_category(): void
    {
        $activeCat = Category::create([
            'name'      => 'Perundungan Verbal',
            'slug'      => 'perundungan-verbal',
            'is_active' => true,
        ]);

        $inactiveCat = Category::create([
            'name'      => 'Kategori Nonaktif',
            'slug'      => 'kategori-nonaktif',
            'is_active' => false,
        ]);

        // Kronologi terlalu pendek (< 30 karakter)
        $this->postJson('/api/reports', [
            'category_id' => $activeCat->id,
            'severity'    => 'Sedang',
            'description' => 'Terlalu singkat.',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['description']);

        // Kategori nonaktif harus ditolak
        $this->postJson('/api/reports', [
            'category_id' => $inactiveCat->id,
            'severity'    => 'Sedang',
            'description' => 'Kronologi lengkap kejadian perundungan yang memenuhi batas minimal tiga puluh karakter.',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['category_id']);
    }

    public function test_anonymous_report_generates_six_char_ticket_and_can_be_tracked_publicly(): void
    {
        $cat = Category::create([
            'name'      => 'Perundungan Siber',
            'slug'      => 'perundungan-siber',
            'is_active' => true,
        ]);

        $submit = $this->postJson('/api/reports', [
            'category_id'       => $cat->id,
            'severity'          => 'Parah',
            'description'       => 'Akun anonim menyebarkan foto editan merendahkan di grup pesan angkatan selama tiga hari berturut-turut.',
            'perpetrator'       => 'Akun @anon_kelas11',
            'incident_location' => 'Grup Pesan Angkatan',
        ]);

        $submit->assertCreated();
        $code = $submit->json('tracking_code') ?? $submit->json('data.tracking_code');

        $this->assertIsString($code);
        $this->assertSame(6, strlen($code));

        $track = $this->getJson("/api/reports/track/{$code}");
        $track->assertOk()
            ->assertJsonPath('report.tracking_code', $code)
            ->assertJsonPath('report.status', 'Pending');

        $this->getJson('/api/reports/track/ZZ9999')->assertNotFound();
    }

    public function test_public_mood_options_and_anonymous_mood_logging_flow(): void
    {
        $activeMood = MoodOption::create([
            'label'      => 'Tenang',
            'emoji'      => '😌',
            'color'      => '#0EA5E9',
            'is_active'  => true,
            'sort_order' => 1,
        ]);

        MoodOption::create([
            'label'      => 'Opsi Disembunyikan',
            'emoji'      => '😶',
            'color'      => '#64748B',
            'is_active'  => false,
            'sort_order' => 2,
        ]);

        $list = $this->getJson('/api/mood-options');
        $list->assertOk();
        $labels = collect($list->json('data') ?? $list->json())->pluck('label')->all();
        $this->assertContains('Tenang', $labels);
        $this->assertNotContains('Opsi Disembunyikan', $labels);

        $logRes = $this->postJson('/api/mood-logs', [
            'mood_option_id' => $activeMood->id,
        ]);
        $logRes->assertStatus(201);

        Sanctum::actingAs($this->makeStaff('admin'));
        $stats = $this->getJson('/api/admin/mood-stats');
        $stats->assertOk()
            ->assertJsonStructure(['summary', 'trend', 'total']);
        $this->assertGreaterThanOrEqual(1, $stats->json('total'));
    }

    public function test_counseling_notes_support_creation_search_and_append_only_addendums(): void
    {
        $counselor = $this->makeStaff('staff', 'bk');
        Sanctum::actingAs($counselor);

        $create = $this->postJson('/api/counseling-notes', [
            'student_name' => 'Siswa Inisial R.K. (Kelas XI-2)',
            'session_date' => '2026-12-01',
            'content'      => 'Siswa menyampaikan kecemasan saat jam olahraga karena sering diejek kelompok teman sekelas.',
        ]);

        $create->assertCreated();
        $noteId = $create->json('id') ?? $create->json('data.id');
        $originalContent = $create->json('content') ?? $create->json('data.content');

        $addendum = $this->postJson("/api/counseling-notes/{$noteId}/addendum", [
            'content' => 'Sesi evaluasi pekan kedua: guru olahraga telah mengatur ulang pembagian kelompok secara suportif.',
        ]);
        $addendum->assertOk();

        $detail = $this->getJson("/api/counseling-notes/{$noteId}");
        $detail->assertOk();

        $noteData = $detail->json('data') ?? $detail->json();
        $this->assertSame($originalContent, $noteData['content']);
        $this->assertCount(1, $noteData['addendums']);

        $search = $this->getJson('/api/counseling-notes?search=R.K.');
        $search->assertOk();
        $this->assertGreaterThanOrEqual(1, $search->json('total'));
    }

    public function test_tag_management_crud_and_public_listing(): void
    {
        Sanctum::actingAs($this->makeStaff('admin'));

        $created = $this->postJson('/api/admin/tags', [
            'name' => 'Kesehatan Mental Remaja',
        ]);
        $created->assertCreated();
        $tagId = $created->json('data.id');

        $this->getJson('/api/tags')
            ->assertOk()
            ->assertJsonFragment(['name' => 'Kesehatan Mental Remaja']);

        $this->patchJson("/api/admin/tags/{$tagId}", [
            'name' => 'Dukungan Emosional Siswa',
        ])->assertOk()
            ->assertJsonPath('data.name', 'Dukungan Emosional Siswa');

        $this->deleteJson("/api/admin/tags/{$tagId}")->assertOk();
        $this->assertDatabaseMissing('tags', ['id' => $tagId]);
    }

    public function test_active_announcements_filter_by_publication_window_and_active_flag(): void
    {
        $admin = $this->makeStaff('admin');

        Announcement::create([
            'user_id'      => $admin->id,
            'title'        => 'Kampanye Aktif Pekan Ini',
            'content'      => 'Posko konseling sebaya dibuka setiap jam istirahat kedua.',
            'category'     => 'kampanye',
            'partner_name' => 'Tim BK Sekolah',
            'start_date'   => now()->subDays(2)->toDateString(),
            'end_date'     => now()->addDays(5)->toDateString(),
            'is_active'    => true,
        ]);

        Announcement::create([
            'user_id'    => $admin->id,
            'title'      => 'Pengumuman Sudah Berakhir',
            'content'    => 'Kegiatan bulan lalu yang telah selesai.',
            'category'   => 'umum',
            'start_date' => now()->subDays(20)->toDateString(),
            'end_date'   => now()->subDays(10)->toDateString(),
            'is_active'  => true,
        ]);

        $res = $this->getJson('/api/announcements/active');
        $res->assertOk();
        $titles = collect($res->json('data') ?? $res->json())->pluck('title')->all();

        $this->assertContains('Kampanye Aktif Pekan Ini', $titles);
        $this->assertNotContains('Pengumuman Sudah Berakhir', $titles);
    }

    public function test_public_peer_supporter_registration_stores_pending_application(): void
    {
        $res = $this->postJson('/api/v1/peer-supporters', [
            'name'                     => 'Alya Rahmadani',
            'email'                    => 'alya.rahmadani.' . uniqid() . '@siswa.sch.id',
            'phone'                    => '081298765432',
            'institution'              => 'SMAN 4 Bandung',
            'motivation'               => 'Saya ingin membantu teman-teman sebaya agar berani melapor dan mendapatkan dukungan psikologis awal yang aman.',
            'code_of_conduct_accepted' => true,
        ]);

        $this->assertTrue(in_array($res->status(), [200, 201], true));
        $this->assertGreaterThanOrEqual(1, PeerSupporter::where('name', 'Alya Rahmadani')->count());
    }
}
