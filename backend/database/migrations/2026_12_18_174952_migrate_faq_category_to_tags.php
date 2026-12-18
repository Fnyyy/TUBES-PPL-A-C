<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();

        DB::table('faqs')
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->orderBy('id')
            ->get(['id', 'category'])
            ->each(function ($faq) use ($now) {
                $name = trim($faq->category);
                $slug = Str::slug($name);

                if ($slug === '') {
                    return;
                }

                // "Pembayaran" dan "pembayaran" menghasilkan slug sama, jadi dipakai ulang
                $tagId = DB::table('tags')->where('slug', $slug)->value('id')
                    ?? DB::table('tags')->insertGetId([
                        'name'       => $name,
                        'slug'       => $slug,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);

                DB::table('taggables')->insertOrIgnore([
                    'tag_id'        => $tagId,
                    'taggable_id'   => $faq->id,
                    'taggable_type' => 'App\\Models\\Faq',
                    'created_at'    => $now,
                    'updated_at'    => $now,
                ]);
            });

        Schema::table('faqs', function (Blueprint $table) {
            $table->dropColumn('category');
        });
    }

    public function down(): void
    {
        Schema::table('faqs', function (Blueprint $table) {
            $table->string('category')->nullable()->after('answer');
        });

        // Kembalikan nama tag pertama tiap FAQ ke kolom category
        DB::table('taggables')
            ->join('tags', 'tags.id', '=', 'taggables.tag_id')
            ->where('taggables.taggable_type', 'App\\Models\\Faq')
            ->orderBy('taggables.id')
            ->get(['taggables.taggable_id', 'tags.name'])
            ->unique('taggable_id')
            ->each(fn ($row) => DB::table('faqs')
                ->where('id', $row->taggable_id)
                ->update(['category' => $row->name]));
    }
};