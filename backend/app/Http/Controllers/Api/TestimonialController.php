<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TestimonialController extends Controller
{
    public function publicIndex(): JsonResponse
    {
        $testimonials = Testimonial::published()
            ->orderByDesc('published_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Testimonial $testimonial) => $this->formatPublicTestimonial($testimonial));

        return response()->json([
            'data' => $testimonials,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Testimonial::with('user:id,name')
            ->orderByDesc('published_at')
            ->orderByDesc('created_at');

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . mb_strtolower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(author_alias) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(content) LIKE ?', [$term]);
            });
        }

        $testimonials = $query->get()->map(
            fn (Testimonial $testimonial) => $this->formatStaffTestimonial($testimonial)
        );

        return response()->json([
            'data' => $testimonials,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'author_alias' => 'required|string|min:2|max:100',
            'content'      => 'required|string|min:10|max:2000',
            'published_at' => 'required|date',
        ], [
            'author_alias.required' => 'Identitas samaran wajib diisi.',
            'author_alias.min'      => 'Identitas samaran minimal 2 karakter.',
            'author_alias.max'      => 'Identitas samaran maksimal 100 karakter.',
            'content.required'      => 'Teks testimoni wajib diisi.',
            'content.min'           => 'Teks testimoni minimal 10 karakter.',
            'content.max'           => 'Teks testimoni maksimal 2000 karakter.',
            'published_at.required' => 'Tanggal publikasi wajib diisi.',
            'published_at.date'     => 'Format tanggal publikasi tidak valid.',
        ]);

        $testimonial = Testimonial::create([
            'user_id'      => $request->user()?->id,
            'author_alias' => trim($validated['author_alias']),
            'content'      => trim($validated['content']),
            'published_at' => $validated['published_at'],
        ]);

        $testimonial->load('user:id,name');

        return response()->json([
            'message' => 'Testimoni berhasil ditambahkan.',
            'data'    => $this->formatStaffTestimonial($testimonial),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $testimonial = Testimonial::find($id);

        if (!$testimonial) {
            return response()->json([
                'message' => 'Testimoni tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'author_alias' => 'sometimes|required|string|min:2|max:100',
            'content'      => 'sometimes|required|string|min:10|max:2000',
            'published_at' => 'sometimes|required|date',
        ], [
            'author_alias.required' => 'Identitas samaran wajib diisi.',
            'author_alias.min'      => 'Identitas samaran minimal 2 karakter.',
            'author_alias.max'      => 'Identitas samaran maksimal 100 karakter.',
            'content.required'      => 'Teks testimoni wajib diisi.',
            'content.min'           => 'Teks testimoni minimal 10 karakter.',
            'content.max'           => 'Teks testimoni maksimal 2000 karakter.',
            'published_at.required' => 'Tanggal publikasi wajib diisi.',
            'published_at.date'     => 'Format tanggal publikasi tidak valid.',
        ]);

        if (array_key_exists('author_alias', $validated)) {
            $validated['author_alias'] = trim($validated['author_alias']);
        }
        if (array_key_exists('content', $validated)) {
            $validated['content'] = trim($validated['content']);
        }

        $testimonial->update($validated);
        $testimonial->refresh()->load('user:id,name');

        return response()->json([
            'message' => 'Testimoni berhasil diperbarui.',
            'data'    => $this->formatStaffTestimonial($testimonial),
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
            'message' => 'Testimoni berhasil dihapus.',
        ]);
    }

    private function formatPublicTestimonial(Testimonial $testimonial): array
    {
        return [
            'id'           => $testimonial->id,
            'author_alias' => $testimonial->author_alias,
            'content'      => $testimonial->content,
            'published_at' => $testimonial->published_at->format('Y-m-d'),
            'created_at'   => $testimonial->created_at?->toISOString(),
            'updated_at'   => $testimonial->updated_at?->toISOString(),
        ];
    }

    private function formatStaffTestimonial(Testimonial $testimonial): array
    {
        return [
            'id'           => $testimonial->id,
            'author_alias' => $testimonial->author_alias,
            'content'      => $testimonial->content,
            'published_at' => $testimonial->published_at->format('Y-m-d'),
            'status'       => $testimonial->computed_status,
            'author'       => $testimonial->user?->name,
            'created_at'   => $testimonial->created_at?->toISOString(),
            'updated_at'   => $testimonial->updated_at?->toISOString(),
        ];
    }
}
