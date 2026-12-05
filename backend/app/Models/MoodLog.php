<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MoodLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'mood_option_id',
        'logged_at',
    ];

    protected $casts = [
        'logged_at' => 'datetime',
    ];

    public function moodOption(): BelongsTo
    {
        return $this->belongsTo(MoodOption::class);
    }
}

