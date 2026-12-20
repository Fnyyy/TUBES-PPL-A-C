<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Announcement extends Model
{
    use SoftDeletes;
    protected $fillable = [
        'user_id',
        'title',
        'content',
        'category',
        'priority',
        'partner_name',
        'start_date',
        'release_at',
        'end_date',
        'is_active',
    ];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'release_at' => 'immutable_datetime',
        'end_date'   => 'date:Y-m-d',
        'is_active'  => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        $today = now()->toDateString();

        return $query->where('is_active', true)
            ->where(function (Builder $query) use ($today) {
                $query->where(function (Builder $query) use ($today) {
                    $query->whereNull('release_at')->whereDate('start_date', '<=', $today);
                })->orWhere(function (Builder $query) {
                    $query->whereNotNull('release_at')->where('release_at', '<=', now());
                });
            })
            ->whereDate('end_date', '>=', $today);
    }

    public function getComputedStatusAttribute(): string
    {
        if (!$this->is_active) {
            return 'inactive';
        }

        if ($this->release_at && now()->lt($this->release_at)) {
            return 'scheduled';
        }

        $today = now()->startOfDay();
        $start = $this->start_date->copy()->startOfDay();
        $end = $this->end_date->copy()->startOfDay();

        if ($today->lt($start)) {
            return 'scheduled';
        }

        if ($today->gt($end)) {
            return 'expired';
        }

        return 'active';
    }
}
