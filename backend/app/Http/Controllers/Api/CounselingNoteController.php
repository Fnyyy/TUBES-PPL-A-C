<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CounselingNote;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * PBI-17: Manajemen Catatan / Rekam Hasil Konseling (CRU)
 * - Create : Guru BK menambahkan catatan rahasia setelah sesi konseling.
 * - Read   : Guru BK mencari & membaca riwayat catatan konseling siswa.
 * - Update : Guru BK menambahkan addendum (append-only), teks asli tidak bisa diubah/dihapus.
 * Sengaja TIDAK ada endpoint edit konten asli maupun delete demi integritas rekam konseling.
 * Semua endpoint berada di balik auth:sanctum (hanya staf konseling/BK yang login).
 */
class CounselingNoteController extends Controller
{
    /**
     * [PBI-17 READ] GET /api/counseling-notes?search=&date=&page=
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:100',
            'date'   => 'nullable|date',
        ]);

        $query = CounselingNote::with('user:id,name')
            ->orderByDesc('session_date')
            ->orderByDesc('id');

        if (!empty($validated['search'])) {
            $term = '%' . mb_strtolower($validated['search']) . '%';
            // LOWER + LIKE agar portabel (PostgreSQL & MySQL)
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(student_name) LIKE ?', [$term])
                  ->orWhereRaw('LOWER(content) LIKE ?', [$term]);
            });
        }

        if (!empty($validated['date'])) {
            $query->whereDate('session_date', $validated['date']);
        }

        $notes = $query->paginate(10)->through(fn (CounselingNote $n) => $this->format($n));

        return response()->json($notes);
    }

    /**
     * [PBI-17 CREATE] POST /api/counseling-notes
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_name' => 'required|string|max:255',
            'session_date' => 'required|date|before_or_equal:today',
            'content'      => 'required|string|min:10|max:5000',
        ]);

        $note = CounselingNote::create([
            ...$validated,
            'user_id'   => $request->user()->id,
            'addendums' => [],
        ]);

        return response()->json($this->format($note->load('user:id,name')), 201);
    }

    /**
     * [PBI-17 READ] GET /api/counseling-notes/{id}
     */
    public function show(CounselingNote $counselingNote): JsonResponse
    {
        return response()->json($this->format($counselingNote->load('user:id,name')));
    }

    /**
     * [PBI-17 UPDATE] POST /api/counseling-notes/{id}/addendum
     * Append-only: menambah entri baru, field `content` asli tidak disentuh.
     */
    public function addendum(Request $request, CounselingNote $counselingNote): JsonResponse
    {
        $validated = $request->validate([
            'content' => 'required|string|min:5|max:3000',
        ]);

        $addendums = $counselingNote->addendums ?? [];

        $addendums[] = [
            'content'  => $validated['content'],
            'added_by' => $request->user()->name,
            'added_at' => now()->toDateTimeString(),
        ];

        $counselingNote->update(['addendums' => $addendums]);

        return response()->json($this->format($counselingNote->fresh('user:id,name')));
    }

    private function format(CounselingNote $note): array
    {
        $addendums = $note->addendums ?? [];

        return [
            'id'             => $note->id,
            'record_code'    => sprintf('CN-%04d', $note->id),
            'student_name'   => $note->student_name,
            'session_date'   => $note->session_date?->format('Y-m-d'),
            'content'        => $note->content,
            'addendums'      => array_values($addendums),
            'addendum_count' => count($addendums),
            'author'         => $note->user?->name,
            'created_at'     => $note->created_at?->toDateTimeString(),
        ];
    }
}
