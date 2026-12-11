<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EmergencyContact;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmergencyContactController extends Controller
{
    public function publicIndex(Request $request): JsonResponse
    {
        $query = EmergencyContact::query()->active();

        if ($request->filled('search')) {
            $query->searchKeyword((string) $request->input('search'));
        }

        if ($request->filled('operational_hours')) {
            $hoursFilter = trim((string) $request->input('operational_hours'));
            $query->where('operational_hours', $hoursFilter);
        }

        $direction = strtolower((string) $request->input('sort_dir', 'asc')) === 'desc'
            ? 'desc'
            : 'asc';

        $contacts = $query
            ->orderBy('sort_order', $direction)
            ->orderBy('institution_name', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data kontak darurat aktif berhasil dimuat',
            'data' => $contacts,
            'meta' => [
                'total' => $contacts->count(),
                'twenty_four_hour_count' => $contacts->where('is_twenty_four_hours', true)->count(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = EmergencyContact::query();

        if ($request->filled('search')) {
            $query->searchKeyword((string) $request->input('search'));
        }

        if ($request->filled('operational_hours') && $request->input('operational_hours') !== 'ALL') {
            $query->where('operational_hours', trim((string) $request->input('operational_hours')));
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

        $sortBy = in_array($request->input('sort_by'), ['sort_order', 'institution_name', 'id'], true)
            ? (string) $request->input('sort_by')
            : 'sort_order';

        $direction = strtolower((string) $request->input('sort_dir', 'asc')) === 'desc'
            ? 'desc'
            : 'asc';

        $contacts = $query
            ->orderBy($sortBy, $direction)
            ->orderBy('institution_name', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $allContacts = EmergencyContact::query()->get();

        return response()->json([
            'success' => true,
            'message' => 'Data kontak darurat berhasil dimuat',
            'data' => $contacts,
            'summary' => [
                'total_all' => $allContacts->count(),
                'total_active' => $allContacts->where('is_active', true)->count(),
                'total_inactive' => $allContacts->where('is_active', false)->count(),
                'operational_hours_list' => $allContacts
                    ->pluck('operational_hours')
                    ->filter()
                    ->unique()
                    ->values(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'institution_name' => ['required', 'string', 'min:3', 'max:150'],
            'phone_number' => [
                'required',
                'string',
                'min:3',
                'max:50',
                'regex:/^[0-9+\-\s()]+$/',
                'unique:emergency_contacts,phone_number',
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'operational_hours' => ['nullable', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'institution_name.required' => 'Nama instansi atau kontak darurat wajib diisi.',
            'institution_name.min' => 'Nama instansi minimal terdiri dari :min karakter.',
            'institution_name.max' => 'Nama instansi maksimal terdiri dari :max karakter.',
            'phone_number.required' => 'Nomor kontak darurat wajib diisi.',
            'phone_number.regex' => 'Format nomor kontak hanya boleh berisi angka, spasi, tanda +, -, atau tanda kurung.',
            'phone_number.unique' => 'Nomor kontak darurat tersebut sudah terdaftar.',
            'sort_order.integer' => 'Urutan tampil harus berupa angka bulat.',
            'sort_order.min' => 'Urutan tampil minimal :min.',
        ]);

        $normalizedPhone = EmergencyContact::normalizePhone($validated['phone_number']);

        $duplicateNormalized = EmergencyContact::query()
            ->where('phone_number', $normalizedPhone)
            ->exists();

        if ($duplicateNormalized) {
            return response()->json([
                'success' => false,
                'message' => 'Nomor kontak darurat tersebut sudah terdaftar setelah dinormalisasi.',
            ], 422);
        }

        $nextSortOrder = isset($validated['sort_order'])
            ? (int) $validated['sort_order']
            : ((int) EmergencyContact::query()->max('sort_order') + 1);

        $contact = EmergencyContact::create([
            'institution_name' => trim($validated['institution_name']),
            'phone_number' => $normalizedPhone,
            'description' => isset($validated['description']) && trim($validated['description']) !== ''
                ? trim($validated['description'])
                : null,
            'operational_hours' => isset($validated['operational_hours']) && trim($validated['operational_hours']) !== ''
                ? trim($validated['operational_hours'])
                : '24 Jam',
            'sort_order' => max(1, $nextSortOrder),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Kontak darurat berhasil ditambahkan',
            'data' => $contact->fresh(),
        ], 201);
    }

    public function show(EmergencyContact $emergencyContact): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Detail kontak darurat berhasil dimuat',
            'data' => $emergencyContact,
        ]);
    }

    public function update(Request $request, EmergencyContact $emergencyContact): JsonResponse
    {
        $validated = $request->validate([
            'institution_name' => ['sometimes', 'required', 'string', 'min:3', 'max:150'],
            'phone_number' => [
                'sometimes',
                'required',
                'string',
                'min:3',
                'max:50',
                'regex:/^[0-9+\-\s()]+$/',
                Rule::unique('emergency_contacts', 'phone_number')->ignore($emergencyContact->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'operational_hours' => ['nullable', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'institution_name.required' => 'Nama instansi tidak boleh kosong saat diperbarui.',
            'institution_name.min' => 'Nama instansi minimal terdiri dari :min karakter.',
            'institution_name.max' => 'Nama instansi maksimal terdiri dari :max karakter.',
            'phone_number.required' => 'Nomor kontak darurat tidak boleh kosong saat diperbarui.',
            'phone_number.regex' => 'Format nomor kontak hanya boleh berisi angka, spasi, tanda +, -, atau tanda kurung.',
            'sort_order.integer' => 'Urutan tampil harus berupa angka bulat.',
            'sort_order.min' => 'Urutan tampil minimal :min.',
        ]);

        if (array_key_exists('institution_name', $validated)) {
            $emergencyContact->institution_name = trim($validated['institution_name']);
        }

        if (array_key_exists('phone_number', $validated)) {
            $normalizedPhone = EmergencyContact::normalizePhone($validated['phone_number']);
            $existsOther = EmergencyContact::query()
                ->where('phone_number', $normalizedPhone)
                ->where('id', '!=', $emergencyContact->id)
                ->exists();

            if ($existsOther) {
                return response()->json([
                    'success' => false,
                    'message' => 'Nomor kontak darurat sudah digunakan oleh entitas lain.',
                ], 422);
            }

            $emergencyContact->phone_number = $normalizedPhone;
        }

        if (array_key_exists('description', $validated)) {
            $trimmedDesc = trim((string) ($validated['description'] ?? ''));
            $emergencyContact->description = $trimmedDesc !== '' ? $trimmedDesc : null;
        }

        if (array_key_exists('operational_hours', $validated)) {
            $trimmedHours = trim((string) ($validated['operational_hours'] ?? ''));
            $emergencyContact->operational_hours = $trimmedHours !== '' ? $trimmedHours : '24 Jam';
        }

        if (array_key_exists('sort_order', $validated) && !is_null($validated['sort_order'])) {
            $emergencyContact->sort_order = max(1, (int) $validated['sort_order']);
        }

        if (array_key_exists('is_active', $validated)) {
            $emergencyContact->is_active = (bool) $validated['is_active'];
        }

        $emergencyContact->save();

        return response()->json([
            'success' => true,
            'message' => 'Kontak darurat berhasil diperbarui',
            'data' => $emergencyContact->fresh(),
        ]);
    }

    public function toggleStatus(EmergencyContact $emergencyContact): JsonResponse
    {
        $emergencyContact->is_active = !$emergencyContact->is_active;
        $emergencyContact->save();

        return response()->json([
            'success' => true,
            'message' => $emergencyContact->is_active
                ? 'Kontak darurat berhasil diaktifkan'
                : 'Kontak darurat berhasil dinonaktifkan',
            'data' => $emergencyContact->fresh(),
        ]);
    }

    public function destroy(EmergencyContact $emergencyContact): JsonResponse
    {
        $emergencyContact->delete();

        return response()->json([
            'success' => true,
            'message' => 'Kontak darurat berhasil dihapus',
        ]);
    }
}