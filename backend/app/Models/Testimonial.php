<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Testimonial extends Model
{
    protected $fillable = [
        'user_id',
        'author_alias',
        'content',
        'published_at',
    ];

    protected $casts = [
        'published_at' => 'date:Y-m-d',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->whereDate('published_at', '<=', now()->toDateString());
    }

    public function getComputedStatusAttribute(): string
    {
        $today = now()->startOfDay();
        $publishedDate = $this->published_at->copy()->startOfDay();

        return $today->lt($publishedDate) ? 'scheduled' : 'published';
    }
}
