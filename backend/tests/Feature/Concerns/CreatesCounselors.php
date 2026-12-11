<?php

namespace Tests\Feature\Concerns;

use App\Models\Category;
use App\Models\Institution;
use App\Models\Report;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\AccessControlSeeder;
use Illuminate\Support\Facades\Hash;

/**
 * Helper pengujian modul laporan (PBI 1-3): membuat konselor per role dan laporan contoh.
 */
trait CreatesCounselors
{
    protected function seedAccessControl(): void
    {
        $this->seed(AccessControlSeeder::class);
    }

    protected function makeUserWithRole(string $roleName, ?int $institutionId = null): User
    {
        return User::create([
            'name' => ucfirst(str_replace('_', ' ', $roleName)),
            'email' => $roleName . uniqid() . '@youthheal.test',
            'password' => Hash::make('password'),
            'role' => 'staff',
            'role_id' => Role::where('name', $roleName)->value('id'),
            'institution_id' => $institutionId,
        ]);
    }

    protected function makeReport(array $attributes = []): Report
    {
        $categoryId = Category::query()->value('id') ?? Category::create(['name' => 'Perundungan Verbal'])->id;

        return Report::create(array_merge([
            'category_id' => $categoryId,
            'source' => 'public',
            'severity' => 'Sedang',
            'description' => 'Kronologi contoh laporan perundungan untuk keperluan pengujian.',
            'status' => 'Pending',
        ], $attributes));
    }

    protected function makeInstitution(string $code = 'SMA-TEST'): Institution
    {
        return Institution::create(['name' => "Sekolah {$code}", 'code' => $code, 'is_active' => true]);
    }
}
