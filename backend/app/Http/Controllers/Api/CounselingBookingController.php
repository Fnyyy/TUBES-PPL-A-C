<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CounselingBooking;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * PBI-18: Manajemen Jadwal / Booking Konseling (CRU Lengkap)
 * - Create : Siswa/pengguna umum mengajukan jadwal konseling (mode sesi, tanggal, slot waktu, preferensi konselor).
 * - Read   : Siswa melihat daftar & status booking miliknya (via kode booking);
 *            Staf BK melihat seluruh daftar, ringkasan status, filter, dan detail booking.
 * - Update : Staf BK merespons dengan mengonfirmasi / reschedule / menandai Selesai / membatalkan;
 *            Siswa dapat mengajukan pembatalan (mengubah status menjadi "Dibatalkan").
 */
class CounselingBookingController extends Controller
{
    public const SESSION_MODES = [
        'Daring Anonim (Chat/Audio Call)',
        'Tatap Muka di Ruang BK',
    ];

    public const TIME_SLOTS = [
        '08:00 - 09:00 WIB',
        '10:00 - 11:00 WIB',
        '13:00 - 14:00 WIB',
        '15:00 - 16:00 WIB',
        '19:30 - 20:30 WIB',
    ];

    public const STATUSES = [
        'Menunggu',
        'Dikonfirmasi',
        'Selesai',
        'Dibatalkan',
    ];

    // ─── PUBLIC (SISWA / PENGGUNA UMUM) ────────────────────────────────────────

    /**
     * [PBI-18 READ] GET /api/counselors
     * Daftar konselor / guru BK untuk dropdown preferensi konselor (sesuai PRD).
     */
    public function counselors(): JsonResponse
    {
        $counselors = User::query()
            ->orderBy('name')
            ->get(['id', 'name', 'role']);

        return response()->json([
            'counselors'    => $counselors,
            'session_modes' => self::SESSION_MODES,
            'time_slots'    => self::TIME_SLOTS,
        ]);
    }

    /**
     * [PBI-18 CREATE] POST /api/bookings
     * Siswa mengajukan jadwal konseling baru (tanggal, slot waktu, mode sesi).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_name'           => 'required|string|max:255',
            'student_contact'        => 'nullable|string|max:100',
            'session_mode'           => 'required|string|in:' . implode(',', self::SESSION_MODES),
            'preferred_counselor_id' => 'nullable|exists:users,id',
            'requested_date'         => 'required|date|after_or_equal:today',
            'requested_slot'         => 'required|string|in:' . implode(',', self::TIME_SLOTS),
            'notes'                  => 'nullable|string|max:1000',
        ]);

        $booking = CounselingBooking::create([
            ...$validated,
            'status' => 'Menunggu',
        ]);

        $booking->load(['preferredCounselor:id,name', 'handler:id,name']);

        return response()->json([
            'message'      => 'Jadwal konseling berhasil diajukan.',
            'booking_id'   => $booking->id,
            'booking_code' => $booking->booking_code,
            'booking'      => $this->formatBooking($booking),
        ], 201);
    }

    /**
     * [PBI-18 READ Siswa] GET /api/bookings?codes=BK-XXXXXX,BK-YYYYYY&status=
     * Mengembalikan daftar & status booking berdasarkan kode booking milik siswa (menjaga privasi antar siswa).
     */
    public function publicList(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'codes'  => 'nullable|string|max:1000',
            'code'   => 'nullable|string|max:20',
            'status' => 'nullable|string|in:' . implode(',', self::STATUSES),
        ]);

        $codes = collect();

        if (!empty($validated['code'])) {
            $codes->push(strtoupper(trim($validated['code'])));
        }

        if (!empty($validated['codes'])) {
            foreach (explode(',', $validated['codes']) as $raw) {
                $clean = strtoupper(trim($raw));
                if ($clean !== '') {
                    $codes->push($clean);
                }
            }
        }

        $codes = $codes->unique()->take(30)->values();

        if ($codes->isEmpty()) {
            return response()->json(['data' => []]);
        }

        $query = CounselingBooking::with(['preferredCounselor:id,name', 'handler:id,name'])
            ->whereIn('booking_code', $codes)
            ->orderByDesc('created_at');

        if (!empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        $bookings = $query->get()->map(fn (CounselingBooking $b) => $this->formatBooking($b));

        return response()->json(['data' => $bookings]);
    }

    /**
     * [PBI-18 READ Detail Siswa] GET /api/bookings/{identifier}
     * Melacak detail & status 1 booking via booking_code (BK-XXXXXX) atau ID.
     */
    public function show(string $identifier): JsonResponse
    {
        $query = CounselingBooking::with(['preferredCounselor:id,name', 'handler:id,name']);

        $booking = ctype_digit($identifier)
            ? $query->find((int) $identifier)
            : $query->where('booking_code', strtoupper(trim($identifier)))->first();

        if (!$booking) {
            return response()->json([
                'message' => 'Kode booking tidak ditemukan. Periksa kembali kode booking Anda.',
            ], 404);
        }

        return response()->json([
            'booking' => $this->formatBooking($booking),
        ]);
    }

    /**
     * [PBI-18 UPDATE Siswa] PUT /api/bookings/{identifier}/cancel
     * Siswa mengajukan pembatalan booking (mengubah status menjadi "Dibatalkan").
     */
    public function cancel(Request $request, string $identifier): JsonResponse
    {
        $validated = $request->validate([
            'reason' => 'nullable|string|max:300',
        ]);

        $query = CounselingBooking::with(['preferredCounselor:id,name', 'handler:id,name']);

        $booking = ctype_digit($identifier)
            ? $query->find((int) $identifier)
            : $query->where('booking_code', strtoupper(trim($identifier)))->first();

        if (!$booking) {
            return response()->json([
                'message' => 'Booking tidak ditemukan.',
            ], 404);
        }

        if (!in_array($booking->status, ['Menunggu', 'Dikonfirmasi'], true)) {
            return response()->json([
                'message' => 'Booking berstatus "' . $booking->status . '" tidak dapat dibatalkan.',
            ], 422);
        }

        $notes = $booking->notes;
        if (!empty($validated['reason'])) {
            $reasonLine = '[Alasan pembatalan siswa]: ' . trim($validated['reason']);
            $notes = $notes ? ($notes . "\n" . $reasonLine) : $reasonLine;
        }

        $booking->update([
            'status' => 'Dibatalkan',
            'notes'  => $notes,
        ]);

        return response()->json([
            'message' => 'Jadwal konseling berhasil dibatalkan.',
            'booking' => $this->formatBooking($booking->fresh(['preferredCounselor:id,name', 'handler:id,name'])),
        ]);
    }

    // ─── STAFF / GURU BK (PROTECTED) ───────────────────────────────────────────

    /**
     * [PBI-18 READ Staff] GET /api/admin/bookings?status=&search=&date=&page=
     * Staff melihat seluruh daftar booking, filter status/tanggal/kata kunci, serta ringkasan jumlah per status.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'nullable|string|in:' . implode(',', self::STATUSES),
            'search' => 'nullable|string|max:100',
            'date'   => 'nullable|date',
        ]);

        $query = CounselingBooking::with(['preferredCounselor:id,name', 'handler:id,name'])
            ->orderByDesc('created_at');

        if (!empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (!empty($validated['date'])) {
            $query->whereDate('requested_date', $validated['date']);
        }

        if (!empty($validated['search'])) {
            $term = '%' . mb_strtolower($validated['search']) . '%';
            // LOWER + LIKE agar portabel (PostgreSQL & MySQL)
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(student_name) LIKE ?', [$term])
                  ->orWhereRaw('LOWER(COALESCE(booking_code, \'\')) LIKE ?', [$term])
                  ->orWhereRaw('LOWER(requested_slot) LIKE ?', [$term]);
            });
        }

        $bookings = $query->paginate(12)->through(fn (CounselingBooking $b) => $this->formatBooking($b));

        // Ringkasan agregat status untuk KPI cards di dashboard staff
        $rawCounts = CounselingBooking::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $counts = [
            'all'          => (int) $rawCounts->sum(),
            'Menunggu'     => (int) ($rawCounts['Menunggu'] ?? 0),
            'Dikonfirmasi' => (int) ($rawCounts['Dikonfirmasi'] ?? 0),
            'Selesai'      => (int) ($rawCounts['Selesai'] ?? 0),
            'Dibatalkan'   => (int) ($rawCounts['Dibatalkan'] ?? 0),
        ];

        return response()->json([
            ...$bookings->toArray(),
            'counts' => $counts,
        ]);
    }

    /**
     * [PBI-18 UPDATE Staff] PUT /api/admin/bookings/{counselingBooking}
     * Staff merespons dengan mengonfirmasi, reschedule jadwal, menandai Selesai, atau membatalkan.
     */
    public function update(Request $request, CounselingBooking $counselingBooking): JsonResponse
    {
        $validated = $request->validate([
            'status'         => 'required|string|in:Dikonfirmasi,Selesai,Dibatalkan',
            'confirmed_date' => 'nullable|date',
            'confirmed_slot' => 'nullable|string|in:' . implode(',', self::TIME_SLOTS),
            'staff_notes'    => 'nullable|string|max:1000',
        ]);

        if ($counselingBooking->status === 'Selesai') {
            return response()->json([
                'message' => 'Booking yang sudah berstatus "Selesai" tidak dapat diubah lagi.',
            ], 422);
        }

        if ($counselingBooking->status === 'Dibatalkan') {
            return response()->json([
                'message' => 'Booking yang sudah "Dibatalkan" tidak dapat dikonfirmasi atau diubah.',
            ], 422);
        }

        $payload = [
            'status'      => $validated['status'],
            'staff_notes' => $validated['staff_notes'] ?? $counselingBooking->staff_notes,
            'handled_by'  => $request->user()->id,
        ];

        if ($validated['status'] === 'Dikonfirmasi') {
            $payload['confirmed_date'] = !empty($validated['confirmed_date'])
                ? $validated['confirmed_date']
                : $counselingBooking->requested_date?->format('Y-m-d');
            $payload['confirmed_slot'] = !empty($validated['confirmed_slot'])
                ? $validated['confirmed_slot']
                : $counselingBooking->requested_slot;
        }

        $counselingBooking->update($payload);

        $isRescheduled = $validated['status'] === 'Dikonfirmasi'
            && (
                ($payload['confirmed_date'] ?? null) !== $counselingBooking->requested_date?->format('Y-m-d')
                || ($payload['confirmed_slot'] ?? null) !== $counselingBooking->requested_slot
            );

        $message = match ($validated['status']) {
            'Dikonfirmasi' => $isRescheduled
                ? 'Jadwal konseling berhasil di-reschedule dan dikonfirmasi.'
                : 'Jadwal konseling berhasil dikonfirmasi.',
            'Selesai'      => 'Sesi konseling ditandai sebagai Selesai.',
            'Dibatalkan'   => 'Booking konseling telah dibatalkan oleh staf.',
        };

        return response()->json([
            'message' => $message,
            'booking' => $this->formatBooking($counselingBooking->fresh(['preferredCounselor:id,name', 'handler:id,name'])),
        ]);
    }

    // ─── HELPER ────────────────────────────────────────────────────────────────

    private function formatBooking(CounselingBooking $booking): array
    {
        return [
            'id'                  => $booking->id,
            'booking_code'        => $booking->booking_code ?? sprintf('BK-%06d', $booking->id),
            'student_name'        => $booking->student_name,
            'student_contact'     => $booking->student_contact,
            'session_mode'        => $booking->session_mode ?? 'Daring Anonim (Chat/Audio Call)',
            'preferred_counselor' => $booking->preferredCounselor?->name,
            'requested_date'      => $booking->requested_date?->format('Y-m-d'),
            'requested_slot'      => $booking->requested_slot,
            'notes'               => $booking->notes,
            'status'              => $booking->status,
            'confirmed_date'      => $booking->confirmed_date?->format('Y-m-d'),
            'confirmed_slot'      => $booking->confirmed_slot,
            'staff_notes'         => $booking->staff_notes,
            'handled_by'          => $booking->handler?->name,
            'created_at'          => $booking->created_at?->toDateTimeString(),
        ];
    }
}
