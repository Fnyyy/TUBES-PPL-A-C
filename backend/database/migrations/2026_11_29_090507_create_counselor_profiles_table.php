
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('counselor_profiles', function (Blueprint $table) {
            $table->id();

            // Relasi ke akun pengguna
            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->restrictOnDelete();

            // Jenis akun
            $table->enum('account_type', [
                'counselor',
                'partner_staff'
            ]);

            // Informasi institusi dan identitas profesional
            $table->string('institution');
            $table->string('license_number')->nullable();

            // Jadwal ketersediaan sesi konseling
            $table->json('availability')->nullable();

            // Status akun
            $table->boolean('is_active')->default(true);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('counselor_profiles');
    }
};
