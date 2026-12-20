<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SafetyPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SafetyPlanController extends Controller
{
    /**
     * Membuat rencana keamanan pribadi.
     * Kode akses hanya diberikan ketika rencana pertama kali dibuat.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'warning_signs' => 'required|string|min:3|max:5000',
            'coping_strategies' => 'required|string|min:3|max:5000',
            'trusted_people' => 'required|string|min:3|max:5000',
            'safe_places' => 'required|string|min:3|max:5000',
        ]);

        $accessToken = Str::random(64);

        $safetyPlan = SafetyPlan::create([
            ...$validated,
            'access_token_hash' => hash('sha256', $accessToken),
        ]);

        return response()->json([
            'message' => 'Rencana keamanan pribadi berhasil dibuat.',
            'access_token' => $accessToken,
            'safety_plan' => [
                'warning_signs' => $safetyPlan->warning_signs,
                'coping_strategies' => $safetyPlan->coping_strategies,
                'trusted_people' => $safetyPlan->trusted_people,
                'safe_places' => $safetyPlan->safe_places,
                'created_at' => $safetyPlan->created_at,
            ],
        ], 201)->header('Cache-Control', 'no-store');
    }

    /**
     * Mengambil rencana menggunakan kode akses rahasia.
     */
    public function show(Request $request): JsonResponse
    {
        $safetyPlan = $this->findByAccessToken($request);

        if (!$safetyPlan) {
            return $this->notFoundResponse();
        }

        return response()->json([
            'safety_plan' => [
                'warning_signs' => $safetyPlan->warning_signs,
                'coping_strategies' => $safetyPlan->coping_strategies,
                'trusted_people' => $safetyPlan->trusted_people,
                'safe_places' => $safetyPlan->safe_places,
                'created_at' => $safetyPlan->created_at,
                'updated_at' => $safetyPlan->updated_at,
            ],
        ])->header('Cache-Control', 'private, no-store');
    }

    /**
     * Memperbarui rencana keamanan pribadi.
     */
    public function update(Request $request): JsonResponse
    {
        $safetyPlan = $this->findByAccessToken($request);

        if (!$safetyPlan) {
            return $this->notFoundResponse();
        }

        $validated = $request->validate([
            'warning_signs' => 'sometimes|required|string|min:3|max:5000',
            'coping_strategies' => 'sometimes|required|string|min:3|max:5000',
            'trusted_people' => 'sometimes|required|string|min:3|max:5000',
            'safe_places' => 'sometimes|required|string|min:3|max:5000',
        ]);

        if (empty($validated)) {
            return response()->json([
                'message' => 'Tidak ada data yang diperbarui.',
            ], 422);
        }

        $safetyPlan->update($validated);
        $fresh = $safetyPlan->fresh();

        return response()->json([
            'message' => 'Rencana keamanan pribadi berhasil diperbarui.',
            'safety_plan' => [
                'warning_signs' => $fresh->warning_signs,
                'coping_strategies' => $fresh->coping_strategies,
                'trusted_people' => $fresh->trusted_people,
                'safe_places' => $fresh->safe_places,
                'created_at' => $fresh->created_at,
                'updated_at' => $fresh->updated_at,
            ],
        ])->header('Cache-Control', 'no-store');
    }

    /**
     * Menghapus rencana keamanan pribadi.
     */
    public function destroy(Request $request): JsonResponse
    {
        $safetyPlan = $this->findByAccessToken($request);

        if (!$safetyPlan) {
            return $this->notFoundResponse();
        }

        $safetyPlan->delete();

        return response()->json([
            'message' => 'Rencana keamanan pribadi berhasil dihapus.',
        ])->header('Cache-Control', 'no-store');
    }

    /**
     * Mencari rencana berdasarkan hash kode akses.
     */
    private function findByAccessToken(Request $request): ?SafetyPlan
    {
        $accessToken = $request->header('X-Safety-Plan-Token');

        if (
            !is_string($accessToken) ||
            strlen($accessToken) !== 64 ||
            !ctype_alnum($accessToken)
        ) {
            return null;
        }

        return SafetyPlan::where(
            'access_token_hash',
            hash('sha256', $accessToken)
        )->first();
    }

    private function notFoundResponse(): JsonResponse
    {
        return response()->json([
            'message' => 'Rencana tidak ditemukan atau kode akses tidak valid.',
        ], 404)->header('Cache-Control', 'no-store');
    }
}
