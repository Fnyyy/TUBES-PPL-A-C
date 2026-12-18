<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CounselingNote extends Model
{
    protected $fillable = [
        'user_id',
        'student_name',
        'session_date',
        'content',
        'addendums',
    ];

    protected $casts = [
        'session_date' => 'date',
        'addendums'    => 'array',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

