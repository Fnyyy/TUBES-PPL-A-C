<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CounselingNote;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CounselingNoteController extends Controller
{
    /**
     * GET /api/counseling-notes
     * Daftar & cari riwayat catatan konseling (hanya Guru BK yang login).
     */
    public function index(Request $request): JsonResponse
    {
        $query = CounselingNote::with('user:id,name')
            ->orderByDesc('session_date');

        if ($search = $request->query('search')) {
            $query->where('student_name', 'ilike', "%{$search}%");
        }

        if ($date = $request->query('date')) {
            $query->whereDate('session_date', $date);
        }

        $notes = $query->paginate(15);

        return response()->json($notes);
    }

    /**
     * POST /api/counseling-notes
     * Buat catatan baru setelah sesi konseling selesai.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_name' => 'required|string|max:255',
            'session_date' => 'required|date|before_or_equal:today',
            'content'      => 'required|string|min:10',
        ]);

        $note = CounselingNote::create([
            ...$validated,
            'user_id'   => $request->user()->id,
            'addendums' => [],
        ]);

        return response()->json($note->load('user:id,name'), 201);
    }

    /**
     * GET /api/counseling-notes/{id}
     * Detail catatan beserta semua addendum.
     */
    public function show(CounselingNote $counselingNote): JsonResponse
    {
        return response()->json($counselingNote->load('user:id,name'));
    }

    /**
     * POST /api/counseling-notes/{id}/addendum
     * Tambahkan informasi susulan tanpa menghapus teks asli.
     */
    public function addendum(Request $request, CounselingNote $counselingNote): JsonResponse
    {
        $validated = $request->validate([
            'content' => 'required|string|min:5',
        ]);

        $addendums = $counselingNote->addendums ?? [];

        $addendums[] = [
            'content'    => $validated['content'],
            'added_by'   => $request->user()->name,
            'added_at'   => now()->toDateTimeString(),
        ];

        $counselingNote->update(['addendums' => $addendums]);

        return response()->json($counselingNote->fresh('user:id,name'));
    }
}

