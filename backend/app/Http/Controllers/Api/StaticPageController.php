<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StaticPage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StaticPageController extends Controller
{
    public function publicIndex(): JsonResponse
    {
        $pages = StaticPage::query()
            ->orderByDesc('is_mandatory')
            ->orderBy('id')
            ->get(['id', 'title', 'slug', 'is_mandatory', 'updated_at']);

        return response()->json([
            'data' => $pages,
        ]);
    }

    public function showBySlug(string $slug): JsonResponse
    {
        $normalized = Str::slug($slug);

        $page = StaticPage::where('slug', $normalized !== '' ? $normalized : $slug)->first();

        if (!$page) {
            return response()->json([
                'message' => 'Halaman statis tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatPage($page),
        ]);
    }

    public function imageBySlug(string $slug)
    {
        $page = StaticPage::where('slug', Str::slug($slug))->first();

        if (!$page || !$page->image_path || !Storage::disk('public')->exists($page->image_path)) {
            return response()->json([
                'message' => 'Gambar halaman tidak ditemukan.',
            ], 404);
        }

        $path = Storage::disk('public')->path($page->image_path);

        return response()->file($path, [
            'Content-Type' => Storage::disk('public')->mimeType($page->image_path) ?? 'application/octet-stream',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = StaticPage::with('user:id,name')
            ->orderByDesc('is_mandatory')
            ->orderBy('id');

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . mb_strtolower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(title) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(slug) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(content) LIKE ?', [$term]);
            });
        }

        $pages = $query->get()->map(fn (StaticPage $page) => $this->formatPage($page));

        return response()->json([
            'data' => $pages,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'   => 'required|string|min:2|max:255',
            'slug'    => 'required|string|min:2|max:255',
            'content' => 'required|string|min:10',
            'image'   => 'nullable|image|mimes:png,jpg,jpeg,webp|max:2048',
        ]);

        $slug = Str::slug($validated['slug']);

        if ($slug === '') {
            throw ValidationException::withMessages([
                'slug' => ['Slug URL harus mengandung huruf atau angka yang valid.'],
            ]);
        }

        if (StaticPage::where('slug', $slug)->exists()) {
            throw ValidationException::withMessages([
                'slug' => ['Slug URL sudah digunakan oleh halaman lain.'],
            ]);
        }

        $page = StaticPage::create([
            'user_id'      => $request->user()?->id,
            'title'        => trim($validated['title']),
            'slug'         => $slug,
            'content'      => trim($validated['content']),
            'is_mandatory' => false,
            'image_path'   => $request->hasFile('image')
                ? $request->file('image')->store('static-pages', 'public')
                : null,
        ]);

        $page->load('user:id,name');

        return response()->json([
            'message' => 'Halaman statis berhasil ditambahkan.',
            'data'    => $this->formatPage($page),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $page = StaticPage::with('user:id,name')->find($id);

        if (!$page) {
            return response()->json([
                'message' => 'Halaman statis tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatPage($page),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $page = StaticPage::find($id);

        if (!$page) {
            return response()->json([
                'message' => 'Halaman statis tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'title'   => 'sometimes|required|string|min:2|max:255',
            'slug'    => 'sometimes|required|string|min:2|max:255',
            'content' => 'sometimes|required|string|min:10',
            'image'   => 'nullable|image|mimes:png,jpg,jpeg,webp|max:2048',
        ]);

        if (array_key_exists('slug', $validated)) {
            $slug = Str::slug($validated['slug']);

            if ($slug === '') {
                throw ValidationException::withMessages([
                    'slug' => ['Slug URL harus mengandung huruf atau angka yang valid.'],
                ]);
            }

            if ($page->is_mandatory && $slug !== $page->slug) {
                throw ValidationException::withMessages([
                    'slug' => ['Slug halaman wajib tidak dapat diubah.'],
                ]);
            }

            if (StaticPage::where('slug', $slug)->where('id', '!=', $page->id)->exists()) {
                throw ValidationException::withMessages([
                    'slug' => ['Slug URL sudah digunakan oleh halaman lain.'],
                ]);
            }

            $validated['slug'] = $slug;
        }

        if (array_key_exists('title', $validated)) {
            $validated['title'] = trim($validated['title']);
        }
        if (array_key_exists('content', $validated)) {
            $validated['content'] = trim($validated['content']);
        }

        unset($validated['image']);
        $oldImagePath = $page->image_path;
        if ($request->hasFile('image')) {
            $validated['image_path'] = $request->file('image')->store('static-pages', 'public');
        }

        $page->update($validated);
        if ($request->hasFile('image') && $oldImagePath) {
            Storage::disk('public')->delete($oldImagePath);
        }
        $page->refresh()->load('user:id,name');

        return response()->json([
            'message' => 'Halaman statis berhasil diperbarui.',
            'data'    => $this->formatPage($page),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $page = StaticPage::find($id);

        if (!$page) {
            return response()->json([
                'message' => 'Halaman statis tidak ditemukan.',
            ], 404);
        }

        if ($page->is_mandatory) {
            return response()->json([
                'message' => 'Halaman wajib tidak dapat dihapus.',
            ], 422);
        }

        $page->delete();
        if ($page->image_path) {
            Storage::disk('public')->delete($page->image_path);
        }

        return response()->json([
            'message' => 'Halaman statis berhasil dihapus.',
        ]);
    }

    private function formatPage(StaticPage $page): array
    {
        return [
            'id'           => $page->id,
            'title'        => $page->title,
            'slug'         => $page->slug,
            'content'      => $page->content,
            'image_url'    => $page->image_url,
            'is_mandatory' => (bool) $page->is_mandatory,
            'author'       => $page->user?->name,
            'created_at'   => $page->created_at?->toISOString(),
            'updated_at'   => $page->updated_at?->toISOString(),
        ];
    }
}
