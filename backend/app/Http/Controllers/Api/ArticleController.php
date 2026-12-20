<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $articles = Article::with('tags:id,name,slug')
            ->when($request->filled('tag'), fn ($q) =>
                $q->whereHas('tags', fn ($t) => $t->where('slug', $request->tag)))
            ->when($request->filled('search'), function ($q) use ($request) {
                $search = $request->search;
                $likeOp = $q->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
                $q->where(fn ($w) => $w
                    ->where('title', $likeOp, "%{$search}%")
                    ->orWhere('excerpt', $likeOp, "%{$search}%"));
            })
            ->orderByDesc('created_at')
            ->paginate(min($request->integer('per_page', 9), 50));

        return response()->json($articles);
    }

    public function show(Article $article): JsonResponse
    {
        return response()->json($article->load('tags:id,name,slug'));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'     => 'required|string|max:255',
            'excerpt'   => 'required|string|max:255',
            'content'   => 'required|string',
            'image'     => 'nullable|image|mimes:png,jpg,jpeg,webp|max:2048',
            'image_url' => 'nullable|url|max:2048',
            'tags'      => 'nullable|array',
            'tags.*'    => 'integer|exists:tags,id',
        ]);

        if ($request->hasFile('image')) {
            $validated['image_path'] = $request->file('image')->store('articles', 'public');
        } elseif ($request->filled('image_url')) {
            $validated['image_path'] = $validated['image_url'];
        }

        $tagIds = $validated['tags'] ?? [];
        unset($validated['image'], $validated['image_url'], $validated['tags']);

        $article = Article::create($validated);
        $article->tags()->sync($tagIds);

        return response()->json([
            'message' => 'Artikel berhasil dibuat.',
            'article' => $article->load('tags:id,name,slug'),
        ], 201);
    }

    public function update(Request $request, Article $article): JsonResponse
    {
        $validated = $request->validate([
            'title'     => 'sometimes|required|string|max:255',
            'excerpt'   => 'sometimes|required|string|max:255',
            'content'   => 'sometimes|required|string',
            'image'     => 'nullable|image|mimes:png,jpg,jpeg,webp|max:2048',
            'image_url' => 'sometimes|nullable|url|max:2048',
            'tags'      => 'sometimes|nullable|array',
            'tags.*'    => 'integer|exists:tags,id',
        ]);

        if ($request->hasFile('image')) {
            if ($article->image_path && !str_starts_with($article->image_path, 'http')) {
                Storage::disk('public')->delete($article->image_path);
            }
            $validated['image_path'] = $request->file('image')->store('articles', 'public');
        } elseif ($request->has('image_url')) {
            if ($article->image_path && !str_starts_with($article->image_path, 'http') && $validated['image_url'] !== $article->image_path) {
                Storage::disk('public')->delete($article->image_path);
            }
            $validated['image_path'] = $validated['image_url'] ?? null;
        }

        $tagIds = $validated['tags'] ?? [];
        unset($validated['image'], $validated['image_url'], $validated['tags']);

        $article->update($validated);

        // Sync hanya jika field tags memang dikirim; kalau tidak, tag lama dibiarkan
        if ($request->has('tags')) {
            $article->tags()->sync($tagIds);
        }

        return response()->json([
            'message' => 'Artikel berhasil diperbarui.',
            'article' => $article->fresh()->load('tags:id,name,slug'),
        ]);
    }

    public function destroy(Article $article): JsonResponse
    {
        if ($article->image_path && !str_starts_with($article->image_path, 'http')) {
            Storage::disk('public')->delete($article->image_path);
        }

        $article->tags()->detach();
        $article->delete();

        return response()->json(['message' => 'Artikel berhasil dihapus.']);
    }
}