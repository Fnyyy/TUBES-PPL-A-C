<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Institution extends Model
{
    protected $fillable = [
        'name',
        'code',
        'institution_type',
        'address',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function counselorProfiles(): HasMany
    {
        return $this->hasMany(CounselorProfile::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }
}
