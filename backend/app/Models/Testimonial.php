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
        'publish_at',
        'featured',
        'is_draft',
    ];

    protected $casts = [
        'published_at' => 'date:Y-m-d',
        'publish_at' => 'immutable_datetime',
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
            ->where(function (Builder $query) {
                $query->where(function (Builder $query) {
                    $query->whereNotNull('publish_at')
                        ->where('publish_at', '<=', now());
                })->orWhere(function (Builder $query) {
                    $query->whereNull('publish_at')
                        ->whereDate('published_at', '<=', now()->toDateString());
                });
            });
    }

    public function getComputedStatusAttribute(): string
    {
        if ($this->is_draft) {
            return 'draft';
        }

        $publishedDate = $this->publish_at ?? $this->published_at->copy()->startOfDay();

        return now()->lt($publishedDate) ? 'scheduled' : 'published';
    }
}
