<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CounselingBooking extends Model
{
    protected $fillable = [
        'student_name',
        'student_contact',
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

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }
}

