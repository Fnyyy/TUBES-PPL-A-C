<?php

namespace Tests\Feature;

use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TestimonialTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement("SET TIME ZONE 'UTC'");
        }
    }

    private function makeStaff(string $role = 'staff'): User
    {
        return User::create([
            'name' => 'Staf Konseling',
            'email' => $role . uniqid() . '@youthheal.test',
            'password' => Hash::make('password'),
            'role' => $role,
        ]);
    }

    private function makeTestimonial(array $overrides = []): Testimonial
    {
        return Testimonial::create(array_merge([
            'author_alias' => 'Siswa Anonim',
            'content' => 'Cerita pemulihan yang menjaga identitas tetap aman.',
            'published_at' => now()->toDateString(),
            'publish_at' => null,
            'featured' => false,
            'is_draft' => false,
        ], $overrides));
    }

    private function validPayload(array $overrides = []): array
    {
        return array_merge([
            'author_alias' => '  Siswa Anonim  ',
            'content' => '  Cerita pemulihan anonim yang sudah diperiksa dengan teliti.  ',
            'published_at' => now()->toDateString(),
        ], $overrides);
    }

    public function test_guest_cannot_access_any_staff_testimonial_endpoint(): void
    {
        $testimonial = $this->makeTestimonial();

        $this->getJson('/api/staff/testimonials')->assertUnauthorized();
        $this->postJson('/api/staff/testimonials', $this->validPayload())->assertUnauthorized();
        $this->putJson("/api/staff/testimonials/{$testimonial->id}", ['content' => 'Koreksi cerita anonim yang cukup panjang.'])->assertUnauthorized();
        $this->deleteJson("/api/staff/testimonials/{$testimonial->id}")->assertUnauthorized();
        $this->postJson("/api/staff/testimonials/{$testimonial->id}/restore")->assertUnauthorized();
        $this->deleteJson("/api/staff/testimonials/{$testimonial->id}/permanent")->assertUnauthorized();
        $this->deleteJson('/api/staff/testimonials/trash')->assertUnauthorized();
    }

    public function test_staff_can_create_a_trimmed_testimonial_with_publication_options(): void
    {
        $staff = $this->makeStaff();
        Sanctum::actingAs($staff);
        $publishAt = now()->addHour()->startOfSecond()->utc()->toISOString();

        $this->postJson('/api/staff/testimonials', $this->validPayload([
            'published_at' => now()->addHour()->toDateString(),
            'publish_at' => $publishAt,
            'featured' => true,
        ]))
            ->assertCreated()
            ->assertJsonPath('data.author_alias', 'Siswa Anonim')
            ->assertJsonPath('data.content', 'Cerita pemulihan anonim yang sudah diperiksa dengan teliti.')
            ->assertJsonPath('data.status', 'scheduled')
            ->assertJsonPath('data.featured', true)
            ->assertJsonPath('data.publish_at', $publishAt);

        $this->assertDatabaseHas('testimonials', [
            'user_id' => $staff->id,
            'author_alias' => 'Siswa Anonim',
            'featured' => true,
            'is_draft' => false,
        ]);
    }

    public function test_store_validation_rejects_blank_text_invalid_dates_and_invalid_flags(): void
    {
        Sanctum::actingAs($this->makeStaff());

        $this->postJson('/api/staff/testimonials', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['author_alias', 'content', 'published_at']);

        $this->postJson('/api/staff/testimonials', $this->validPayload([
            'author_alias' => '  ',
            'content' => '     ',
            'published_at' => 'not-a-date',
            'publish_at' => 'not-a-timestamp',
            'featured' => 'sometimes',
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['author_alias', 'content', 'published_at', 'publish_at', 'featured']);
    }

    public function test_public_endpoint_hides_drafts_future_posts_trashed_posts_and_staff_fields(): void
    {
        $staff = $this->makeStaff();
        $published = $this->makeTestimonial([
            'user_id' => $staff->id,
            'published_at' => now()->subDay()->toDateString(),
            'publish_at' => now()->subDay(),
        ]);
        $this->makeTestimonial([
            'published_at' => now()->addDay()->toDateString(),
            'publish_at' => now()->addDay(),
        ]);
        $this->makeTestimonial([
            'is_draft' => true,
            'published_at' => now()->subDay()->toDateString(),
            'publish_at' => now()->subDay(),
        ]);
        $trashed = $this->makeTestimonial([
            'published_at' => now()->subDay()->toDateString(),
            'publish_at' => now()->subDay(),
        ]);
        $trashed->delete();

        $this->getJson('/api/testimonials')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $published->id)
            ->assertJsonMissingPath('data.0.author')
            ->assertJsonMissingPath('data.0.deleted_at');
    }

    public function test_publication_honors_the_exact_scheduled_instant(): void
    {
        $this->travelTo(now()->setDate(2026, 6, 1)->setTime(12, 0, 0));
        $alreadyPublished = $this->makeTestimonial([
            'published_at' => '2026-06-01',
            'publish_at' => '2026-06-01T11:59:59+00:00',
        ]);
        $atPublishTime = $this->makeTestimonial([
            'published_at' => '2026-06-01',
            'publish_at' => '2026-06-01T12:00:00+00:00',
        ]);
        $oneSecondLater = $this->makeTestimonial([
            'published_at' => '2026-06-01',
            'publish_at' => '2026-06-01T12:00:01+00:00',
        ]);
        $this->getJson('/api/testimonials')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment(['id' => $alreadyPublished->id])
            ->assertJsonFragment(['id' => $atPublishTime->id])
            ->assertJsonMissing(['id' => $oneSecondLater->id]);
    }

    public function test_testimonial_routes_normalize_postgres_session_timezone(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            $this->markTestSkipped('PostgreSQL-specific connection timezone behavior.');
        }

        DB::statement("SET TIME ZONE 'Asia/Bangkok'");

        $this->getJson('/api/testimonials')->assertOk();

        $this->assertSame('UTC', DB::selectOne('show timezone')->TimeZone);
    }

    public function test_featured_testimonials_are_returned_before_regular_testimonials(): void
    {
        $regular = $this->makeTestimonial(['author_alias' => 'Cerita Biasa']);
        $featured = $this->makeTestimonial(['author_alias' => 'Cerita Pilihan', 'featured' => true]);

        $this->getJson('/api/testimonials')
            ->assertOk()
            ->assertJsonPath('data.0.id', $featured->id)
            ->assertJsonPath('data.1.id', $regular->id)
            ->assertJsonPath('data.0.featured', true);
    }

    public function test_staff_can_search_and_view_only_trashed_testimonials_in_trash(): void
    {
        $staff = $this->makeStaff();
        Sanctum::actingAs($staff);
        $active = $this->makeTestimonial(['author_alias' => 'Cerita Aktif']);
        $trashed = $this->makeTestimonial(['author_alias' => 'Cerita di Sampah']);
        $trashed->delete();

        $this->getJson('/api/staff/testimonials?search=aktif')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $active->id);

        $this->getJson('/api/staff/testimonials?trash=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $trashed->id)
            ->assertJsonPath('data.0.deleted_at', fn ($value) => is_string($value));
    }

    public function test_update_trims_fields_and_can_change_schedule_feature_and_draft_state(): void
    {
        Sanctum::actingAs($this->makeStaff());
        $testimonial = $this->makeTestimonial();
        $publishAt = now()->addDays(2)->setTime(9, 30)->utc()->toISOString();

        $this->putJson("/api/staff/testimonials/{$testimonial->id}", [
            'author_alias' => '  Alumni Anonim ',
            'content' => '  Cerita yang telah dikoreksi dan siap disimpan sebagai draf.  ',
            'published_at' => now()->addDays(2)->toDateString(),
            'publish_at' => $publishAt,
            'featured' => true,
            'is_draft' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.author_alias', 'Alumni Anonim')
            ->assertJsonPath('data.content', 'Cerita yang telah dikoreksi dan siap disimpan sebagai draf.')
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.featured', true)
            ->assertJsonPath('data.publish_at', $publishAt);

        $this->assertDatabaseHas('testimonials', [
            'id' => $testimonial->id,
            'is_draft' => true,
            'featured' => true,
        ]);
    }

    public function test_update_rejects_invalid_partial_values_and_unknown_ids(): void
    {
        Sanctum::actingAs($this->makeStaff());
        $testimonial = $this->makeTestimonial();

        $this->putJson("/api/staff/testimonials/{$testimonial->id}", [
            'content' => 'short',
            'publish_at' => 'invalid',
            'is_draft' => 'maybe',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['content', 'publish_at', 'is_draft']);

        $this->putJson('/api/staff/testimonials/99999', ['content' => 'A valid correction to a missing story.'])->assertNotFound();
    }

    public function test_delete_moves_to_trash_and_restore_makes_testimonial_available_again(): void
    {
        $staff = $this->makeStaff();
        Sanctum::actingAs($staff);
        $testimonial = $this->makeTestimonial([
            'published_at' => now()->subDay()->toDateString(),
            'publish_at' => now()->subDay(),
        ]);

        $this->deleteJson("/api/staff/testimonials/{$testimonial->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Testimoni dipindahkan ke sampah.');
        $this->assertSoftDeleted('testimonials', ['id' => $testimonial->id]);
        $this->getJson('/api/testimonials')->assertJsonMissing(['id' => $testimonial->id]);

        $this->postJson("/api/staff/testimonials/{$testimonial->id}/restore")
            ->assertOk()
            ->assertJsonPath('data.id', $testimonial->id);
        $this->assertDatabaseHas('testimonials', ['id' => $testimonial->id, 'deleted_at' => null]);
    }

    public function test_update_delete_and_restore_handle_missing_or_wrong_state_ids(): void
    {
        Sanctum::actingAs($this->makeStaff());
        $testimonial = $this->makeTestimonial();

        $this->putJson('/api/staff/testimonials/99999', ['content' => 'A valid correction for an item that does not exist.'])->assertNotFound();
        $this->deleteJson('/api/staff/testimonials/99999')->assertNotFound();
        $this->postJson('/api/staff/testimonials/99999/restore')->assertNotFound();
        $this->postJson("/api/staff/testimonials/{$testimonial->id}/restore")->assertNotFound();

        $testimonial->delete();
        $this->deleteJson("/api/staff/testimonials/{$testimonial->id}")->assertNotFound();
    }

    public function test_staff_can_permanently_delete_only_a_trashed_testimonial(): void
    {
        Sanctum::actingAs($this->makeStaff());
        $trashed = $this->makeTestimonial();
        $active = $this->makeTestimonial(['author_alias' => 'Cerita yang tetap aktif']);
        $trashed->delete();

        $this->deleteJson("/api/staff/testimonials/{$trashed->id}/permanent")
            ->assertOk()
            ->assertJsonPath('message', 'Testimoni dihapus permanen.');
        $this->assertDatabaseMissing('testimonials', ['id' => $trashed->id]);

        $this->deleteJson("/api/staff/testimonials/{$active->id}/permanent")->assertNotFound();
        $this->assertDatabaseHas('testimonials', ['id' => $active->id, 'deleted_at' => null]);
        $this->deleteJson('/api/staff/testimonials/99999/permanent')->assertNotFound();
    }

    public function test_staff_can_empty_trash_without_deleting_active_testimonials(): void
    {
        Sanctum::actingAs($this->makeStaff());
        $first = $this->makeTestimonial();
        $second = $this->makeTestimonial(['author_alias' => 'Cerita kedua di sampah']);
        $active = $this->makeTestimonial(['author_alias' => 'Cerita aktif']);
        $first->delete();
        $second->delete();

        $this->deleteJson('/api/staff/testimonials/trash')
            ->assertOk()
            ->assertJsonPath('deleted_count', 2);
        $this->assertDatabaseMissing('testimonials', ['id' => $first->id]);
        $this->assertDatabaseMissing('testimonials', ['id' => $second->id]);
        $this->assertDatabaseHas('testimonials', ['id' => $active->id, 'deleted_at' => null]);

        $this->deleteJson('/api/staff/testimonials/trash')
            ->assertOk()
            ->assertJsonPath('deleted_count', 0)
            ->assertJsonPath('message', 'Sampah testimoni sudah kosong.');
    }
}
