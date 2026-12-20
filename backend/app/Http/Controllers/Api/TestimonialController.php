<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreTestimonialRequest;
use App\Http\Requests\Api\UpdateTestimonialRequest;
use App\Http\Resources\PublicTestimonialResource;
use App\Http\Resources\StaffTestimonialResource;
use App\Http\Middleware\SetTestimonialDatabaseTimezone;
use App\Models\Testimonial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Request;

class TestimonialController extends Controller
{
    public function publicIndex(): AnonymousResourceCollection
    {
        $testimonials = Testimonial::published()
            ->orderByDesc('featured')
            ->orderByDesc('published_at')
            ->orderByDesc('created_at')
            ->get();

        return PublicTestimonialResource::collection($testimonials);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = $request->boolean('trash')
            ? Testimonial::onlyTrashed()
            : Testimonial::query();

        if ($request->boolean('trash')) {
            $query->with('user:id,name')->orderByDesc('deleted_at');
        } else {
            $query->with('user:id,name')
                ->orderByDesc('featured')
                ->orderByDesc('published_at')
                ->orderByDesc('created_at');

            match ($request->query('status')) {
                'draft' => $query->where('is_draft', true),
                'scheduled' => $query->where('is_draft', false)->where(function ($q) {
                    $q->where('publish_at', '>', now())
                        ->orWhere(fn ($legacy) => $legacy->whereNull('publish_at')->whereDate('published_at', '>', now()->toDateString()));
                }),
                'published' => $query->published(),
                default => null,
            };
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . mb_strtolower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(author_alias) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(content) LIKE ?', [$term]);
            });
        }

        return StaffTestimonialResource::collection($query->get());
    }

    public function store(StoreTestimonialRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $testimonial = Testimonial::create([
            'user_id'      => $request->user()?->id,
            'author_alias' => trim($validated['author_alias']),
            'content'      => trim($validated['content']),
            'published_at' => $validated['published_at'],
            'publish_at'   => $validated['publish_at'] ?? null,
            'featured'     => $validated['featured'] ?? false,
            'is_draft'     => $validated['is_draft'] ?? false,
        ]);

        $testimonial->load('user:id,name');

        return response()->json([
            'message' => ($validated['is_draft'] ?? false)
                ? 'Draf testimoni berhasil disimpan.'
                : 'Testimoni berhasil ditambahkan.',
            'data' => StaffTestimonialResource::make($testimonial)->resolve($request),
        ], 201);
    }

    public function update(UpdateTestimonialRequest $request, int $id): JsonResponse
    {
        $testimonial = Testimonial::find($id);

        if (!$testimonial) {
            return response()->json([
                'message' => 'Testimoni tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validated();
        if (!array_key_exists('publish_at', $validated) && array_key_exists('published_at', $validated)) {
            $validated['publish_at'] = null;
        }

        $testimonial->update($validated);
        $testimonial->refresh()->load('user:id,name');

        return response()->json([
            'message' => ($validated['is_draft'] ?? $testimonial->is_draft)
                ? 'Draf testimoni berhasil diperbarui.'
                : 'Testimoni berhasil diperbarui.',
            'data' => StaffTestimonialResource::make($testimonial)->resolve($request),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $testimonial = Testimonial::find($id);

        if (!$testimonial) {
            return response()->json([
                'message' => 'Testimoni tidak ditemukan.',
            ], 404);
        }

        $testimonial->delete();

        return response()->json([
            'message' => 'Testimoni dipindahkan ke sampah.',
        ]);
    }

    public function restore(Request $request, int $id): JsonResponse
    {
        $testimonial = Testimonial::onlyTrashed()->find($id);

        if (!$testimonial) {
            return response()->json([
                'message' => 'Testimoni di sampah tidak ditemukan.',
            ], 404);
        }

        $testimonial->restore();
        $testimonial->refresh()->load('user:id,name');

        return response()->json([
            'message' => 'Testimoni berhasil dipulihkan.',
            'data' => StaffTestimonialResource::make($testimonial)->resolve($request),
        ]);
    }

    public function forceDestroy(int $id): JsonResponse
    {
        $testimonial = Testimonial::onlyTrashed()->find($id);

        if (!$testimonial) {
            return response()->json([
                'message' => 'Testimoni di sampah tidak ditemukan.',
            ], 404);
        }

        $testimonial->forceDelete();

        return response()->json([
            'message' => 'Testimoni dihapus permanen.',
        ]);
    }

    public function emptyTrash(): JsonResponse
    {
        $deletedCount = Testimonial::onlyTrashed()->forceDelete();

        return response()->json([
            'message' => $deletedCount > 0
                ? "{$deletedCount} testimoni dihapus permanen dari sampah."
                : 'Sampah testimoni sudah kosong.',
            'deleted_count' => $deletedCount,
        ]);
    }
}
