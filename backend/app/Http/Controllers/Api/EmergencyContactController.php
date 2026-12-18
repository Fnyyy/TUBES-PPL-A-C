<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EmergencyContact;
use Illuminate\Http\Request;

class EmergencyContactController extends Controller
{
    public function publicIndex()
    {
        $contacts = EmergencyContact::where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return response()->json(['data' => $contacts]);
    }

    public function index()
    {
        $contacts = EmergencyContact::orderBy('sort_order')->get();

        return response()->json(['data' => $contacts]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'institution_name' => 'required|string|max:150',
            'phone_number' => 'required|string|max:50',
            'description' => 'nullable|string|max:500',
            'operational_hours' => 'nullable|string|max:120',
            'sort_order' => 'required|integer|min:1',
            'is_active' => 'boolean',
        ]);

        $contact = EmergencyContact::create([
            'institution_name' => $validated['institution_name'],
            'phone_number' => $validated['phone_number'],
            'description' => $validated['description'] ?? null,
            'operational_hours' => $validated['operational_hours'] ?? '24 Jam',
            'sort_order' => $validated['sort_order'],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'Kontak darurat nasional berhasil ditambahkan.',
            'data' => $contact,
        ], 201);
    }

    public function show(EmergencyContact $emergencyContact)
    {
        return response()->json(['data' => $emergencyContact]);
    }

    public function update(Request $request, EmergencyContact $emergencyContact)
    {
        $validated = $request->validate([
            'institution_name' => 'sometimes|required|string|max:150',
            'phone_number' => 'sometimes|required|string|max:50',
            'description' => 'nullable|string|max:500',
            'operational_hours' => 'nullable|string|max:120',
            'sort_order' => 'sometimes|required|integer|min:1',
            'is_active' => 'sometimes|boolean',
        ]);

        $emergencyContact->update($validated);

        return response()->json([
            'message' => 'Kontak darurat nasional berhasil diperbarui.',
            'data' => $emergencyContact->fresh(),
        ]);
    }

    public function destroy(EmergencyContact $emergencyContact)
    {
        $emergencyContact->delete();

        return response()->json([
            'message' => 'Kontak darurat nasional berhasil dihapus.',
        ]);
    }
}