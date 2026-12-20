<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class StaticPage extends Model
{
    use SoftDeletes;
    protected $fillable = [
        'user_id',
        'title',
        'slug',
        'content',
        'is_mandatory',
        'is_published',
        'image_path',
    ];

    protected $appends = ['image_url'];

    protected $casts = [
        'is_mandatory' => 'boolean',
        'is_published' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(StaticPageRevision::class, 'static_page_id')->orderByDesc('version');
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path
            ? '/api/pages/' . rawurlencode($this->slug) . '/image'
            : null;
    }
}
