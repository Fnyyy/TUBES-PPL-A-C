<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class CounselingBooking extends Model
{
    protected $fillable = [
        'booking_code',
        'student_name',
        'student_contact',
        'session_mode',
        'preferred_counselor_id',
        'requested_date',
        'requested_slot',
        'notes',
        'status',
        'confirmed_date',
        'confirmed_slot',
        'staff_notes',
        'handled_by',
    ];

    protected $casts = [
        'requested_date' => 'date',
        'confirmed_date' => 'date',
    ];

    protected static function booted(): void
    {
        static::creating(function (CounselingBooking $booking) {
            if (empty($booking->booking_code)) {
                $booking->booking_code = self::generateBookingCode();
            }
            if (empty($booking->status)) {
                $booking->status = 'Menunggu';
            }
        });
    }

    public static function generateBookingCode(): string
    {
        do {
            $code = 'BK-' . strtoupper(Str::random(6));
        } while (self::where('booking_code', $code)->exists());

        return $code;
    }

    public function preferredCounselor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'preferred_counselor_id');
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }
}
