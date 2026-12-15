<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Faq;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FaqController extends Controller
{
    /**
     * [PUBLIC] Daftar FAQ yang aktif, untuk ditampilkan ke pengguna.
     * GET /api/faqs
     */
    public function publicIndex(Request $request): JsonResponse
    {
        $faqs = Faq::query()
            ->where('is_active', true)
            ->when($request->filled('category'), function ($query) use ($request) {
                $query->where('category', $request->category);
            })
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'question', 'answer', 'category', 'sort_order']);

        return response()->json([
            'message' => 'Daftar FAQ berhasil diambil.',
            'data'    => $faqs,
        ]);
    }

    /**
     * [ADMIN] Daftar semua FAQ (aktif & nonaktif) dengan pencarian & paginasi.
     * GET /api/admin/faqs
     */
    public function index(Request $request): JsonResponse
    {
        $faqs = Faq::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('question', 'like', "%{$search}%")
                      ->orWhere('answer', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('category'), function ($query) use ($request) {
                $query->where('category', $request->category);
            })
            ->when($request->has('is_active'), function ($query) use ($request) {
                $query->where('is_active', $request->boolean('is_active'));
            })
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate($request->integer('per_page', 10));

        return response()->json([
            'message' => 'Daftar FAQ berhasil diambil.',
            'data'    => $faqs,
        ]);
    }

    /**
     * [ADMIN] Simpan FAQ baru.
     * POST /api/admin/faqs
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'question'   => ['required', 'string', 'max:255'],
            'answer'     => ['required', 'string'],
            'category'   => ['nullable', 'string', 'max:100'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active'  => ['nullable', 'boolean'],
        ]);

        $validated['sort_order'] = $validated['sort_order'] ?? 0;
        $validated['is_active']  = $validated['is_active'] ?? true;

        $faq = Faq::create($validated);

        return response()->json([
            'message' => 'FAQ berhasil ditambahkan.',
            'data'    => $faq,
        ], 201);
    }

    /**
     * [ADMIN] Detail satu FAQ.
     * GET /api/admin/faqs/{faq}
     */
    public function show(Faq $faq): JsonResponse
    {
        return response()->json([
            'message' => 'Detail FAQ berhasil diambil.',
            'data'    => $faq,
        ]);
    }

    /**
     * [ADMIN] Perbarui FAQ. Field yang tidak dikirim tidak diubah.
     * PUT /api/admin/faqs/{faq}
     */
    public function update(Request $request, Faq $faq): JsonResponse
    {
        $validated = $request->validate([
            'question'   => ['sometimes', 'required', 'string', 'max:255'],
            'answer'     => ['sometimes', 'required', 'string'],
            'category'   => ['sometimes', 'nullable', 'string', 'max:100'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active'  => ['sometimes', 'boolean'],
        ]);

        $faq->update($validated);

        return response()->json([
            'message' => 'FAQ berhasil diperbarui.',
            'data'    => $faq->fresh(),
        ]);
    }

    /**
     * [ADMIN] Hapus FAQ.
     * DELETE /api/admin/faqs/{faq}
     */
    public function destroy(Faq $faq): JsonResponse
    {
        $faq->delete();

        return response()->json([
            'message' => 'FAQ berhasil dihapus.',
        ]);
    }
}