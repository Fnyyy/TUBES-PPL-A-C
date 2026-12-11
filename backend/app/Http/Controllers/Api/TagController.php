<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TagController extends Controller
{
    // PUBLIC: daftar tag untuk filter artikel/FAQ
    public function publicIndex()
    {
        $tags = Tag::orderBy('name')->get(['id', 'name', 'slug']);

        return response()->json(['data' => $tags]);
    }

    // ADMIN: daftar tag + jumlah pemakaian
    public function index()
    {
        $tags = Tag::withCount(['articles', 'faqs'])
            ->orderBy('name')
            ->paginate(15);

        return response()->json($tags);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $slug = Str::slug($request->name);

        $request->merge(['slug' => $slug])->validate([
            'slug' => ['unique:tags,slug'],
        ], [
            'slug.unique' => 'Tag dengan nama ini sudah ada.',
        ]);

        $tag = Tag::create([
            'name' => $request->name,
            'slug' => $slug,
        ]);

        return response()->json([
            'message' => 'Tag berhasil ditambahkan.',
            'data'    => $tag,
        ], 201);
    }

    public function show(Tag $tag)
    {
        $tag->loadCount(['articles', 'faqs']);

        return response()->json(['data' => $tag]);
    }

    public function update(Request $request, Tag $tag)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $slug = Str::slug($request->name);

        $request->merge(['slug' => $slug])->validate([
            'slug' => [Rule::unique('tags', 'slug')->ignore($tag->id)],
        ], [
            'slug.unique' => 'Tag dengan nama ini sudah ada.',
        ]);

        $tag->update([
            'name' => $request->name,
            'slug' => $slug,
        ]);

        return response()->json([
            'message' => 'Tag berhasil diperbarui.',
            'data'    => $tag,
        ]);
    }

    public function destroy(Tag $tag)
    {
        $tag->delete(); // relasi di taggables ikut terhapus (cascade)

        return response()->json(['message' => 'Tag berhasil dihapus.']);
    }
}