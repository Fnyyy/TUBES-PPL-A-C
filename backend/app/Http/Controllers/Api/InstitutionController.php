<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Institution;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InstitutionController extends Controller
{
    private const TYPES = ['school', 'university', 'other'];

    /**
     * Daftar institusi mitra aktif untuk dropdown formulir laporan (PBI-01).
     * Hanya field yang aman untuk publik yang dikirim.
     */
    public function publicIndex(): JsonResponse
    {
        $institutions = Institution::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'institution_type']);

        return response()->json(['data' => $institutions]);
    }

    /**
     * Daftar seluruh institusi (termasuk nonaktif) untuk pengelolaan.
     * Query: search (nama/kode), is_active (true/false).
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $query = Institution::query()->withCount('reports');

        $searchTerm = data_get($validated, 'search');
        if (! empty($searchTerm)) {
            $term = '%' . str_replace(['%', '_'], ['\%', '\_'], (string) $searchTerm) . '%';
            $query->where(function ($innerQuery) use ($term) {
                $innerQuery->where('name', 'like', $term)->orWhere('code', 'like', $term);
            });
        }

        if ($request->has('is_active') && $request->input('is_active') !== null && $request->input('is_active') !== '') {
            $query->where('is_active', $request->boolean('is_active'));
        }

        return response()->json(['data' => $query->orderBy('name')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->normalizeCode($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:50', 'unique:institutions,code'],
            'institution_type' => ['required', Rule::in(self::TYPES)],
            'address' => ['nullable', 'string', 'max:255'],
        ]);

        $institution = Institution::create($validated + ['is_active' => true]);

        ActivityLogger::log(
            'institution_created',
            "Menambahkan institusi mitra {$institution->name} ({$institution->code})",
            $institution,
            null,
            $institution->only(['name', 'code', 'institution_type', 'address'])
        );

        return response()->json(['data' => $institution], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $institution = Institution::findOrFail($id);
        $this->normalizeCode($request);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'code' => ['sometimes', 'required', 'string', 'max:50', Rule::unique('institutions', 'code')->ignore($institution->id)],
            'institution_type' => ['sometimes', 'required', Rule::in(self::TYPES)],
            'address' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $fields = ['name', 'code', 'institution_type', 'address', 'is_active'];
        $oldValues = $institution->only($fields);
        $institution->update($validated);
        $this->logInstitutionChanges($institution, $oldValues, $institution->only($fields));

        return response()->json(['data' => $institution]);
    }

    private function logInstitutionChanges(Institution $institution, array $oldValues, array $newValues): void
    {
        $changed = array_keys(array_diff_assoc($newValues, $oldValues));
        if ($changed === []) {
            return;
        }

        ActivityLogger::log(
            'institution_updated',
            "Memperbarui institusi mitra {$institution->name} ({$institution->code})",
            $institution,
            array_intersect_key($oldValues, array_flip($changed)),
            array_intersect_key($newValues, array_flip($changed))
        );
    }

    /**
     * Nonaktifkan institusi (soft): data dan laporan lama tetap utuh,
     * hanya hilang dari pilihan publik.
     */
    public function deactivate(int $id): JsonResponse
    {
        $institution = Institution::findOrFail($id);

        if ($institution->is_active) {
            $institution->update(['is_active' => false]);

            ActivityLogger::log(
                'institution_deactivated',
                "Menonaktifkan institusi mitra {$institution->name} ({$institution->code})",
                $institution,
                ['is_active' => true],
                ['is_active' => false]
            );
        }

        return response()->json(['data' => $institution]);
    }

    /** Kode institusi selalu disimpan huruf besar tanpa spasi di tepi. */
    private function normalizeCode(Request $request): void
    {
        if (is_string($request->input('code'))) {
            $request->merge(['code' => strtoupper(trim($request->input('code')))]);
        }
    }
}
