<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AccessControlSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            // 1. Daftar role
            $roleDefinitions = [
                'super_admin' => [
                    'display_name' => 'Super Admin',
                    'description' => 'Mengelola seluruh platform YouthHeal.',
                ],
                'public_counselor' => [
                    'display_name' => 'Konselor Publik',
                    'description' => 'Menangani laporan umum atau independen.',
                ],
                'school_admin' => [
                    'display_name' => 'Admin/Guru BK Sekolah Mitra',
                    'description' => 'Menangani laporan dari institusinya sendiri.',
                ],
            ];

            $roleIds = [];

            foreach ($roleDefinitions as $name => $data) {
                $roleIds[$name] = DB::table('roles')
                    ->updateOrInsert(
                        ['name' => $name],
                        array_merge($data, [
                            'created_at' => now(),
                            'updated_at' => now(),
                        ])
                    );

                $roleIds[$name] = DB::table('roles')
                    ->where('name', $name)
                    ->value('id');
            }

            // 2. Daftar permission
            $permissionDefinitions = [
                'accounts.manage' => 'Mengelola akun pengguna',
                'roles.manage' => 'Mengelola role dan hak akses',
                'institutions.manage' => 'Mengelola institusi mitra',
                'reports.public.view' => 'Melihat laporan publik',
                'reports.public.manage' => 'Menangani laporan publik',
                'reports.school.view' => 'Melihat laporan sekolah',
                'reports.school.manage' => 'Menangani laporan sekolah',
                'activity_logs.view' => 'Melihat audit trail',
            ];

            $permissionIds = [];

            foreach ($permissionDefinitions as $name => $displayName) {
                DB::table('permissions')->updateOrInsert(
                    ['name' => $name],
                    [
                        'display_name' => $displayName,
                        'description' => $displayName,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );

                $permissionIds[$name] = DB::table('permissions')
                    ->where('name', $name)
                    ->value('id');
            }

            // 3. Hak akses setiap role
            $rolePermissionMap = [
                'super_admin' => array_keys($permissionDefinitions),

                'public_counselor' => [
                    'reports.public.view',
                    'reports.public.manage',
                ],

                'school_admin' => [
                    'reports.school.view',
                    'reports.school.manage',
                ],
            ];

            foreach ($rolePermissionMap as $roleName => $permissions) {
                foreach ($permissions as $permissionName) {
                    DB::table('role_permissions')->updateOrInsert(
                        [
                            'role_id' => $roleIds[$roleName],
                            'permission_id' => $permissionIds[$permissionName],
                        ],
                        [
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]
                    );
                }
            }

            // 4. Petugas YouthHeal menjadi Super Admin sementara,
            //    serta akun demo default lainnya dipetakan ke role yang sesuai.
            $superAdmin = DB::table('users')
                ->where('email', 'bk@sekolah.ac.id')
                ->first();

            if ($superAdmin) {
                DB::table('users')
                    ->where('id', $superAdmin->id)
                    ->update([
                        'role_id' => $roleIds['super_admin'],
                        'institution_id' => null,
                        'updated_at' => now(),
                    ]);
            }

            $defaultPublicCounselor = DB::table('users')
                ->where('email', 'staff@sekolah.ac.id')
                ->whereNull('role_id')
                ->first();

            if ($defaultPublicCounselor) {
                DB::table('users')
                    ->where('id', $defaultPublicCounselor->id)
                    ->update([
                        'role_id' => $roleIds['public_counselor'],
                        'institution_id' => null,
                        'updated_at' => now(),
                    ]);
            }

            $defaultSchoolAdmin = DB::table('users')
                ->where('email', 'bk@sekolah.sch.id')
                ->whereNull('role_id')
                ->first();

            if ($defaultSchoolAdmin) {
                $defaultInstitutionId = DB::table('institutions')
                    ->where('is_active', true)
                    ->orderBy('id')
                    ->value('id');

                DB::table('users')
                    ->where('id', $defaultSchoolAdmin->id)
                    ->update([
                        'role_id' => $roleIds['school_admin'],
                        'institution_id' => $defaultInstitutionId,
                        'updated_at' => now(),
                    ]);
            }

            // 5. Petakan akun konselor dan staf mitra yang sudah ada
            $profiles = DB::table('counselor_profiles')->get();

            foreach ($profiles as $profile) {
                $roleName = $profile->account_type === 'partner_staff'
                    ? 'school_admin'
                    : 'public_counselor';

                $institutionId = null;

                if ($profile->account_type === 'partner_staff') {
                    $institutionName = trim($profile->institution);

                    $institutionCode = Str::upper(
                        Str::slug($institutionName, '-')
                    );

                    DB::table('institutions')->updateOrInsert(
                        ['name' => $institutionName],
                        [
                            'code' => $institutionCode,
                            'institution_type' => 'school',
                            'is_active' => true,
                            'updated_at' => now(),
                            'created_at' => now(),
                        ]
                    );

                    $institutionId = DB::table('institutions')
                        ->where('name', $institutionName)
                        ->value('id');

                    DB::table('counselor_profiles')
                        ->where('id', $profile->id)
                        ->update(['institution_id' => $institutionId]);
                }

                DB::table('users')
                    ->where('id', $profile->user_id)
                    ->update([
                        'role_id' => $roleIds[$roleName],
                        'institution_id' => $institutionId,
                        'updated_at' => now(),
                    ]);
            }
        });
    }
}
