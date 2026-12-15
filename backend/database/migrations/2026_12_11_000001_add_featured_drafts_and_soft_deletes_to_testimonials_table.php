<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('testimonials', function (Blueprint $table) {
            $table->boolean('featured')->default(false)->after('published_at');
            $table->boolean('is_draft')->default(false)->after('featured');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('testimonials', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropColumn(['is_draft', 'featured']);
        });
    }
};
