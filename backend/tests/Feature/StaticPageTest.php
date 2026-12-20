<?php

namespace Tests\Feature;

use App\Models\StaticPage;
use App\Models\User;
use Database\Seeders\StaticPageSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StaticPageTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $role = 'admin'): User
    {
        return User::create([
            'name'     => "User {$role}",
            'email'    => "{$role}." . uniqid() . '@youthheal.test',
            'password' => Hash::make('password'),
            'role'     => $role,
        ]);
    }

    public function test_guest_and_non_admin_cannot_access_admin_static_page_endpoints(): void
    {
        $page = StaticPage::create([
            'title'        => 'Kebijakan Privasi',
            'slug'         => 'kebijakan-privasi',
            'content'      => 'Kebijakan privasi resmi platform YouthHeal.',
            'is_mandatory' => true,
        ]);

        $this->getJson('/api/admin/pages')->assertUnauthorized();
        $this->postJson('/api/admin/pages', [
            'title'   => 'Halaman Baru',
            'slug'    => 'halaman-baru',
            'content' => 'Konten halaman statis baru yang cukup panjang.',
        ])->assertUnauthorized();
        $this->getJson("/api/admin/pages/{$page->id}")->assertUnauthorized();
        $this->putJson("/api/admin/pages/{$page->id}", [
            'content' => 'Konten diperbarui oleh pengguna tidak sah.',
        ])->assertUnauthorized();
        $this->deleteJson("/api/admin/pages/{$page->id}")->assertUnauthorized();

        Sanctum::actingAs($this->makeUser('staff'));

        $this->getJson('/api/admin/pages')->assertForbidden();
        $this->postJson('/api/admin/pages', [
            'title'   => 'Halaman Baru',
            'slug'    => 'halaman-baru',
            'content' => 'Konten halaman statis baru yang cukup panjang.',
        ])->assertForbidden();
        $this->putJson("/api/admin/pages/{$page->id}", [
            'content' => 'Konten diperbarui oleh staf non-admin.',
        ])->assertForbidden();
        $this->deleteJson("/api/admin/pages/{$page->id}")->assertForbidden();
    }

    public function test_public_can_list_and_read_static_pages_by_slug(): void
    {
        $this->seed(StaticPageSeeder::class);

        StaticPage::create([
            'title'        => 'Kemitraan Sekolah',
            'slug'         => 'kemitraan-sekolah',
            'content'      => 'Informasi program kemitraan sekolah dan kampus bersama YouthHeal.',
            'is_mandatory' => false,
        ]);

        $this->getJson('/api/pages')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.slug', 'tentang-kami')
            ->assertJsonPath('data.1.slug', 'kebijakan-privasi')
            ->assertJsonPath('data.2.slug', 'panduan');

        $this->getJson('/api/pages/kebijakan-privasi')
            ->assertOk()
            ->assertJsonPath('data.title', 'Kebijakan Privasi')
            ->assertJsonPath('data.is_mandatory', true);

        $this->getJson('/api/pages/kemitraan-sekolah')
            ->assertOk()
            ->assertJsonPath('data.title', 'Kemitraan Sekolah')
            ->assertJsonPath('data.is_mandatory', false);

        $this->getJson('/api/pages/tidak-ada')
            ->assertNotFound();
    }

    public function test_admin_can_create_and_search_static_pages_with_slug_validation(): void
    {
        $admin = $this->makeUser('admin');
        Sanctum::actingAs($admin);

        $create = $this->postJson('/api/admin/pages', [
            'title'        => '  Kode Etik Konselor  ',
            'slug'         => '  Kode Etik Konselor ',
            'content'      => '  Standar kerahasiaan dan etika pendampingan konselor YouthHeal.  ',
            'is_mandatory' => true, // Tidak boleh di-override oleh payload klien
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.title', 'Kode Etik Konselor')
            ->assertJsonPath('data.slug', 'kode-etik-konselor')
            ->assertJsonPath('data.is_mandatory', false);

        $this->assertDatabaseHas('static_pages', [
            'user_id'      => $admin->id,
            'slug'         => 'kode-etik-konselor',
            'is_mandatory' => false,
        ]);

        // Tolak slug duplikat
        $this->postJson('/api/admin/pages', [
            'title'   => 'Duplikat',
            'slug'    => 'kode-etik-konselor',
            'content' => 'Konten lain dengan slug yang sama persis.',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        // Tolak slug tanpa alfanumerik
        $this->postJson('/api/admin/pages', [
            'title'   => 'Invalid',
            'slug'    => '---!!!---',
            'content' => 'Konten dengan slug yang tidak valid.',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        // Pencarian admin
        $this->getJson('/api/admin/pages?search=kode+etik')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'kode-etik-konselor');
    }

    public function test_admin_can_update_static_page_content_and_mandatory_slug_is_protected(): void
    {
        $this->seed(StaticPageSeeder::class);
        Sanctum::actingAs($this->makeUser('admin'));

        $privacy = StaticPage::where('slug', 'kebijakan-privasi')->firstOrFail();

        // Update konten halaman wajib tetap diizinkan jika slug sama
        $this->putJson("/api/admin/pages/{$privacy->id}", [
            'title'   => 'Kebijakan Privasi YouthHeal',
            'slug'    => 'kebijakan-privasi',
            'content' => 'Pembaruan kebijakan privasi resmi YouthHeal untuk perlindungan data pelapor.',
        ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Kebijakan Privasi YouthHeal')
            ->assertJsonPath('data.slug', 'kebijakan-privasi');

        // Mengubah slug halaman wajib ditolak
        $this->putJson("/api/admin/pages/{$privacy->id}", [
            'slug' => 'privasi-baru',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        // Halaman tambahan dapat diubah slug maupun kontennya
        $custom = StaticPage::create([
            'title'        => 'Syarat Penggunaan',
            'slug'         => 'syarat-penggunaan',
            'content'      => 'Syarat penggunaan awal platform YouthHeal.',
            'is_mandatory' => false,
        ]);

        $this->putJson("/api/admin/pages/{$custom->id}", [
            'title'   => 'Ketentuan Layanan',
            'slug'    => 'ketentuan-layanan',
            'content' => 'Ketentuan layanan terbaru yang berlaku bagi seluruh pengguna.',
        ])
            ->assertOk()
            ->assertJsonPath('data.slug', 'ketentuan-layanan');

        $this->getJson('/api/pages/ketentuan-layanan')
            ->assertOk()
            ->assertJsonPath('data.title', 'Ketentuan Layanan');
    }

    public function test_admin_can_delete_optional_page_but_cannot_delete_mandatory_pages(): void
    {
        $this->seed(StaticPageSeeder::class);
        Sanctum::actingAs($this->makeUser('admin'));

        foreach (['tentang-kami', 'kebijakan-privasi', 'panduan'] as $mandatorySlug) {
            $mandatory = StaticPage::where('slug', $mandatorySlug)->firstOrFail();

            $this->deleteJson("/api/admin/pages/{$mandatory->id}")
                ->assertUnprocessable()
                ->assertJsonPath('message', 'Halaman wajib tidak dapat dihapus.');

            $this->assertDatabaseHas('static_pages', ['id' => $mandatory->id]);
        }

        $optional = StaticPage::create([
            'title'        => 'Program Kampus',
            'slug'         => 'program-kampus',
            'content'      => 'Halaman informasi sementara yang sudah tidak digunakan lagi.',
            'is_mandatory' => false,
        ]);

        $this->deleteJson("/api/admin/pages/{$optional->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Halaman statis dipindahkan ke sampah.');

        $this->assertSoftDeleted('static_pages', ['id' => $optional->id]);

        $this->postJson("/api/admin/pages/{$optional->id}/restore")
            ->assertOk()
            ->assertJsonPath('message', 'Halaman statis berhasil dipulihkan.');

        $this->assertNotSoftDeleted('static_pages', ['id' => $optional->id]);

        $this->deleteJson("/api/admin/pages/{$optional->id}")->assertOk();
        $this->deleteJson("/api/admin/pages/{$optional->id}/permanent")
            ->assertOk()
            ->assertJsonPath('message', 'Halaman statis dihapus permanen.');

        $this->assertDatabaseMissing('static_pages', ['id' => $optional->id]);
    }

    public function test_static_page_seeder_is_idempotent_and_preserves_admin_edits(): void
    {
        $this->seed(StaticPageSeeder::class);
        $this->assertSame(3, StaticPage::count());

        $privacy = StaticPage::where('slug', 'kebijakan-privasi')->firstOrFail();
        $privacy->update(['content' => 'Konten kebijakan privasi yang telah disesuaikan admin.']);

        $this->seed(StaticPageSeeder::class);

        $this->assertSame(3, StaticPage::count());
        $this->assertSame(
            'Konten kebijakan privasi yang telah disesuaikan admin.',
            $privacy->fresh()->content
        );
    }
}
