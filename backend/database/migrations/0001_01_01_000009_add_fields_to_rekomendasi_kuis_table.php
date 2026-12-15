<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rekomendasi_kuis', function (Blueprint $table) {
            $table->string('hasil', 100)->after('id');
            $table->string('judul', 150)->nullable()->after('hasil');
            $table->text('pesan')->after('judul');
            $table->string('cta_label', 100)->nullable()->after('pesan');
            $table->string('cta_url', 255)->nullable()->after('cta_label');
            $table->enum('status', ['aktif', 'nonaktif'])->default('aktif')->after('cta_url');

            $table->index(['hasil', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('rekomendasi_kuis', function (Blueprint $table) {
            $table->dropIndex(['hasil', 'status']);
            $table->dropColumn(['hasil', 'judul', 'pesan', 'cta_label', 'cta_url', 'status']);
        });
    }
};
