<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HasilKuis;
use App\Models\RekomendasiKuis;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class RekomendasiKuisController extends Controller
{
    /**
     * GET /api/rekomendasi-kuis?hasil={kategori}
     * Endpoint publik untuk menampilkan pesan rekomendasi aktif sesuai kategori hasil kuis.
     */
    public function publicByHasil(Request $request): JsonResponse
    {
        $hasil = $request->query('hasil');

        $query = RekomendasiKuis::aktif()->orderByDesc('updated_at')->orderByDesc('id');
        if ($hasil) {
            $query->where('hasil', $hasil);
        }

        $rekomendasi = $query->first();

        return response()->json([
            'data' => $rekomendasi,
        ]);
    }

    /**
     * GET /api/admin/rekomendasi-kuis
     */
    public function index(Request $request): JsonResponse
    {
        if ($deny = $this->denyIfNotAdmin($request)) {
            return $deny;
        }

        return response()->json([
            'data' => RekomendasiKuis::orderBy('hasil')->orderBy('id')->get(),
        ]);
    }

    /**
     * GET /api/admin/rekomendasi-kuis/{rekomendasiKuis}
     */
    public function show(Request $request, RekomendasiKuis $rekomendasiKuis): JsonResponse
    {
        if ($deny = $this->denyIfNotAdmin($request)) {
            return $deny;
        }

        return response()->json([
            'data' => $rekomendasiKuis,
        ]);
    }

    /**
     * POST /api/admin/rekomendasi-kuis
     */
    public function store(Request $request): JsonResponse
    {
        if ($deny = $this->denyIfNotAdmin($request)) {
            return $deny;
        }

        $validated = $request->validate($this->rules());
        $rekomendasi = RekomendasiKuis::create($validated);

        return response()->json([
            'message' => 'Pesan rekomendasi berhasil ditambahkan.',
            'data'    => $rekomendasi,
        ], 201);
    }

    /**
     * PATCH /api/admin/rekomendasi-kuis/{rekomendasiKuis}
     */
    public function update(Request $request, RekomendasiKuis $rekomendasiKuis): JsonResponse
    {
        if ($deny = $this->denyIfNotAdmin($request)) {
            return $deny;
        }

        $validated = $request->validate($this->rules(partial: true));

        $newStatus = $validated['status'] ?? $rekomendasiKuis->status;
        $newHasil = $validated['hasil'] ?? $rekomendasiKuis->hasil;
        $leavesOldCategory = $rekomendasiKuis->status === 'aktif'
            && ($newStatus === 'nonaktif' || $newHasil !== $rekomendasiKuis->hasil);

        return DB::transaction(function () use ($validated, $rekomendasiKuis, $leavesOldCategory) {
            if ($leavesOldCategory) {
                if ($error = $this->minimumActiveResponse($rekomendasiKuis->hasil)) {
                    return $error;
                }
            }

            $rekomendasiKuis->update($validated);

            return response()->json([
                'message' => 'Pesan rekomendasi berhasil diperbarui.',
                'data'    => $rekomendasiKuis->fresh(),
            ]);
        });
    }

    /**
     * DELETE /api/admin/rekomendasi-kuis/{rekomendasiKuis}
     */
    public function destroy(Request $request, RekomendasiKuis $rekomendasiKuis): JsonResponse
    {
        if ($deny = $this->denyIfNotAdmin($request)) {
            return $deny;
        }

        return DB::transaction(function () use ($rekomendasiKuis) {
            if ($rekomendasiKuis->status === 'aktif') {
                if ($error = $this->minimumActiveResponse($rekomendasiKuis->hasil)) {
                    return $error;
                }
            }

            $rekomendasiKuis->delete();

            return response()->json([
                'message' => 'Pesan rekomendasi berhasil dihapus.',
            ]);
        });
    }

    private function rules(bool $partial = false): array
    {
        $required = $partial ? ['sometimes', 'required'] : ['required'];

        return [
            'hasil'     => [...$required, 'string', Rule::in(HasilKuis::KATEGORI_LIST)],
            'judul'     => ['nullable', 'string', 'max:150'],
            'pesan'     => [...$required, 'string', 'max:1500'],
            'cta_label' => ['nullable', 'string', 'max:100'],
            'cta_url'   => ['nullable', 'string', 'max:255'],
            'status'    => [...$required, Rule::in(['aktif', 'nonaktif'])],
        ];
    }

    private function denyIfNotAdmin(Request $request): ?JsonResponse
    {
        if ($request->user()?->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya Admin yang dapat mengelola pesan rekomendasi.',
            ], 403);
        }

        return null;
    }

    private function minimumActiveResponse(string $hasil): ?JsonResponse
    {
        $activeCount = RekomendasiKuis::aktif()
            ->where('hasil', $hasil)
            ->lockForUpdate()
            ->pluck('id')
            ->count();

        if ($activeCount - 1 < RekomendasiKuis::MIN_AKTIF_PER_HASIL) {
            return response()->json([
                'message' => 'Pesan tidak dapat dihapus atau dinonaktifkan. Minimal '
                    . RekomendasiKuis::MIN_AKTIF_PER_HASIL
                    . " pesan aktif harus tersisa untuk kategori {$hasil}.",
            ], 422);
        }

        return null;
    }
}
