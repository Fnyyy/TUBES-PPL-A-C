<?php

namespace Tests\Feature;

use App\Models\Faq;
use App\Models\Tag;
use App\Models\User;
use Database\Seeders\FaqSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FaqManagementTest extends TestCase
{
    use RefreshDatabase;

    private function createStaffUser(string $role = 'admin'): User
    {
        return User::create([
            'name'     => 'Petugas BK YouthHeal',
            'email'    => "petugas.{$role}." . uniqid() . '@sekolah.ac.id',
            'password' => bcrypt('password'),
            'role'     => $role,
        ]);
    }

    public function test_public_endpoint_returns_only_active_faqs_ordered_by_sort_order(): void
    {
        Faq::create([
            'question'   => 'Pertanyaan Urutan Kedua',
            'answer'     => 'Jawaban urutan kedua yang aktif.',
            'sort_order' => 20,
            'is_active'  => true,
        ]);

        Faq::create([
            'question'   => 'Pertanyaan Nonaktif',
            'answer'     => 'Jawaban ini tidak boleh muncul di publik.',
            'sort_order' => 1,
            'is_active'  => false,
        ]);

        Faq::create([
            'question'   => 'Pertanyaan Urutan Pertama',
            'answer'     => 'Jawaban urutan pertama yang aktif.',
            'sort_order' => 10,
            'is_active'  => true,
        ]);

        $response = $this->getJson('/api/faqs');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.question', 'Pertanyaan Urutan Pertama')
            ->assertJsonPath('data.1.question', 'Pertanyaan Urutan Kedua');
    }

    public function test_public_endpoint_can_filter_faqs_by_tag(): void
    {
        $privasi = Tag::create(['name' => 'Privasi & Keamanan', 'slug' => 'privasi-keamanan']);
        $alur    = Tag::create(['name' => 'Alur Pelaporan', 'slug' => 'alur-pelaporan']);

        Faq::create([
            'question'   => 'Apakah laporan anonim aman?',
            'answer'     => 'Sangat aman tanpa menyimpan identitas pelapor.',
            'sort_order' => 1,
            'is_active'  => true,
        ])->tags()->sync([$privasi->id]);

        Faq::create([
            'question'   => 'Bagaimana melacak kode tiket?',
            'answer'     => 'Gunakan halaman Lacak Tiket 6 karakter.',
            'sort_order' => 2,
            'is_active'  => true,
        ])->tags()->sync([$alur->id]);

        $response = $this->getJson('/api/faqs?tag=privasi-keamanan');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.question', 'Apakah laporan anonim aman?')
            ->assertJsonPath('data.0.tags.0.name', 'Privasi & Keamanan');
    }

    public function test_unauthenticated_user_cannot_access_admin_faq_endpoints(): void
    {
        $faq = Faq::create([
            'question'   => 'FAQ Uji Autentikasi',
            'answer'     => 'Jawaban uji autentikasi.',
            'sort_order' => 1,
            'is_active'  => true,
        ]);

        $this->getJson('/api/admin/faqs')->assertUnauthorized();
        $this->postJson('/api/admin/faqs', [
            'question' => 'Baru',
            'answer'   => 'Isi jawaban',
        ])->assertUnauthorized();
        $this->getJson("/api/admin/faqs/{$faq->id}")->assertUnauthorized();
        $this->putJson("/api/admin/faqs/{$faq->id}", ['question' => 'Ubah'])->assertUnauthorized();
        $this->deleteJson("/api/admin/faqs/{$faq->id}")->assertUnauthorized();
    }

    public function test_authenticated_admin_and_staff_can_list_all_faqs_with_filters_and_search(): void
    {
        Faq::create([
            'question'   => 'Apakah identitas pelapor dirahasiakan?',
            'answer'     => 'Identitas pelapor dijaga ketat oleh sistem.',
            'sort_order' => 1,
            'is_active'  => true,
        ]);

        Faq::create([
            'question'   => 'Arsip kebijakan lama sekolah mitra',
            'answer'     => 'Dokumen internal yang sedang dinonaktifkan.',
            'sort_order' => 2,
            'is_active'  => false,
        ]);

        Sanctum::actingAs($this->createStaffUser('staff'));

        $allResponse = $this->getJson('/api/admin/faqs?per_page=10');
        $allResponse->assertOk()
            ->assertJsonPath('data.total', 2);

        $activeOnly = $this->getJson('/api/admin/faqs?is_active=1');
        $activeOnly->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.question', 'Apakah identitas pelapor dirahasiakan?');

        $inactiveOnly = $this->getJson('/api/admin/faqs?is_active=0');
        $inactiveOnly->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.question', 'Arsip kebijakan lama sekolah mitra');

        $searched = $this->getJson('/api/admin/faqs?search=dirahasiakan');
        $searched->assertOk()
            ->assertJsonPath('data.total', 1);
    }

    public function test_staff_can_create_update_toggle_and_delete_faq(): void
    {
        Sanctum::actingAs($this->createStaffUser('admin'));

        $createRes = $this->postJson('/api/admin/faqs', [
            'question'   => 'Berapa batas ukuran lampiran bukti laporan?',
            'answer'     => 'Maksimal 5 MB untuk format JPG, PNG, WebP, atau PDF.',
            'sort_order' => 4,
            'is_active'  => true,
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.question', 'Berapa batas ukuran lampiran bukti laporan?')
            ->assertJsonPath('data.is_active', true);

        $faqId = $createRes->json('data.id');

        $showRes = $this->getJson("/api/admin/faqs/{$faqId}");
        $showRes->assertOk()
            ->assertJsonPath('data.id', $faqId);

        $toggleRes = $this->putJson("/api/admin/faqs/{$faqId}", [
            'is_active' => false,
        ]);
        $toggleRes->assertOk()
            ->assertJsonPath('data.is_active', false);

        // Pastikan setelah dinonaktifkan tidak muncul di beranda publik
        $this->getJson('/api/faqs')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $deleteRes = $this->deleteJson("/api/admin/faqs/{$faqId}");
        $deleteRes->assertOk();

        $this->assertDatabaseMissing('faqs', ['id' => $faqId]);
    }

    public function test_store_faq_validates_required_fields_and_sort_order_bounds(): void
    {
        Sanctum::actingAs($this->createStaffUser('admin'));

        $this->postJson('/api/admin/faqs', [
            'question'   => '',
            'answer'     => '',
            'sort_order' => -5,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['question', 'answer', 'sort_order']);
    }

    public function test_faq_seeder_populates_three_idempotent_default_faqs(): void
    {
        $this->seed(FaqSeeder::class);
        $this->assertSame(3, Faq::count());
        $this->assertSame(3, Faq::has('tags')->count());

        // Menjalankan ulang seeder tidak menggandakan baris maupun tag
        $this->seed(FaqSeeder::class);
        $this->assertSame(3, Faq::count());
        $this->assertSame(3, Tag::whereHas('faqs')->count());
    }
}
