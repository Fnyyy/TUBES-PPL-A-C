<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PeerSupporter;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PeerSupporterController extends Controller
{
    // Menampilkan seluruh data duta
    public function index(Request $request)
    {
        $query = PeerSupporter::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $likeOp = $query->getConnection()->getDriverName() === 'pgsql' ? 'ILIKE' : 'LIKE';

            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('name', $likeOp, "%{$search}%")
                    ->orWhere('email', $likeOp, "%{$search}%")
                    ->orWhere('institution', $likeOp, "%{$search}%");
            });
        }

        if ($request->filled('verification_status')) {
            $query->where(
                'verification_status',
                $request->verification_status
            );
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        return response()->json([
            'message' => 'Daftar Peer Supporter berhasil diambil.',
            'data' => $query->latest()->paginate(10),
        ]);
    }

    // Pendaftaran calon duta
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:peer_supporters,email'],
            'phone' => ['required', 'string', 'max:30'],
            'institution' => ['required', 'string', 'max:255'],
            'motivation' => ['required', 'string'],
            'code_of_conduct_accepted' => ['required', 'accepted'],
        ]);

        $supporter = PeerSupporter::create([
            ...$validated,
            'accepted_at' => now(),
            'verification_status' => 'pending',
            'is_active' => true,
        ]);

        ActivityLogger::log(
            'peer_supporter_registered',
            'Pendaftaran duta Peer Supporter baru: ' . $supporter->name . '.',
            $supporter,
            null,
            $supporter->toArray()
        );

        return response()->json([
            'message' => 'Pendaftaran Peer Supporter berhasil dikirim.',
            'data' => $supporter,
        ], 201);
    }

    // Melihat detail duta
    public function show(string $id)
    {
        $supporter = PeerSupporter::find($id);

        if (!$supporter) {
            return response()->json([
                'message' => 'Data Peer Supporter tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'data' => $supporter,
        ]);
    }

    // Memperbarui profil duta
    public function update(Request $request, string $id)
    {
        $supporter = PeerSupporter::find($id);

        if (!$supporter) {
            return response()->json([
                'message' => 'Data Peer Supporter tidak ditemukan.',
            ], 404);
        }

        $oldValues = $supporter->toArray();

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('peer_supporters', 'email')->ignore($id),
            ],
            'phone' => ['sometimes', 'required', 'string', 'max:30'],
            'institution' => ['sometimes', 'required', 'string', 'max:255'],
            'motivation' => ['sometimes', 'required', 'string'],
        ]);

        $supporter->update($validated);

        ActivityLogger::log(
            'peer_supporter_updated',
            'Memperbarui profil Peer Supporter: ' . $supporter->name . '.',
            $supporter,
            $oldValues,
            $supporter->fresh()->toArray()
        );

        return response()->json([
            'message' => 'Profil Peer Supporter berhasil diperbarui.',
            'data' => $supporter->fresh(),
        ]);
    }

    // Memperbarui status verifikasi dan keaktifan
    public function updateStatus(Request $request, string $id)
    {
        $supporter = PeerSupporter::find($id);

        if (!$supporter) {
            return response()->json([
                'message' => 'Data Peer Supporter tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'verification_status' => [
                'sometimes',
                'required',
                Rule::in(['pending', 'verified', 'rejected']),
            ],
            'is_active' => ['sometimes', 'required', 'boolean'],
        ]);

        if (empty($validated)) {
            return response()->json([
                'message' => 'Tidak ada status yang diperbarui.',
            ], 422);
        }

        $oldValues = [
            'verification_status' => $supporter->verification_status,
            'is_active' => $supporter->is_active,
        ];

        $supporter->update($validated);

        ActivityLogger::log(
            'peer_supporter_status_updated',
            'Memperbarui status Peer Supporter: ' . $supporter->name . '.',
            $supporter,
            $oldValues,
            [
                'verification_status' => $supporter->verification_status,
                'is_active' => $supporter->is_active,
            ]
        );

        return response()->json([
            'message' => 'Status Peer Supporter berhasil diperbarui.',
            'data' => $supporter,
        ]);
    }

    // Menghapus data duta
    public function destroy(string $id)
    {
        $supporter = PeerSupporter::find($id);

        if (!$supporter) {
            return response()->json([
                'message' => 'Data Peer Supporter tidak ditemukan.',
            ], 404);
        }

        $oldValues = $supporter->toArray();
        $name = $supporter->name;

        ActivityLogger::log(
            'peer_supporter_deleted',
            'Menghapus data Peer Supporter: ' . $name . '.',
            $supporter,
            $oldValues,
            null
        );

        $supporter->delete();

        return response()->json([
            'message' => 'Data Peer Supporter berhasil dihapus.',
        ]);
    }
}
