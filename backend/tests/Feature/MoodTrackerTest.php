<?php

namespace Tests\Feature;

use App\Models\MoodLog;
use App\Models\MoodOption;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Automated Feature Test untuk PBI-16: CRUD Sistem Pemantauan Kondisi Emosional (Mood Tracker).
 * Menggunakan DatabaseTransactions agar seluruh perubahan uji otomatis di-rollback.
 */
class MoodTrackerTest extends TestCase
{
    use DatabaseTransactions;

    private function actingAsAdmin(): User
    {
        $admin = User::create([
            'name'     => 'Admin Uji Mood',
            'email'    => 'admin.mood.' . uniqid() . '@sekolah.ac.id',
            'password' => bcrypt('password'),
            'role'     => 'admin',
        ]);

        Sanctum::actingAs($admin);

        return $admin;
    }

    public function test_public_only_receives_active_mood_options(): void
    {
        $active = MoodOption::create([
            'label'      => 'Tenang Uji',
            'emoji'      => '😌',
            'color'      => '#38bdf8',
            'is_active'  => true,
            'sort_order' => 1,
        ]);

        $inactive = MoodOption::create([
            'label'      => 'Nonaktif Uji',
            'emoji'      => '🫥',
            'color'      => '#94a3b8',
            'is_active'  => false,
            'sort_order' => 2,
        ]);

        $response = $this->getJson('/api/mood-options');

        $response->assertOk()
            ->assertJsonFragment(['id' => $active->id, 'label' => 'Tenang Uji'])
            ->assertJsonMissing(['id' => $inactive->id, 'label' => 'Nonaktif Uji']);
    }

    public function test_student_can_log_active_mood_anonymously(): void
    {
        $option = MoodOption::create([
            'label'      => 'Bersemangat Uji',
            'emoji'      => '🤩',
            'color'      => '#10b981',
            'is_active'  => true,
            'sort_order' => 1,
        ]);

        $response = $this->postJson('/api/mood-logs', [
            'mood_option_id' => $option->id,
        ]);

        $response->assertCreated()
            ->assertJsonFragment(['message' => 'Mood tercatat.']);

        $this->assertDatabaseHas('mood_logs', [
            'mood_option_id' => $option->id,
        ]);
    }

    public function test_student_cannot_log_inactive_mood_option(): void
    {
        $inactive = MoodOption::create([
            'label'      => 'Mood Mati Uji',
            'emoji'      => '😶',
            'color'      => '#64748b',
            'is_active'  => false,
            'sort_order' => 9,
        ]);

        $this->postJson('/api/mood-logs', [
            'mood_option_id' => $inactive->id,
        ])->assertNotFound();
    }

    public function test_unauthenticated_user_cannot_access_admin_mood_endpoints(): void
    {
        $this->getJson('/api/admin/mood-options')->assertUnauthorized();
        $this->postJson('/api/admin/mood-options', ['label' => 'Tes', 'emoji' => '😊'])->assertUnauthorized();
        $this->getJson('/api/admin/mood-stats')->assertUnauthorized();
    }

    public function test_admin_can_create_update_toggle_and_delete_mood_option(): void
    {
        $this->actingAsAdmin();

        // CREATE
        $createRes = $this->postJson('/api/admin/mood-options', [
            'label'      => 'Lelah Uji',
            'emoji'      => '😴',
            'color'      => '#8b5cf6',
            'sort_order' => 5,
        ]);

        $createRes->assertCreated()
            ->assertJsonFragment(['label' => 'Lelah Uji', 'emoji' => '😴']);

        $optionId = $createRes->json('id');

        // UPDATE label & nonaktifkan
        $updateRes = $this->putJson("/api/admin/mood-options/{$optionId}", [
            'label'     => 'Lelah Sekali Uji',
            'is_active' => false,
        ]);

        $updateRes->assertOk()
            ->assertJsonFragment(['label' => 'Lelah Sekali Uji', 'is_active' => false]);

        // READ admin tetap melihat yang nonaktif
        $this->getJson('/api/admin/mood-options')
            ->assertOk()
            ->assertJsonFragment(['id' => $optionId, 'is_active' => false]);

        // DELETE
        $this->deleteJson("/api/admin/mood-options/{$optionId}")
            ->assertOk()
            ->assertJsonFragment(['message' => 'Opsi mood dihapus.']);

        $this->assertDatabaseMissing('mood_options', ['id' => $optionId]);
    }

    public function test_admin_can_view_mood_stats_with_date_range_filter(): void
    {
        $this->actingAsAdmin();

        $option = MoodOption::create([
            'label'      => 'Tertekan Uji',
            'emoji'      => '😔',
            'color'      => '#ef4444',
            'is_active'  => true,
            'sort_order' => 1,
        ]);

        MoodLog::create(['mood_option_id' => $option->id, 'logged_at' => now()]);
        MoodLog::create(['mood_option_id' => $option->id, 'logged_at' => now()->subDays(10)]);

        $today = now()->toDateString();

        // Filter hari ini saja -> hanya 1 log untuk opsi uji
        $res = $this->getJson("/api/admin/mood-stats?start_date={$today}&end_date={$today}");
        $res->assertOk()
            ->assertJsonStructure(['summary', 'trend', 'total'])
            ->assertJsonFragment(['id' => $option->id, 'total' => 1]);

        // Validasi rentang tanggal terbalik ditolak 422
        $yesterday = now()->subDay()->toDateString();
        $this->getJson("/api/admin/mood-stats?start_date={$today}&end_date={$yesterday}")
            ->assertUnprocessable();
    }
}
