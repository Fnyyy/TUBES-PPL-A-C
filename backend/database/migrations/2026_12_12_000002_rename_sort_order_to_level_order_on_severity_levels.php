<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Model SeverityLevel dan SeverityLevelController memakai `level_order`, sedangkan
 * migrasi awal membuat kolom `sort_order`. Samakan nama kolom dengan model.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('severity_levels', 'sort_order') && !Schema::hasColumn('severity_levels', 'level_order')) {
            Schema::table('severity_levels', function (Blueprint $table) {
                $table->renameColumn('sort_order', 'level_order');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('severity_levels', 'level_order') && !Schema::hasColumn('severity_levels', 'sort_order')) {
            Schema::table('severity_levels', function (Blueprint $table) {
                $table->renameColumn('level_order', 'sort_order');
            });
        }
    }
};
