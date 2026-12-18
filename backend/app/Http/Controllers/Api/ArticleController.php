<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ArticleController extends Controller
{
    public function index(): JsonResponse
    {
        $articles = Article::orderByDesc('created_at')->paginate(9);

        return response()->json($articles);
    }

    public function show(Article $article): JsonResponse
    {
        return response()->json($article);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'   => 'required|string|max:255',
            'excerpt' => 'required|string|max:255',
            'content' => 'required|string',
            'image'   => 'nullable|image|mimes:png,jpg,jpeg,webp|max:2048',
        ]);

        if ($request->hasFile('image')) {
            $validated['image_path'] = $request->file('image')->store('articles', 'public');
        }

        unset($validated['image']);

        $article = Article::create($validated);

        return response()->json([
            'message' => 'Artikel berhasil dibuat.',
            'article' => $article,
        ], 201);
    }

    public function update(Request $request, Article $article): JsonResponse
    {
        $validated = $request->validate([
            'title'   => 'sometimes|required|string|max:255',
            'excerpt' => 'sometimes|required|string|max:255',
            'content' => 'sometimes|required|string',
            'image'   => 'nullable|image|mimes:png,jpg,jpeg,webp|max:2048',
        ]);

        if ($request->hasFile('image')) {
            if ($article->image_path) {
                Storage::disk('public')->delete($article->image_path);
            }
            $validated['image_path'] = $request->file('image')->store('articles', 'public');
        }

        unset($validated['image']);

        $article->update($validated);

        return response()->json([
            'message' => 'Artikel berhasil diperbarui.',
            'article' => $article->fresh(),
        ]);
    }

    public function destroy(Article $article): JsonResponse
    {
        if ($article->image_path) {
            Storage::disk('public')->delete($article->image_path);
        }

        $article->delete();

        return response()->json(['message' => 'Artikel berhasil dihapus.']);
    }
}