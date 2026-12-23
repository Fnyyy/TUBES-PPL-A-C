<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SeverityLevel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SeverityLevelController extends Controller
{
    public function publicIndex(Request $request): JsonResponse
    {
        $levels = SeverityLevel::query()
            ->active()
            ->ordered()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data tingkat keparahan aktif berhasil dimuat',
            'data' => $levels,
            'meta' => [
                'total' => $levels->count(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = SeverityLevel::query();

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('badge_color', 'like', "%{$search}%");
            });
        }

        if ($request->has('is_active') && $request->input('is_active') !== '') {
            $isActive = filter_var(
                $request->input('is_active'),
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            );
            if (!is_null($isActive)) {
                $query->where('is_active', $isActive);
            }
        }

        if ($request->filled('min_order')) {
            $query->where('level_order', '>=', (int) $request->input('min_order'));
        }

        if ($request->filled('max_order')) {
            $query->where('level_order', '<=', (int) $request->input('max_order'));
        }

        $direction = strtolower((string) $request->input('sort_dir', 'asc')) === 'desc'
            ? 'desc'
            : 'asc';

        $levels = $query
            ->orderBy('level_order', $direction)
            ->orderBy('id', 'asc')
            ->get();

        $allLevels = SeverityLevel::query()->get();

        return response()->json([
            'success' => true,
            'message' => 'Data tingkat keparahan berhasil dimuat',
            'data' => $levels,
            'summary' => [
                'total_all' => $allLevels->count(),
                'total_active' => $allLevels->where('is_active', true)->count(),
                'total_inactive' => $allLevels->where('is_active', false)->count(),
                'highest_level_order' => $allLevels->max('level_order') ?? 0,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100', 'unique:severity_levels,name'],
            'level_order' => ['required', 'integer', 'min:1', 'max:99'],
            'badge_color' => [
                'nullable',
                'string',
                'max:30',
                'regex:/^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/',
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'badge_color.regex' => 'Warna badge harus berupa kode hex valid, misalnya #dc2626.',
        ]);

        $level = SeverityLevel::create([
            'name' => trim($validated['name']),
            'level_order' => (int) $validated['level_order'],
            'badge_color' => isset($validated['badge_color']) && trim($validated['badge_color']) !== ''
                ? strtolower(trim($validated['badge_color']))
                : '#64748b',
            'description' => isset($validated['description']) && trim($validated['description']) !== ''
                ? trim($validated['description'])
                : null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Tingkat keparahan berhasil ditambahkan',
            'data' => $level,
        ], 201);
    }

    public function show(SeverityLevel $severityLevel): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Detail tingkat keparahan berhasil dimuat',
            'data' => $severityLevel,
        ]);
    }

    public function update(Request $request, SeverityLevel $severityLevel): JsonResponse
    {
        $validated = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'min:2',
                'max:100',
                Rule::unique('severity_levels', 'name')->ignore($severityLevel->id),
            ],
            'level_order' => ['sometimes', 'required', 'integer', 'min:1', 'max:99'],
            'badge_color' => [
                'nullable',
                'string',
                'max:30',
                'regex:/^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/',
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'badge_color.regex' => 'Warna badge harus berupa kode hex valid, misalnya #dc2626.',
        ]);

        if (array_key_exists('name', $validated)) {
            $severityLevel->name = trim($validated['name']);
        }

        if (array_key_exists('level_order', $validated)) {
            $severityLevel->level_order = (int) $validated['level_order'];
        }

        if (array_key_exists('badge_color', $validated)) {
            $severityLevel->badge_color = !empty($validated['badge_color'])
                ? strtolower(trim($validated['badge_color']))
                : '#64748b';
        }

        if (array_key_exists('description', $validated)) {
            $severityLevel->description = !is_null($validated['description']) && trim($validated['description']) !== ''
                ? trim($validated['description'])
                : null;
        }

        if (array_key_exists('is_active', $validated)) {
            $nextActive = (bool) $validated['is_active'];
            if ($severityLevel->is_active && !$nextActive && $this->wouldLeaveZeroActiveLevels($severityLevel)) {
                return $this->minimumActiveLevelResponse();
            }
            $severityLevel->is_active = $nextActive;
        }

        $severityLevel->save();

        return response()->json([
            'success' => true,
            'message' => 'Tingkat keparahan berhasil diperbarui',
            'data' => $severityLevel,
        ]);
    }

    public function toggleStatus(SeverityLevel $severityLevel): JsonResponse
    {
        if ($severityLevel->is_active && $this->wouldLeaveZeroActiveLevels($severityLevel)) {
            return $this->minimumActiveLevelResponse();
        }

        $severityLevel->is_active = !$severityLevel->is_active;
        $severityLevel->save();

        return response()->json([
            'success' => true,
            'message' => $severityLevel->is_active
                ? 'Tingkat keparahan berhasil diaktifkan'
                : 'Tingkat keparahan berhasil dinonaktifkan',
            'data' => $severityLevel,
        ]);
    }

    public function reorder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'exists:severity_levels,id'],
            'items.*.level_order' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        DB::transaction(function () use ($validated) {
            foreach ($validated['items'] as $item) {
                SeverityLevel::where('id', $item['id'])->update([
                    'level_order' => (int) $item['level_order'],
                ]);
            }
        });

        $updatedLevels = SeverityLevel::query()->ordered()->get();

        return response()->json([
            'success' => true,
            'message' => 'Urutan tingkat keparahan berhasil diperbarui',
            'data' => $updatedLevels,
        ]);
    }

    public function destroy(SeverityLevel $severityLevel): JsonResponse
    {
        if ($severityLevel->is_active && $this->wouldLeaveZeroActiveLevels($severityLevel)) {
            return $this->minimumActiveLevelResponse();
        }

        $severityLevel->delete();

        return response()->json([
            'success' => true,
            'message' => 'Tingkat keparahan berhasil dihapus',
        ]);
    }

    private function wouldLeaveZeroActiveLevels(SeverityLevel $target): bool
    {
        return !SeverityLevel::where('is_active', true)
            ->where('id', '!=', $target->id)
            ->exists();
    }

    private function minimumActiveLevelResponse(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Minimal satu tingkat keparahan aktif harus tetap tersedia.',
        ], 422);
    }
}