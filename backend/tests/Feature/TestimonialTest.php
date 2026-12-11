<?php

namespace Tests\Feature;

use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TestimonialTest extends TestCase
{
    use RefreshDatabase;

    private function makeStaff(string $role = 'staff'): User
    {
        return User::create([
            'name'     => 'Staf Konseling',
            'email'    => $role . uniqid() . '@youthheal.test',
            'password' => Hash::make('password'),
            'role'     => $role,
        ]);
    }

    public function test_guest_cannot_access_staff_testimonial_endpoints(): void
    {
        $testimonial = Testimonial::create([
            'author_alias' => 'Penyintas Anonim',
            'content'      => 'Cerita pemulihan anonim yang sudah terpublikasi.',
            'published_at' => now()->toDateString(),
        ]);

        $this->getJson('/api/staff/testimonials')->assertUnauthorized();
        $this->postJson('/api/staff/testimonials', [
            'author_alias' => 'Anonim',
            'content'      => 'Cerita pemulihan anonim baru.',
            'published_at' => now()->toDateString(),
        ])->assertUnauthorized();
        $this->putJson("/api/staff/testimonials/{$testimonial->id}", [
            'content' => 'Koreksi cerita pemulihan anonim.',
        ])->assertUnauthorized();
        $this->deleteJson("/api/staff/testimonials/{$testimonial->id}")->assertUnauthorized();
    }

    public function test_staff_can_create_testimonial_with_masked_identity_and_publish_date(): void
    {
        $staff = $this->makeStaff('staff');
        Sanctum::actingAs($staff);

        $publishDate = now()->toDateString();

        $this->postJson('/api/staff/testimonials', [
            'author_alias' => '  Siswa SMA · Jakarta  ',
            'content'      => '  Saya berhasil pulih berkat pendampingan konselor BK yang menjaga rahasia saya.  ',
            'published_at' => $publishDate,
        ])
            ->assertCreated()
            ->assertJsonPath('data.author_alias', 'Siswa SMA · Jakarta')
            ->assertJsonPath('data.content', 'Saya berhasil pulih berkat pendampingan konselor BK yang menjaga rahasia saya.')
            ->assertJsonPath('data.published_at', $publishDate)
            ->assertJsonPath('data.status', 'published');

        $this->assertDatabaseHas('testimonials', [
            'user_id'      => $staff->id,
            'author_alias' => 'Siswa SMA · Jakarta',
        ]);
    }

    public function test_create_and_update_validate_required_fields(): void
    {
        Sanctum::actingAs($this->makeStaff('staff'));

        $this->postJson('/api/staff/testimonials', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['author_alias', 'content', 'published_at']);

        $this->postJson('/api/staff/testimonials', [
            'author_alias' => 'A',
            'content'      => 'Pendek',
            'published_at' => 'not-a-date',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['author_alias', 'content', 'published_at']);
    }

    public function test_public_endpoint_returns_only_published_testimonials_and_hides_staff_fields(): void
    {
        $staff = $this->makeStaff('staff');

        $published = Testimonial::create([
            'user_id'      => $staff->id,
            'author_alias' => 'Penyintas Terlindungi',
            'content'      => 'Layanan anonim sangat membantu saya berani bicara.',
            'published_at' => now()->subDay()->toDateString(),
        ]);

        $scheduled = Testimonial::create([
            'user_id'      => $staff->id,
            'author_alias' => 'Draft Masa Depan',
            'content'      => 'Cerita ini dijadwalkan untuk minggu depan agar bisa dikoreksi.',
            'published_at' => now()->addDays(5)->toDateString(),
        ]);

        $this->getJson('/api/testimonials')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $published->id)
            ->assertJsonPath('data.0.author_alias', 'Penyintas Terlindungi')
            ->assertJsonMissingPath('data.0.author')
            ->assertJsonMissing(['id' => $scheduled->id]);

        Sanctum::actingAs($staff);

        $this->getJson('/api/staff/testimonials')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/staff/testimonials?search=Draft')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $scheduled->id);
    }

    public function test_staff_can_edit_testimonial_before_publish_and_delete_it(): void
    {
        $staff = $this->makeStaff('staff');
        Sanctum::actingAs($staff);

        $futureDate = now()->addDays(3)->toDateString();

        $testimonial = Testimonial::create([
            'user_id'      => $staff->id,
            'author_alias' => 'Siswa Kelas X',
            'content'      => 'Teks awal yang masih terdapat kesalahan ketik.',
            'published_at' => $futureDate,
        ]);

        $this->putJson("/api/staff/testimonials/{$testimonial->id}", [
            'content' => 'Teks testimoni yang sudah dikoreksi sebelum tanggal publikasi.',
        ])
            ->assertOk()
            ->assertJsonPath('data.content', 'Teks testimoni yang sudah dikoreksi sebelum tanggal publikasi.')
            ->assertJsonPath('data.status', 'scheduled');

        $this->deleteJson("/api/staff/testimonials/{$testimonial->id}")
            ->assertOk();

        $this->assertDatabaseMissing('testimonials', ['id' => $testimonial->id]);
    }

    public function test_update_and_delete_unknown_testimonial_return_404(): void
    {
        Sanctum::actingAs($this->makeStaff('staff'));

        $this->putJson('/api/staff/testimonials/99999', [
            'content' => 'Koreksi untuk data yang tidak ada.',
        ])->assertNotFound();

        $this->deleteJson('/api/staff/testimonials/99999')->assertNotFound();
    }
}
