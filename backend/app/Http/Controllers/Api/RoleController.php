<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Permission;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RoleController extends Controller
{
    /**
     * Menampilkan semua role dan permission yang tersedia.
     */
    public function index()
    {
        $roles = Role::with('permissions')
            ->orderBy('id')
            ->get();

        $permissions = Permission::orderBy('id')->get();

        return response()->json([
            'message' => 'Daftar role berhasil diambil.',
            'data' => $roles,
            'permissions' => $permissions,
        ]);
    }

    /**
     * Mengubah daftar permission suatu role.
     */
    public function updatePermissions(Request $request, int $id)
    {
        $validated = $request->validate([
            'permissions' => ['required', 'array'],
            'permissions.*' => [
                'required',
                'integer',
                'distinct',
                'exists:permissions,id',
            ],
        ]);

        $role = Role::with('permissions')->findOrFail($id);

        // Super Admin harus tetap memiliki hak mengelola role.
        if ($role->name === 'super_admin') {
            $rolesManagePermission = Permission::where(
                'name',
                'roles.manage'
            )->first();

            if (
                $rolesManagePermission &&
                !in_array(
                    $rolesManagePermission->id,
                    $validated['permissions']
                )
            ) {
                throw ValidationException::withMessages([
                    'permissions' => [
                        'Permission roles.manage wajib dipertahankan untuk Super Admin.',
                    ],
                ]);
            }
        }

        // Simpan permission sebelum perubahan.
        $oldPermissions = $role->permissions()
            ->pluck('permissions.name')
            ->toArray();

        DB::transaction(function () use ($role, $validated) {
            $role->permissions()->sync($validated['permissions']);
        });

        $role->load('permissions');

        // Simpan permission setelah perubahan.
        $newPermissions = $role->permissions
            ->pluck('name')
            ->toArray();

        ActivityLogger::log(
            'role_permissions_updated',
            'Mengubah hak akses untuk role ' . $role->name . '.',
            $role,
            [
                'permissions' => $oldPermissions,
            ],
            [
                'permissions' => $newPermissions,
            ]
        );

        return response()->json([
            'message' => 'Hak akses role berhasil diperbarui.',
            'data' => $role,
        ]);
    }
}
