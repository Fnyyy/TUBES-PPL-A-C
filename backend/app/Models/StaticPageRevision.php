<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaticPageRevision extends Model
{
    protected $fillable = [
        'static_page_id',
        'user_id',
        'version',
        'title',
        'slug',
        'content',
        'image_path',
        'status',
        'published_at',
    ];

    protected $casts = [
        'version' => 'integer',
        'published_at' => 'datetime',
    ];

    public function page(): BelongsTo
    {
        return $this->belongsTo(StaticPage::class, 'static_page_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
