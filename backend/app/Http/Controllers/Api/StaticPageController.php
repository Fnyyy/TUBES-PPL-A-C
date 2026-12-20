<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StaticPage;
use App\Models\StaticPageRevision;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StaticPageController extends Controller
{
    public function publicIndex(): JsonResponse
    {
        $pages = StaticPage::query()
            ->where('is_published', true)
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

        $page = StaticPage::where('is_published', true)
            ->where('slug', $normalized !== '' ? $normalized : $slug)
            ->first();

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
        $page = StaticPage::where('is_published', true)
            ->where('slug', Str::slug($slug))
            ->first();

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
        $query = $request->boolean('trash')
            ? StaticPage::onlyTrashed()->with('user:id,name')->orderByDesc('deleted_at')
            : StaticPage::with('user:id,name')->orderByDesc('is_mandatory')->orderBy('id');

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . mb_strtolower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(title) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(slug) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(content) LIKE ?', [$term]);
            });
        }

        $pages = $query->get()->map(fn (StaticPage $page) => $this->formatPage($page, true));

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
            'status'  => 'nullable|in:draft,published',
        ]);

        $slug = Str::slug($validated['slug']);
        $status = $validated['status'] ?? 'published';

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

        $title = trim($validated['title']);
        $content = $this->sanitizeRichContent(trim($validated['content']));
        $imagePath = $request->hasFile('image')
            ? $request->file('image')->store('static-pages', 'public')
            : null;

        $page = DB::transaction(function () use ($request, $title, $slug, $content, $imagePath, $status) {
            $page = StaticPage::create([
                'user_id'      => $request->user()?->id,
                'title'        => $title,
                'slug'         => $slug,
                'content'      => $content,
                'is_mandatory' => false,
                'is_published' => $status === 'published',
                'image_path'   => $imagePath,
            ]);

            $this->createRevision($page, $request, $title, $slug, $content, $imagePath, $status);

            return $page;
        });

        $page->load('user:id,name');

        return response()->json([
            'message' => $status === 'draft'
                ? 'Draf halaman statis berhasil disimpan.'
                : 'Halaman statis berhasil dipublikasikan.',
            'data'    => $this->formatPage($page, true),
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
            'data' => $this->formatPage($page, true),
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
            'status'  => 'nullable|in:draft,published',
        ]);

        $status = $validated['status'] ?? 'published';

        $this->validateAndNormalizeUpdateSlug($validated, $page);

        if (array_key_exists('title', $validated)) {
            $validated['title'] = trim($validated['title']);
        }
        if (array_key_exists('content', $validated)) {
            $validated['content'] = $this->sanitizeRichContent(trim($validated['content']));
        }

        $latestDraft = StaticPageRevision::where('static_page_id', $page->id)
            ->where('status', 'draft')
            ->orderByDesc('version')
            ->first();
        $imagePath = $latestDraft?->image_path ?? $page->image_path;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('static-pages', 'public');
        }

        $title = $validated['title'] ?? $latestDraft?->title ?? $page->title;
        $slug = $validated['slug'] ?? $latestDraft?->slug ?? $page->slug;
        $content = $validated['content'] ?? $latestDraft?->content ?? $page->content;

        DB::transaction(function () use ($page, $request, $title, $slug, $content, $imagePath, $status) {
            $lockedPage = StaticPage::whereKey($page->id)->lockForUpdate()->firstOrFail();
            StaticPageRevision::where('static_page_id', $lockedPage->id)
                ->where('status', 'draft')
                ->update(['status' => 'superseded']);
            $this->createRevision($lockedPage, $request, $title, $slug, $content, $imagePath, $status);

            $this->applyUpdateStatus($lockedPage, $title, $slug, $content, $imagePath, $status);
        });

        $page->refresh()->load('user:id,name');

        return response()->json([
            'message' => $status === 'draft'
                ? 'Draf halaman statis berhasil disimpan.'
                : 'Halaman statis berhasil dipublikasikan.',
            'data'    => $this->formatPage($page, true),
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

        return response()->json([
            'message' => 'Halaman statis dipindahkan ke sampah.',
        ]);
    }

    public function restore(int $id): JsonResponse
    {
        $page = StaticPage::onlyTrashed()->find($id);
        if (!$page) return response()->json(['message' => 'Halaman di sampah tidak ditemukan.'], 404);
        if (StaticPage::where('slug', $page->slug)->exists()) {
            throw ValidationException::withMessages(['slug' => ['Slug sudah digunakan halaman lain; ubah slug halaman aktif sebelum memulihkan.']]);
        }
        $page->restore();
        return response()->json(['message' => 'Halaman statis berhasil dipulihkan.']);
    }

    public function forceDestroy(int $id): JsonResponse
    {
        $page = StaticPage::onlyTrashed()->find($id);
        if (!$page) return response()->json(['message' => 'Halaman di sampah tidak ditemukan.'], 404);
        $imagePaths = StaticPageRevision::where('static_page_id', $page->id)->pluck('image_path')->push($page->image_path)->filter()->unique();
        DB::transaction(fn () => $page->forceDelete());
        Storage::disk('public')->delete($imagePaths->all());
        return response()->json(['message' => 'Halaman statis dihapus permanen.']);
    }

    public function revisions(int $id): JsonResponse
    {
        $page = StaticPage::find($id);
        if (!$page) {
            return response()->json(['message' => 'Halaman statis tidak ditemukan.'], 404);
        }

        $revisions = StaticPageRevision::with('user:id,name')
            ->where('static_page_id', $page->id)
            ->orderByDesc('version')
            ->get()
            ->map(fn (StaticPageRevision $revision) => $this->formatRevision($revision));

        return response()->json(['data' => $revisions]);
    }

    public function restoreRevision(int $id, int $revisionId, Request $request): JsonResponse
    {
        $page = StaticPage::find($id);
        $revision = StaticPageRevision::where('static_page_id', $id)->find($revisionId);

        if (!$page || !$revision) {
            return response()->json(['message' => 'Halaman atau revisi tidak ditemukan.'], 404);
        }

        if ($page->is_mandatory && $revision->slug !== $page->slug) {
            throw ValidationException::withMessages([
                'revision' => ['Revisi ini mengubah slug halaman wajib dan tidak dapat dipulihkan.'],
            ]);
        }

        $slugTaken = StaticPage::where('slug', $revision->slug)
            ->where('id', '!=', $page->id)
            ->exists();
        if ($slugTaken) {
            throw ValidationException::withMessages([
                'revision' => ['Slug revisi sudah digunakan halaman lain. Ubah slug saat menyimpan revisi baru.'],
            ]);
        }

        DB::transaction(function () use ($page, $revision, $request) {
            $lockedPage = StaticPage::whereKey($page->id)->lockForUpdate()->firstOrFail();
            StaticPageRevision::where('static_page_id', $lockedPage->id)
                ->where('status', 'draft')->update(['status' => 'superseded']);

            $restored = [
                'title' => $revision->title,
                'slug' => $revision->slug,
                'content' => $revision->content,
                'image_path' => $revision->image_path,
                'is_published' => true,
            ];
            $lockedPage->update($restored);
            $this->createRevision(
                $lockedPage, $request, $revision->title, $revision->slug,
                $revision->content, $revision->image_path, 'published'
            );
        });

        return response()->json([
            'message' => 'Revisi halaman berhasil dipulihkan dan dipublikasikan.',
            'data' => $this->formatPage($page->refresh()->load('user:id,name'), true),
        ]);
    }

    private function createRevision(
        StaticPage $page,
        Request $request,
        string $title,
        string $slug,
        string $content,
        ?string $imagePath,
        string $status
    ): StaticPageRevision {
        $version = ((int) StaticPageRevision::where('static_page_id', $page->id)->max('version')) + 1;

        return StaticPageRevision::create([
            'static_page_id' => $page->id,
            'user_id' => $request->user()?->id,
            'version' => $version,
            'title' => $title,
            'slug' => $slug,
            'content' => $content,
            'image_path' => $imagePath,
            'status' => $status === 'published' ? 'published' : 'draft',
            'published_at' => $status === 'published' ? now() : null,
        ]);
    }

    private function validateAndNormalizeUpdateSlug(array &$validated, StaticPage $page): void
    {
        if (!array_key_exists('slug', $validated)) {
            return;
        }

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

    private function applyUpdateStatus(
        StaticPage $page,
        string $title,
        string $slug,
        string $content,
        ?string $imagePath,
        string $status
    ): void {
        if ($status === 'published') {
            $page->update([
                'title' => $title,
                'slug' => $slug,
                'content' => $content,
                'image_path' => $imagePath,
                'is_published' => true,
            ]);
            return;
        }

        // Keep unpublished pages hidden until an explicit publish action.
        if (!$page->is_published) {
            $page->update(['is_published' => false]);
        }
    }

    private function sanitizeRichContent(string $content): string
    {
        $allowedTags = '<p><div><br><strong><b><em><i><u><h2><h3><ul><ol><li><blockquote><a>';
        $content = strip_tags($content, $allowedTags);

        return preg_replace_callback(
            '/<\s*(\/?)\s*([a-z0-9]+)\b([^>]*)>/i',
            static function (array $match): string {
                $tag = strtolower($match[2]);
                $allowed = ['p', 'div', 'br', 'strong', 'b', 'em', 'i', 'u', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'a'];
                if (!in_array($tag, $allowed, true)) {
                    return '';
                }

                if ($match[1] === '/') {
                    return in_array($tag, ['br'], true) ? '' : "</{$tag}>";
                }

                if ($tag !== 'a') {
                    return "<{$tag}>";
                }

                if (preg_match('/href\s*=\s*(["\'])(.*?)\1/i', $match[3], $hrefMatch)) {
                    $href = html_entity_decode($hrefMatch[2], ENT_QUOTES | ENT_HTML5, 'UTF-8');
                    $isSafeHref = preg_match('/^(https?:\/\/|mailto:|\/|#)/i', $href) === 1;
                    if ($isSafeHref) {
                        return '<a href="' . htmlspecialchars($href, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '" rel="noopener noreferrer">';
                    }
                }

                return '<a>';
            },
            $content
        ) ?? '';
    }

    private function formatPage(StaticPage $page, bool $includeDraft = false): array
    {
        $formatted = [
            'id'           => $page->id,
            'title'        => $page->title,
            'slug'         => $page->slug,
            'content'      => $this->sanitizeRichContent($page->content),
            'image_url'    => $page->is_published ? $page->image_url : null,
            'is_mandatory' => (bool) $page->is_mandatory,
            'is_published' => (bool) $page->is_published,
            'author'       => $page->user?->name,
            'created_at'   => $page->created_at?->toISOString(),
            'updated_at'   => $page->updated_at?->toISOString(),
        ];

        if ($includeDraft) {
            $draft = StaticPageRevision::with('user:id,name')
                ->where('static_page_id', $page->id)
                ->where('status', 'draft')
                ->orderByDesc('version')
                ->first();

            $formatted['draft_revision'] = $draft ? $this->formatRevision($draft) : null;
        }

        return $formatted;
    }

    private function formatRevision(StaticPageRevision $revision): array
    {
        return [
            'id' => $revision->id,
            'version' => $revision->version,
            'title' => $revision->title,
            'slug' => $revision->slug,
            'content' => $this->sanitizeRichContent($revision->content),
            'has_image' => (bool) $revision->image_path,
            'status' => $revision->status,
            'author' => $revision->user?->name,
            'published_at' => $revision->published_at?->toISOString(),
            'created_at' => $revision->created_at?->toISOString(),
        ];
    }
}
