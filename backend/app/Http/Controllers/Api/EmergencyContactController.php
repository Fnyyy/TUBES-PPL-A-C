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
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%")
                    ->orWhere('service_type', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('service_type')) {
            $query->byServiceType(trim((string) $request->input('service_type')));
        }

        $contacts = $query->orderBy('name')->orderBy('id')->get();

        return response()->json([
            'success' => true,
            'message' => 'Data kontak darurat aktif berhasil dimuat',
            'data' => $contacts,
            'meta' => [
                'total' => $contacts->count(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = EmergencyContact::query();

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%")
                    ->orWhere('service_type', 'like', "%{$search}%")
                    ->orWhere('operating_hours', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('service_type') && $request->input('service_type') !== 'ALL') {
            $query->byServiceType(trim((string) $request->input('service_type')));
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

        $direction = strtolower((string) $request->input('sort_dir', 'asc')) === 'desc'
            ? 'desc'
            : 'asc';

        $contacts = $query
            ->orderBy('name', $direction)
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
                'service_types' => $allContacts
                    ->pluck('service_type')
                    ->filter()
                    ->unique()
                    ->values(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'phone_number' => [
                'required',
                'string',
                'min:3',
                'max:40',
                'regex:/^[0-9+\-\s()]+$/',
                'unique:emergency_contacts,phone_number',
            ],
            'service_type' => ['nullable', 'string', 'max:80'],
            'operating_hours' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'phone_number.regex' => 'Format nomor kontak hanya boleh berisi angka, spasi, tanda +, -, atau tanda kurung.',
            'phone_number.unique' => 'Nomor kontak darurat tersebut sudah terdaftar.',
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

        $contact = EmergencyContact::create([
            'name' => trim($validated['name']),
            'phone_number' => $normalizedPhone,
            'service_type' => isset($validated['service_type']) && trim($validated['service_type']) !== ''
                ? trim($validated['service_type'])
                : 'Layanan Darurat',
            'operating_hours' => isset($validated['operating_hours']) && trim($validated['operating_hours']) !== ''
                ? trim($validated['operating_hours'])
                : '24 Jam',
            'description' => isset($validated['description']) && trim($validated['description']) !== ''
                ? trim($validated['description'])
                : null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Kontak darurat berhasil ditambahkan',
            'data' => $contact,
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
            'name' => ['sometimes', 'required', 'string', 'min:3', 'max:120'],
            'phone_number' => [
                'sometimes',
                'required',
                'string',
                'min:3',
                'max:40',
                'regex:/^[0-9+\-\s()]+$/',
                Rule::unique('emergency_contacts', 'phone_number')->ignore($emergencyContact->id),
            ],
            'service_type' => ['nullable', 'string', 'max:80'],
            'operating_hours' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'phone_number.regex' => 'Format nomor kontak hanya boleh berisi angka, spasi, tanda +, -, atau tanda kurung.',
        ]);

        if (array_key_exists('name', $validated)) {
            $emergencyContact->name = trim($validated['name']);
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

        if (array_key_exists('service_type', $validated)) {
            $emergencyContact->service_type = !empty($validated['service_type'])
                ? trim($validated['service_type'])
                : 'Layanan Darurat';
        }

        if (array_key_exists('operating_hours', $validated)) {
            $emergencyContact->operating_hours = !empty($validated['operating_hours'])
                ? trim($validated['operating_hours'])
                : '24 Jam';
        }

        if (array_key_exists('description', $validated)) {
            $emergencyContact->description = !is_null($validated['description']) && trim($validated['description']) !== ''
                ? trim($validated['description'])
                : null;
        }

        if (array_key_exists('is_active', $validated)) {
            $emergencyContact->is_active = (bool) $validated['is_active'];
        }

        $emergencyContact->save();

        return response()->json([
            'success' => true,
            'message' => 'Kontak darurat berhasil diperbarui',
            'data' => $emergencyContact,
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
            'data' => $emergencyContact,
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