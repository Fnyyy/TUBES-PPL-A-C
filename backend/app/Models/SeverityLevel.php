<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SeverityLevel extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'level_order',
        'badge_color',
        'description',
        'is_active',
    ];

    protected $casts = [
        'level_order' => 'integer',
        'is_active' => 'boolean',
    ];

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (SeverityLevel $level) {
            if (is_null($level->level_order)) {
                $level->level_order = ((int) static::max('level_order')) + 1;
            }

            if (empty($level->badge_color)) {
                $level->badge_color = '#64748b';
            }

            if (is_null($level->is_active)) {
                $level->is_active = true;
            }
        });
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('level_order', 'asc')->orderBy('id', 'asc');
    }

    public function getPriorityLabelAttribute(): string
    {
        $order = (int) $this->level_order;

        if ($order <= 1) {
            return 'Prioritas Rendah';
        }
        if ($order === 2) {
            return 'Prioritas Sedang';
        }
        if ($order === 3) {
            return 'Prioritas Tinggi';
        }

        return 'Prioritas Darurat / Kritis';
    }
}