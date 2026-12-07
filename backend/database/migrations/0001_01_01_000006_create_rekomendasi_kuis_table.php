<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tabel referensi kategori rekomendasi kuis.
     *
     * Struktur detail pesan rekomendasi dikelola pada PBI 15, sehingga pada
     * PBI 13 tabel ini dibuat minimal sebagai target foreign key.
     */
    public function up(): void
    {
        Schema::create('rekomendasi_kuis', function (Blueprint $table) {
            $table->id();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rekomendasi_kuis');
    }
};
