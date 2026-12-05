<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hasil_kuis', function (Blueprint $table) {
            $table->id();
            $table->integer('skor_total')->default(0);
            $table->integer('skor_maksimal')->default(0);
            $table->string('kategori_hasil', 100);
            $table->foreignId('kuisrekomendasi_id')
                ->nullable()
                ->constrained('rekomendasi_kuis')
                ->nullOnDelete();
            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('tanggal')->useCurrent();
            $table->timestamps();

            $table->index(['tanggal', 'kuisrekomendasi_id']);
            $table->index('kategori_hasil');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hasil_kuis');
    }
};
