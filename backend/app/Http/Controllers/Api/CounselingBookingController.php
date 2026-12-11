<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CounselingBooking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CounselingBookingController extends Controller
{
    // ─── PUBLIC ────────────────────────────────────────────────────────────────

    /**
     * POST /api/bookings
     * Siswa mengajukan jadwal konseling.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_name'    => 'required|string|max:255',
            'student_contact' => 'nullable|string|max:100',
            'requested_date'  => 'required|date|after_or_equal:today',
            'requested_slot'  => 'required|string|max:50',
            'notes'           => 'nullable|string|max:1000',
        ]);

        $booking = CounselingBooking::create($validated);

        return response()->json([
            'message'    => 'Booking berhasil diajukan.',
            'booking_id' => $booking->id,
            'booking'    => $this->formatBooking($booking),
        ], 201);
    }

    /**
     * GET /api/bookings/{id}
     * Siswa cek status booking berdasarkan ID.
     */
    public function show(CounselingBooking $counselingBooking): JsonResponse
    {
        return response()->json($this->formatBooking($counselingBooking->load('handler:id,name')));
    }

    /**
     * PUT /api/bookings/{id}/cancel
     * Siswa membatalkan booking (hanya jika masih "Menunggu").
     */
    public function cancel(CounselingBooking $counselingBooking): JsonResponse
    {
        if ($counselingBooking->status !== 'Menunggu') {
            return response()->json([
                'message' => 'Hanya booking berstatus "Menunggu" yang dapat dibatalkan.',
            ], 422);
        }

        $counselingBooking->update(['status' => 'Dibatalkan']);

        return response()->json(['message' => 'Booking berhasil dibatalkan.']);
    }

    // ─── STAFF / ADMIN ─────────────────────────────────────────────────────────

    /**
     * GET /api/admin/bookings
     * Staff melihat semua booking dengan filter status.
     */
    public function index(Request $request): JsonResponse
    {
        $query = CounselingBooking::with('handler:id,name')
            ->orderByDesc('created_at');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->query('search')) {
            $query->where('student_name', 'ilike', "%{$search}%");
        }

        $bookings = $query->paginate(15);

        return response()->json($bookings);
    }

    /**
     * PUT /api/admin/bookings/{id}
     * Staff mengonfirmasi, reschedule, atau menandai booking sebagai Selesai.
     */
    public function update(Request $request, CounselingBooking $counselingBooking): JsonResponse
    {
        $validated = $request->validate([
            'status'         => 'required|in:Dikonfirmasi,Selesai,Dibatalkan',
            'confirmed_date' => 'nullable|date',
            'confirmed_slot' => 'nullable|string|max:50',
            'staff_notes'    => 'nullable|string|max:1000',
        ]);

        $counselingBooking->update([
            ...$validated,
            'handled_by' => $request->user()->id,
        ]);

        return response()->json([
            'message' => 'Status booking diperbarui.',
            'booking' => $this->formatBooking($counselingBooking->fresh('handler:id,name')),
        ]);
    }

    // ─── HELPER ────────────────────────────────────────────────────────────────

    private function formatBooking(CounselingBooking $booking): array
    {
        return [
            'id'              => $booking->id,
            'student_name'    => $booking->student_name,
            'student_contact' => $booking->student_contact,
            'requested_date'  => $booking->requested_date?->format('Y-m-d'),
            'requested_slot'  => $booking->requested_slot,
            'notes'           => $booking->notes,
            'status'          => $booking->status,
            'confirmed_date'  => $booking->confirmed_date?->format('Y-m-d'),
            'confirmed_slot'  => $booking->confirmed_slot,
            'staff_notes'     => $booking->staff_notes,
            'handled_by'      => $booking->handler?->name,
            'created_at'      => $booking->created_at->format('d M Y, H:i'),
        ];
    }
}

