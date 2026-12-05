<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MoodLog;
use App\Models\MoodOption;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MoodController extends Controller
{
    // ─── PUBLIC ────────────────────────────────────────────────────────────────

    /**
     * GET /api/mood-options
     * Daftar opsi mood aktif (untuk beranda siswa).
     */
    public function publicIndex(): JsonResponse
    {
        $options = MoodOption::active()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'label', 'emoji', 'color']);

        return response()->json($options);
    }

    /**
     * POST /api/mood-logs
     * Catat klik mood siswa secara anonim.
     */
    public function log(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mood_option_id' => 'required|exists:mood_options,id',
        ]);

        // Pastikan opsi mood masih aktif
        $option = MoodOption::where('id', $validated['mood_option_id'])
            ->where('is_active', true)
            ->firstOrFail();

        MoodLog::create([
            'mood_option_id' => $option->id,
            'logged_at'      => now(),
        ]);

        return response()->json(['message' => 'Mood tercatat.'], 201);
    }

    // ─── ADMIN ─────────────────────────────────────────────────────────────────

    /**
     * GET /api/admin/mood-options
     * Semua opsi mood (aktif + non-aktif), untuk manajemen admin.
     */
    public function index(): JsonResponse
    {
        $options = MoodOption::orderBy('sort_order')->orderBy('id')->get();

        return response()->json($options);
    }

    /**
     * POST /api/admin/mood-options
     * Tambah opsi mood baru.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'label'      => 'required|string|max:50',
            'emoji'      => 'required|string|max:10',
            'color'      => 'nullable|string|max:20',
            'is_active'  => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $option = MoodOption::create($validated);

        return response()->json($option, 201);
    }

    /**
     * PUT /api/admin/mood-options/{id}
     * Edit atau nonaktifkan opsi mood.
     */
    public function update(Request $request, MoodOption $moodOption): JsonResponse
    {
        $validated = $request->validate([
            'label'      => 'sometimes|string|max:50',
            'emoji'      => 'sometimes|string|max:10',
            'color'      => 'sometimes|nullable|string|max:20',
            'is_active'  => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer|min:0',
        ]);

        $moodOption->update($validated);

        return response()->json($moodOption);
    }

    /**
     * DELETE /api/admin/mood-options/{id}
     * Hapus opsi mood (hanya yang belum pernah dipakai / salah input).
     */
    public function destroy(MoodOption $moodOption): JsonResponse
    {
        $moodOption->delete();

        return response()->json(['message' => 'Opsi mood dihapus.']);
    }

    /**
     * GET /api/admin/mood-stats
     * Statistik agregat mood dengan filter rentang waktu.
     * Query params: start_date, end_date (Y-m-d)
     */
    public function stats(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'start_date' => 'nullable|date',
            'end_date'   => 'nullable|date|after_or_equal:start_date', // [PBI-16 UPDATE] rentang waktu grafik
        ]);

        $query = MoodLog::query()
            ->join('mood_options', 'mood_logs.mood_option_id', '=', 'mood_options.id')
            ->select(
                'mood_options.id',
                'mood_options.label',
                'mood_options.emoji',
                'mood_options.color',
                DB::raw('COUNT(mood_logs.id) as total')
            )
            ->groupBy('mood_options.id', 'mood_options.label', 'mood_options.emoji', 'mood_options.color');

        if (!empty($validated['start_date'])) {
            $query->where('mood_logs.logged_at', '>=', $validated['start_date'] . ' 00:00:00');
        }

        if (!empty($validated['end_date'])) {
            $query->where('mood_logs.logged_at', '<=', $validated['end_date'] . ' 23:59:59');
        }

        $stats = $query->orderByDesc('total')->get();

        // Hitung juga data tren per hari (7 hari terakhir jika tidak ada filter)
        $trendQuery = MoodLog::query()
            ->join('mood_options', 'mood_logs.mood_option_id', '=', 'mood_options.id')
            ->select(
                DB::raw("DATE(mood_logs.logged_at) as date"),
                'mood_options.label',
                'mood_options.color',
                DB::raw('COUNT(*) as total')
            )
            ->groupBy(DB::raw("DATE(mood_logs.logged_at)"), 'mood_options.label', 'mood_options.color')
            ->orderBy('date');

        if (!empty($validated['start_date'])) {
            $trendQuery->where('mood_logs.logged_at', '>=', $validated['start_date'] . ' 00:00:00');
        } else {
            $trendQuery->where('mood_logs.logged_at', '>=', now()->subDays(6)->startOfDay());
        }

        if (!empty($validated['end_date'])) {
            $trendQuery->where('mood_logs.logged_at', '<=', $validated['end_date'] . ' 23:59:59');
        }

        $trend = $trendQuery->get();

        return response()->json([
            'summary' => $stats,
            'trend'   => $trend,
            'total'   => $stats->sum('total'),
        ]);
    }
}

