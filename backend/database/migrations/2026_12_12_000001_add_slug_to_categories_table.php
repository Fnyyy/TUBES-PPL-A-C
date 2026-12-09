<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Model Category, CategoryController, dan MasterDataService memakai kolom `slug`,
 * tetapi tidak ada migrasi yang membuatnya sehingga `migrate --seed` dan pengiriman
 * laporan gagal ("table categories has no column named slug").
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('categories', 'slug')) {
            return;
        }

        Schema::table('categories', function (Blueprint $table) {
            $table->string('slug', 120)->nullable()->after('name');
        });

        // Isi slug untuk kategori yang sudah ada; tambahkan id bila bentrok.
        $used = [];
        foreach (DB::table('categories')->orderBy('id')->get(['id', 'name']) as $row) {
            $slug = Str::slug($row->name) ?: 'kategori';
            if (isset($used[$slug])) {
                $slug .= '-' . $row->id;
            }
            $used[$slug] = true;
            DB::table('categories')->where('id', $row->id)->update(['slug' => $slug]);
        }

        Schema::table('categories', function (Blueprint $table) {
            $table->unique('slug');
        });
    }

    public function down(): void
    {
        if (!Schema::hasColumn('categories', 'slug')) {
            return;
        }

        Schema::table('categories', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn('slug');
        });
    }
};
