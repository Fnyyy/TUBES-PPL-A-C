<?php

namespace Tests\Feature;

use App\Models\CounselingNote;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Automated Feature Test untuk PBI-17: Manajemen Catatan / Rekam Hasil Konseling (CRU).
 * Menguji Create, Read (pencarian & filter), Update addendum append-only, serta proteksi integritas (no delete/no edit asli).
 */
class CounselingNoteTest extends TestCase
{
    use DatabaseTransactions;

    private function actingAsCounselor(): User
    {
        $counselor = User::create([
            'name'     => 'Konselor Uji BK',
            'email'    => 'konselor.note.' . uniqid() . '@sekolah.ac.id',
            'password' => bcrypt('password'),
            'role'     => 'staff',
        ]);

        Sanctum::actingAs($counselor);

        return $counselor;
    }

    public function test_unauthenticated_user_cannot_access_counseling_notes(): void
    {
        $this->getJson('/api/counseling-notes')->assertUnauthorized();
        $this->postJson('/api/counseling-notes', [
            'student_name' => 'Anonim',
            'session_date' => now()->toDateString(),
            'content'      => 'Catatan sesi konseling percobaan rahasia.',
        ])->assertUnauthorized();
    }

    public function test_counselor_can_create_and_read_counseling_note(): void
    {
        $counselor = $this->actingAsCounselor();
        $today = now()->toDateString();

        $createRes = $this->postJson('/api/counseling-notes', [
            'student_name' => 'Siswa Uji A.R.',
            'session_date' => $today,
            'content'      => 'Siswa menyampaikan kecemasan menghadapi perundungan verbal di kelas.',
        ]);

        $createRes->assertCreated()
            ->assertJsonFragment([
                'student_name'   => 'Siswa Uji A.R.',
                'session_date'   => $today,
                'author'         => $counselor->name,
                'addendum_count' => 0,
            ]);

        $noteId = $createRes->json('id');
        $this->assertMatchesRegularExpression('/^CN-\d{4}$/', $createRes->json('record_code'));

        // READ detail
        $this->getJson("/api/counseling-notes/{$noteId}")
            ->assertOk()
            ->assertJsonFragment(['id' => $noteId, 'student_name' => 'Siswa Uji A.R.']);
    }

    public function test_create_rejects_future_session_date_and_short_content(): void
    {
        $this->actingAsCounselor();

        $this->postJson('/api/counseling-notes', [
            'student_name' => 'Siswa Uji',
            'session_date' => now()->addDay()->toDateString(),
            'content'      => 'Terlalu',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['session_date', 'content']);
    }

    public function test_counselor_can_search_and_filter_notes_by_keyword_and_date(): void
    {
        $counselor = $this->actingAsCounselor();
        $uniqueKeyword = 'KeywordUnikPBI17_' . uniqid();
        $targetDate = now()->subDays(2)->toDateString();

        CounselingNote::create([
            'user_id'      => $counselor->id,
            'student_name' => 'Budi Santoso Uji',
            'session_date' => $targetDate,
            'content'      => "Ringkasan sesi konseling dengan penanda {$uniqueKeyword}.",
            'addendums'    => [],
        ]);

        // Search berdasarkan isi catatan
        $this->getJson("/api/counseling-notes?search={$uniqueKeyword}")
            ->assertOk()
            ->assertJsonFragment(['student_name' => 'Budi Santoso Uji']);

        // Filter berdasarkan tanggal sesi
        $this->getJson("/api/counseling-notes?date={$targetDate}&search=budi")
            ->assertOk()
            ->assertJsonFragment(['student_name' => 'Budi Santoso Uji']);
    }

    public function test_addendum_appends_without_modifying_original_content(): void
    {
        $counselor = $this->actingAsCounselor();
        $originalText = 'Teks asli hasil konseling pertama yang bersifat permanen dan rahasia.';

        $note = CounselingNote::create([
            'user_id'      => $counselor->id,
            'student_name' => 'Inisial M.K.',
            'session_date' => now()->toDateString(),
            'content'      => $originalText,
            'addendums'    => [],
        ]);

        // Addendum #1
        $res1 = $this->postJson("/api/counseling-notes/{$note->id}/addendum", [
            'content' => 'Perkembangan minggu ke-2: siswa mulai nyaman berdiskusi dengan wali kelas.',
        ]);

        $res1->assertOk()
            ->assertJsonFragment([
                'content'        => $originalText,
                'addendum_count' => 1,
            ]);

        // Addendum #2
        $res2 = $this->postJson("/api/counseling-notes/{$note->id}/addendum", [
            'content' => 'Tindak lanjut: direkomendasikan sesi lanjutan pekan depan.',
        ]);

        $res2->assertOk()
            ->assertJsonFragment([
                'content'        => $originalText,
                'addendum_count' => 2,
            ]);

        $fresh = $note->fresh();
        $this->assertSame($originalText, $fresh->content);
        $this->assertCount(2, $fresh->addendums);
        $this->assertSame($counselor->name, $fresh->addendums[0]['added_by']);
    }

    public function test_counseling_notes_do_not_expose_delete_or_direct_put_endpoints(): void
    {
        $counselor = $this->actingAsCounselor();

        $note = CounselingNote::create([
            'user_id'      => $counselor->id,
            'student_name' => 'Proteksi CRU',
            'session_date' => now()->toDateString(),
            'content'      => 'Catatan ini tidak boleh bisa diedit langsung maupun dihapus.',
            'addendums'    => [],
        ]);

        $this->putJson("/api/counseling-notes/{$note->id}", ['content' => 'Diubah'])->assertStatus(405);
        $this->deleteJson("/api/counseling-notes/{$note->id}")->assertStatus(405);
    }
}
