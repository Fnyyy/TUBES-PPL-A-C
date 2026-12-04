<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SoalKuis;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SoalKuisController extends Controller
{
    private const RULES = [
        'pertanyaan'         => 'required|string|max:500',
        'pilihan_a'          => 'required|string|max:255',
        'pilihan_b'          => 'required|string|max:255',
        'bobot_a'            => 'required|integer|min:0',
        'bobot_b'            => 'required|integer|min:0',
        'status'             => 'required|in:aktif,nonaktif',
        'urutan'             => 'nullable|integer|min:0',
        'kuisrekomendasi_id' => 'nullable|integer|exists:rekomendasi_kuis,id',
    ];

    /**
     * GET /api/admin/soal-kuis
     * Semua soal (termasuk nonaktif) untuk dashboard admin.
     */
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => SoalKuis::orderBy('urutan')->orderBy('id_soal')->get(),
        ]);
    }

    /**
     * GET /api/kuis/soal
     * Hanya soal aktif, terurut, untuk widget kuis publik.
     */
    public function publicIndex(): JsonResponse
    {
        return response()->json([
            'data' => SoalKuis::aktif()
                ->orderBy('urutan')
                ->orderBy('id_soal')
                ->get(),
        ]);
    }

    /**
     * POST /api/admin/soal-kuis
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate(self::RULES);

        if (!isset($validated['urutan'])) {
            $validated['urutan'] = (int) SoalKuis::max('urutan') + 1;
        }

        $soal = SoalKuis::create($validated);

        return response()->json([
            'message' => 'Soal kuis berhasil ditambahkan.',
            'data'    => $soal,
        ], 201);
    }

    /**
     * PATCH /api/admin/soal-kuis/{soalKuis}
     */
    public function update(Request $request, SoalKuis $soalKuis): JsonResponse
    {
        $validated = $request->validate([
            'pertanyaan'         => 'sometimes|required|string|max:500',
            'pilihan_a'          => 'sometimes|required|string|max:255',
            'pilihan_b'          => 'sometimes|required|string|max:255',
            'bobot_a'            => 'sometimes|required|integer|min:0',
            'bobot_b'            => 'sometimes|required|integer|min:0',
            'status'             => 'sometimes|required|in:aktif,nonaktif',
            'urutan'             => 'sometimes|integer|min:0',
            'kuisrekomendasi_id' => 'sometimes|nullable|integer|exists:rekomendasi_kuis,id',
        ]);

        $deactivating = ($validated['status'] ?? null) === 'nonaktif'
            && $soalKuis->status === 'aktif';

        return DB::transaction(function () use ($validated, $soalKuis, $deactivating) {
            if ($deactivating) {
                $activeCount = SoalKuis::aktif()->lockForUpdate()->pluck('id_soal')->count();

                if ($activeCount - 1 < SoalKuis::MIN_AKTIF) {
                    return $this->minimumActiveResponse($activeCount);
                }
            }

            $soalKuis->update($validated);

            return response()->json([
                'message' => 'Soal kuis berhasil diperbarui.',
                'data'    => $soalKuis->fresh(),
            ]);
        });
    }

    /**
     * DELETE /api/admin/soal-kuis/{soalKuis}
     */
    public function destroy(SoalKuis $soalKuis): JsonResponse
    {
        return DB::transaction(function () use ($soalKuis) {
            if ($soalKuis->status === 'aktif') {
                $activeCount = SoalKuis::aktif()->lockForUpdate()->pluck('id_soal')->count();

                if ($activeCount - 1 < SoalKuis::MIN_AKTIF) {
                    return $this->minimumActiveResponse($activeCount);
                }
            }

            $soalKuis->delete();

            return response()->json(['message' => 'Soal kuis berhasil dihapus.']);
        });
    }

    private function minimumActiveResponse(int $activeCount): JsonResponse
    {
        return response()->json([
            'message'      => 'Soal tidak dapat dihapus/nonaktifkan. Minimal '
                . SoalKuis::MIN_AKTIF . ' soal aktif harus tersisa.',
            'active_count' => $activeCount,
            'min_active'   => SoalKuis::MIN_AKTIF,
        ], 422);
    }
}
