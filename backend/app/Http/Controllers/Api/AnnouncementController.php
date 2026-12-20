<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AnnouncementController extends Controller
{
    public function active(): JsonResponse
    {
        $announcements = Announcement::active()
            ->orderByRaw("CASE WHEN priority = 'urgent' THEN 0 ELSE 1 END")
            ->orderByDesc('start_date')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Announcement $announcement) => $this->formatAnnouncement($announcement));

        return response()->json([
            'data' => $announcements,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = $request->boolean('trash')
            ? Announcement::onlyTrashed()->with('user:id,name')
            : Announcement::with('user:id,name');
        $query->orderByDesc($request->boolean('trash') ? 'deleted_at' : 'created_at');

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . mb_strtolower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(title) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(content) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(COALESCE(partner_name, \'\')) LIKE ?', [$term]);
            });
        }

        if ($category = $request->query('category')) {
            if (in_array($category, ['kampanye', 'sekolah', 'mitra', 'umum'], true)) {
                $query->where('category', $category);
            }
        }

        if ($status = $request->query('status')) {
            $today = now()->toDateString();

            match ($status) {
                'active' => $query->where('is_active', true)
                    ->where(function ($q) use ($today) {
                        $q->where(fn ($legacy) => $legacy->whereNull('release_at')->whereDate('start_date', '<=', $today))
                            ->orWhere(fn ($scheduled) => $scheduled->whereNotNull('release_at')->where('release_at', '<=', now()));
                    })
                    ->whereDate('end_date', '>=', $today),
                'scheduled' => $query->where('is_active', true)
                    ->where(fn ($q) => $q->where(fn ($legacy) => $legacy->whereNull('release_at')->whereDate('start_date', '>', $today))
                        ->orWhere(fn ($scheduled) => $scheduled->whereNotNull('release_at')->where('release_at', '>', now()))),
                'expired' => $query->where('is_active', true)
                    ->whereDate('end_date', '<', $today),
                'inactive' => $query->where('is_active', false),
                default => null,
            };
        }

        $announcements = $query->paginate(15)->through(
            fn (Announcement $announcement) => $this->formatAnnouncement($announcement)
        );

        return response()->json($announcements);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'        => 'required|string|min:3|max:255',
            'content'      => 'required|string|min:5|max:3000',
            'category'     => 'nullable|in:kampanye,sekolah,mitra,umum',
            'priority'     => 'nullable|in:normal,important,urgent',
            'partner_name' => 'nullable|string|max:255',
            'start_date'   => 'required|date',
            'release_at'   => 'nullable|date',
            'end_date'     => 'required|date|after_or_equal:start_date',
            'is_active'    => 'nullable|boolean',
        ], [
            'end_date.after_or_equal' => 'Tanggal berakhir harus sama atau setelah tanggal mulai.',
        ]);

        $announcement = Announcement::create([
            'user_id'      => $request->user()?->id,
            'title'        => trim($validated['title']),
            'content'      => trim($validated['content']),
            'category'     => $validated['category'] ?? 'umum',
            'priority'     => $validated['priority'] ?? 'normal',
            'partner_name' => isset($validated['partner_name']) && trim($validated['partner_name']) !== ''
                ? trim($validated['partner_name'])
                : null,
            'start_date'   => $validated['start_date'],
            'release_at'   => $validated['release_at'] ?? null,
            'end_date'     => $validated['end_date'],
            'is_active'    => $validated['is_active'] ?? true,
        ]);

        $announcement->load('user:id,name');

        return response()->json([
            'message' => 'Pengumuman berhasil dibuat.',
            'data'    => $this->formatAnnouncement($announcement),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $announcement = Announcement::find($id);

        if (!$announcement) {
            return response()->json([
                'message' => 'Pengumuman tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'title'        => 'sometimes|required|string|min:3|max:255',
            'content'      => 'sometimes|required|string|min:5|max:3000',
            'category'     => 'sometimes|nullable|in:kampanye,sekolah,mitra,umum',
            'priority'     => 'sometimes|required|in:normal,important,urgent',
            'partner_name' => 'sometimes|nullable|string|max:255',
            'start_date'   => 'sometimes|required|date',
            'release_at'   => 'sometimes|nullable|date',
            'end_date'     => 'sometimes|required|date',
            'is_active'    => 'sometimes|boolean',
        ]);

        $effectiveStart = Carbon::parse($validated['start_date'] ?? $announcement->start_date)->startOfDay();
        $effectiveEnd = Carbon::parse($validated['end_date'] ?? $announcement->end_date)->startOfDay();

        if ($effectiveEnd->lt($effectiveStart)) {
            throw ValidationException::withMessages([
                'end_date' => ['Tanggal berakhir harus sama atau setelah tanggal mulai.'],
            ]);
        }

        if (array_key_exists('title', $validated)) {
            $validated['title'] = trim($validated['title']);
        }
        if (array_key_exists('content', $validated)) {
            $validated['content'] = trim($validated['content']);
        }
        if (array_key_exists('partner_name', $validated)) {
            $trimmedPartner = $validated['partner_name'] !== null ? trim($validated['partner_name']) : '';
            $validated['partner_name'] = $trimmedPartner !== '' ? $trimmedPartner : null;
        }
        if (array_key_exists('category', $validated) && empty($validated['category'])) {
            $validated['category'] = 'umum';
        }

        $announcement->update($validated);
        $announcement->refresh()->load('user:id,name');

        return response()->json([
            'message' => 'Pengumuman berhasil diperbarui.',
            'data'    => $this->formatAnnouncement($announcement),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $announcement = Announcement::find($id);

        if (!$announcement) {
            return response()->json([
                'message' => 'Pengumuman tidak ditemukan.',
            ], 404);
        }

        $announcement->delete();

        return response()->json(['message' => 'Pengumuman dipindahkan ke sampah.']);
    }

    public function restore(int $id): JsonResponse
    {
        $announcement = Announcement::onlyTrashed()->find($id);
        if (!$announcement) return response()->json(['message' => 'Pengumuman di sampah tidak ditemukan.'], 404);
        $announcement->restore();
        return response()->json(['message' => 'Pengumuman berhasil dipulihkan.']);
    }

    public function forceDestroy(int $id): JsonResponse
    {
        $announcement = Announcement::onlyTrashed()->find($id);
        if (!$announcement) return response()->json(['message' => 'Pengumuman di sampah tidak ditemukan.'], 404);
        $announcement->forceDelete();
        return response()->json(['message' => 'Pengumuman dihapus permanen.']);
    }

    private function formatAnnouncement(Announcement $announcement): array
    {
        return [
            'id'           => $announcement->id,
            'title'        => $announcement->title,
            'content'      => $announcement->content,
            'category'     => $announcement->category,
            'priority'     => $announcement->priority ?? 'normal',
            'partner_name' => $announcement->partner_name,
            'start_date'   => $announcement->start_date->format('Y-m-d'),
            'release_at'   => $announcement->release_at?->toISOString(),
            'end_date'     => $announcement->end_date->format('Y-m-d'),
            'is_active'    => (bool) $announcement->is_active,
            'status'       => $announcement->computed_status,
            'author'       => $announcement->user?->name,
            'created_at'   => $announcement->created_at?->toISOString(),
            'updated_at'   => $announcement->updated_at?->toISOString(),
        ];
    }
}
