<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaticPage extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'slug',
        'content',
        'is_mandatory',
        'image_path',
    ];

    protected $appends = ['image_url'];

    protected $casts = [
        'is_mandatory' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path
            ? '/api/pages/' . rawurlencode($this->slug) . '/image'
            : null;
    }
}
