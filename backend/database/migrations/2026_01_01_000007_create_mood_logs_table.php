<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mood_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mood_option_id')->constrained('mood_options')->onDelete('cascade');
            $table->timestamp('logged_at')->useCurrent();
            // Sengaja tidak ada user_id — anonim
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mood_logs');
    }
};

