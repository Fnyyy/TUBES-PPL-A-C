<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Testimonial extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'author_alias',
        'content',
        'published_at',
        'featured',
        'is_draft',
    ];

    protected $casts = [
        'published_at' => 'date:Y-m-d',
        'featured' => 'boolean',
        'is_draft' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_draft', false)
            ->whereDate('published_at', '<=', now()->toDateString());
    }

    public function getComputedStatusAttribute(): string
    {
        if ($this->is_draft) {
            return 'draft';
        }

        $today = now()->startOfDay();
        $publishedDate = $this->published_at->copy()->startOfDay();

        return $today->lt($publishedDate) ? 'scheduled' : 'published';
    }
}
