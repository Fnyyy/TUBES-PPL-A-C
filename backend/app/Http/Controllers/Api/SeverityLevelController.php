<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SeverityLevel;
use Illuminate\Http\Request;

class SeverityLevelController extends Controller
{
    public function publicIndex()
    {
        $levels = SeverityLevel::where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return response()->json(['data' => $levels]);
    }

    public function index()
    {
        $levels = SeverityLevel::orderBy('sort_order')->get();

        return response()->json(['data' => $levels]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:severity_levels,name',
            'description' => 'nullable|string|max:500',
            'sort_order' => 'required|integer|min:1',
            'badge_color' => 'nullable|string|max:30',
            'is_active' => 'boolean',
        ]);

        $level = SeverityLevel::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'],
            'badge_color' => $validated['badge_color'] ?? '#f59e0b',
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'Tingkat keparahan berhasil ditambahkan.',
            'data' => $level,
        ], 201);
    }

    public function show(SeverityLevel $severityLevel)
    {
        return response()->json(['data' => $severityLevel]);
    }

    public function update(Request $request, SeverityLevel $severityLevel)
    {
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:100|unique:severity_levels,name,' . $severityLevel->id,
            'description' => 'nullable|string|max:500',
            'sort_order' => 'sometimes|required|integer|min:1',
            'badge_color' => 'nullable|string|max:30',
            'is_active' => 'sometimes|boolean',
        ]);

        if (isset($validated['is_active']) && $validated['is_active'] === false) {
            $activeCount = SeverityLevel::where('is_active', true)
                ->where('id', '!=', $severityLevel->id)
                ->count();

            if ($activeCount < 1) {
                return response()->json([
                    'message' => 'Minimal harus ada satu tingkat keparahan yang tetap aktif.',
                ], 422);
            }
        }

        $severityLevel->update($validated);

        return response()->json([
            'message' => 'Tingkat keparahan berhasil diperbarui.',
            'data' => $severityLevel->fresh(),
        ]);
    }

    public function destroy(SeverityLevel $severityLevel)
    {
        $activeCount = SeverityLevel::where('is_active', true)
            ->where('id', '!=', $severityLevel->id)
            ->count();

        if ($activeCount < 1 && $severityLevel->is_active) {
            return response()->json([
                'message' => 'Tidak dapat menghapus tingkat keparahan terakhir yang aktif.',
            ], 422);
        }

        $severityLevel->delete();

        return response()->json([
            'message' => 'Tingkat keparahan berhasil dihapus.',
        ]);
    }
}