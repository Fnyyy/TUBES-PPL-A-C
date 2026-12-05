
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Institusi sekolah atau kampus mitra
        Schema::create('institutions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->string('institution_type')->default('school');
            $table->string('address')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 2. Role pengguna
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('display_name');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 3. Daftar hak akses
        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('display_name');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 4. Relasi role dengan permission
        Schema::create('role_permissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')->constrained()->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained()->cascadeOnDelete();
            $table->unique(['role_id', 'permission_id']);
            $table->timestamps();
        });

        // 5. Tambahkan role dan institusi ke pengguna
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('role_id')
                ->nullable()
                ->after('role')
                ->constrained('roles')
                ->restrictOnDelete();

            $table->foreignId('institution_id')
                ->nullable()
                ->after('role_id')
                ->constrained('institutions')
                ->restrictOnDelete();
        });

        // 6. Hubungkan profil konselor dengan institusi
        Schema::table('counselor_profiles', function (Blueprint $table) {
            $table->foreignId('institution_id')
                ->nullable()
                ->after('institution')
                ->constrained('institutions')
                ->restrictOnDelete();
        });

        // 7. Bedakan laporan umum dan laporan sekolah
        Schema::table('reports', function (Blueprint $table) {
            $table->string('source')->default('public')->after('category_id');
            $table->foreignId('institution_id')
                ->nullable()
                ->after('source')
                ->constrained('institutions')
                ->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropForeign(['institution_id']);
            $table->dropColumn(['institution_id', 'source']);
        });

        Schema::table('counselor_profiles', function (Blueprint $table) {
            $table->dropForeign(['institution_id']);
            $table->dropColumn('institution_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['institution_id']);
            $table->dropForeign(['role_id']);
            $table->dropColumn(['institution_id', 'role_id']);
        });

        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('roles');
        Schema::dropIfExists('institutions');
    }
};
