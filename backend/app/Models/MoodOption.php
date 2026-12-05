<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MoodOption extends Model
{
    protected $fillable = [
        'label',
        'emoji',
        'color',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function logs(): HasMany
    {
        return $this->hasMany(MoodLog::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}

