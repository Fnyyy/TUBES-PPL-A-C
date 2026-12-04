<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('soal_kuis', function (Blueprint $table) {
            $table->id('id_soal');
            $table->string('pertanyaan');
            $table->string('pilihan_a');
            $table->string('pilihan_b');
            $table->integer('bobot_a')->default(0);
            $table->integer('bobot_b')->default(0);
            $table->enum('status', ['aktif', 'nonaktif'])->default('aktif');
            $table->unsignedInteger('urutan')->default(0);
            $table->foreignId('kuisrekomendasi_id')
                ->nullable()
                ->constrained('rekomendasi_kuis')
                ->nullOnDelete();
            $table->timestamps();

            $table->index(['status', 'urutan']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('soal_kuis');
    }
};
