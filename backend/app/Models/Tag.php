<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphToMany;

class Tag extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
    ];

    public function articles()
    {
        return $this->morphedByMany(Article::class, 'taggable')->withTimestamps();
    }

    public function faqs()
    {
        return $this->morphedByMany(Faq::class, 'taggable')->withTimestamps();
    }
}