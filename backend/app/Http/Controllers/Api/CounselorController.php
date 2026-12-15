<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Role;
use App\Models\Institution;
use App\Models\CounselorProfile;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CounselorController extends Controller
{
    // Data aman untuk dicatat ke activity log (tanpa password)
    private function getAuditData(CounselorProfile $profile): array
    {
        $profile->load('user');

        return [
            'name' => $profile->user->name,
            'email' => $profile->user->email,
            'account_type' => $profile->account_type,
            'institution' => $profile->institution,
            'institution_id' => $profile->institution_id,
            'license_number' => $profile->license_number,
            'availability' => $profile->availability,
            'is_active' => $profile->is_active,
        ];
    }

    // Menentukan role berdasarkan jenis akun
    private function getRoleForAccountType(string $accountType): Role
    {
        $roleName = match ($accountType) {
            'counselor' => 'public_counselor',
            'partner_staff' => 'school_admin',
        };

        return Role::where('name', $roleName)->firstOrFail();
    }

    // Mencari atau membuat institusi
    private function findOrCreateInstitution(string $name): Institution
    {
        $institution = Institution::where('name', $name)->first();

        if ($institution) {
            return $institution;
        }

        $baseCode = strtoupper(Str::slug($name, '-'));

        if ($baseCode === '') {
            $baseCode = 'INSTITUSI';
        }

        $code = $baseCode;
        $number = 1;

        while (Institution::where('code', $code)->exists()) {
            $code = $baseCode . '-' . $number;
            $number++;
        }

        return Institution::create([
            'name' => $name,
            'code' => $code,
            'institution_type' => 'school',
            'is_active' => true,
        ]);
    }

    // Menampilkan daftar konselor dan staf mitra
    public function index(Request $request)
    {
        $query = CounselorProfile::with('user.assignedRole');

        if ($request->filled('account_type')) {
            $query->where('account_type', $request->account_type);
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        return response()->json([
            'message' => 'Daftar akun berhasil diambil.',
            'data' => $query->latest()->get(),
        ]);
    }

    // Menambahkan akun konselor atau staf mitra
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'account_type' => [
                'required',
                Rule::in(['counselor', 'partner_staff']),
            ],
            'institution' => ['required', 'string', 'max:255'],
            'license_number' => ['nullable', 'string', 'max:100'],
            'availability' => ['nullable', 'array'],
        ]);

        $result = DB::transaction(function () use ($validated) {
            $role = $this->getRoleForAccountType(
                $validated['account_type']
            );

            $institutionId = null;

            if ($validated['account_type'] === 'partner_staff') {
                $institution = $this->findOrCreateInstitution(
                    $validated['institution']
                );

                $institutionId = $institution->id;
            }

            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => 'staff',
                'role_id' => $role->id,
                'institution_id' => $institutionId,
            ]);

            $profile = CounselorProfile::create([
                'user_id' => $user->id,
                'account_type' => $validated['account_type'],
                'institution' => $validated['institution'],
                'institution_id' => $institutionId,
                'license_number' => $validated['license_number'] ?? null,
                'availability' => $validated['availability'] ?? null,
                'is_active' => true,
            ]);

            return $profile->load('user.assignedRole');
        });

        ActivityLogger::log(
            'account_created',
            'Menambahkan akun ' . $result->user->name . '.',
            $result,
            null,
            $this->getAuditData($result)
        );

        return response()->json([
            'message' => 'Akun berhasil ditambahkan.',
            'data' => $result,
        ], 201);
    }

    // Melihat detail akun
    public function show(string $id)
    {
        $profile = CounselorProfile::with('user.assignedRole')
            ->find($id);

        if (!$profile) {
            return response()->json([
                'message' => 'Akun tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'data' => $profile,
        ]);
    }

    // Memperbarui profil akun
    public function update(Request $request, string $id)
    {
        $profile = CounselorProfile::with('user')->find($id);

        if (!$profile) {
            return response()->json([
                'message' => 'Akun tidak ditemukan.',
            ], 404);
        }

        $oldValues = $this->getAuditData($profile);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($profile->user_id),
            ],
            'password' => ['sometimes', 'required', 'string', 'min:8'],
            'account_type' => [
                'sometimes',
                'required',
                Rule::in(['counselor', 'partner_staff']),
            ],
            'institution' => ['sometimes', 'required', 'string', 'max:255'],
            'license_number' => ['sometimes', 'nullable', 'string', 'max:100'],
            'availability' => ['sometimes', 'nullable', 'array'],
        ]);

        DB::transaction(function () use ($validated, $profile) {
            $profile->user->update(array_intersect_key(
                $validated,
                array_flip(['name', 'email', 'password'])
            ));

            $accountType = $validated['account_type']
                ?? $profile->account_type;

            $institutionName = $validated['institution']
                ?? $profile->institution;

            $role = $this->getRoleForAccountType($accountType);

            $institutionId = null;

            if ($accountType === 'partner_staff') {
                $institution = $this->findOrCreateInstitution(
                    $institutionName
                );

                $institutionId = $institution->id;
            }

            $profile->user->update([
                'role_id' => $role->id,
                'institution_id' => $institutionId,
            ]);

            $profile->update(array_intersect_key(
                $validated,
                array_flip([
                    'account_type',
                    'institution',
                    'license_number',
                    'availability',
                ])
            ) + [
                'account_type' => $accountType,
                'institution' => $institutionName,
                'institution_id' => $institutionId,
            ]);
        });

        $profile = $profile->fresh()->load('user.assignedRole');

        ActivityLogger::log(
            'account_updated',
            'Memperbarui akun ' . $profile->user->name . '.',
            $profile,
            $oldValues,
            $this->getAuditData($profile)
        );

        return response()->json([
            'message' => 'Akun berhasil diperbarui.',
            'data' => $profile,
        ]);
    }

    // Menonaktifkan akun tanpa menghapus riwayatnya
    public function destroy(string $id)
    {
        $profile = CounselorProfile::with('user')->find($id);

        if (!$profile) {
            return response()->json([
                'message' => 'Akun tidak ditemukan.',
            ], 404);
        }

        $oldValues = $this->getAuditData($profile);

        $profile->update([
            'is_active' => false,
        ]);

        $profile = $profile->fresh()->load('user');

        ActivityLogger::log(
            'account_deactivated',
            'Menonaktifkan akun ' . $profile->user->name . '.',
            $profile,
            $oldValues,
            $this->getAuditData($profile)
        );

        return response()->json([
            'message' => 'Akun berhasil dinonaktifkan.',
        ]);
    }

    // Memperbarui jadwal ketersediaan
    public function updateAvailability(Request $request, string $id)
    {
        $profile = CounselorProfile::with('user')->find($id);

        if (!$profile) {
            return response()->json([
                'message' => 'Akun tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'availability' => ['required', 'array'],
        ]);

        $oldValues = [
            'availability' => $profile->availability,
        ];

        $profile->update([
            'availability' => $validated['availability'],
        ]);

        $profile = $profile->fresh()->load('user');

        ActivityLogger::log(
            'availability_updated',
            'Memperbarui jadwal ketersediaan akun ' . $profile->user->name . '.',
            $profile,
            $oldValues,
            [
                'availability' => $profile->availability,
            ]
        );

        return response()->json([
            'message' => 'Jadwal ketersediaan berhasil diperbarui.',
            'data' => $profile,
        ]);
    }
}
