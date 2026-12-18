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

    public function articles(): MorphToMany
    {
        return $this->hasMany(Article::class);
    }

    public function faqs(): MorphToMany
    {
        return $this->hasMany(Faq::class);
    }
}