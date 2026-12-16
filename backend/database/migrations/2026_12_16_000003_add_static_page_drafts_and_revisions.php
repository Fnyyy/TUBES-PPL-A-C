<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('static_pages', function (Blueprint $table) {
            $table->boolean('is_published')->default(true);
        });

        Schema::create('static_page_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('static_page_id')->constrained('static_pages')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('version');
            $table->string('title');
            $table->string('slug');
            $table->text('content');
            $table->string('image_path')->nullable();
            $table->string('status', 20)->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->unique(['static_page_id', 'version']);
        });

        $now = now();
        DB::table('static_pages')->orderBy('id')->get()->each(function ($page) use ($now) {
            DB::table('static_page_revisions')->insert([
                'static_page_id' => $page->id,
                'user_id' => $page->user_id,
                'version' => 1,
                'title' => $page->title,
                'slug' => $page->slug,
                'content' => $page->content,
                'image_path' => $page->image_path,
                'status' => 'published',
                'published_at' => $page->updated_at ?? $now,
                'created_at' => $page->updated_at ?? $now,
                'updated_at' => $page->updated_at ?? $now,
            ]);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('static_page_revisions');

        Schema::table('static_pages', function (Blueprint $table) {
            $table->dropColumn('is_published');
        });
    }
};
