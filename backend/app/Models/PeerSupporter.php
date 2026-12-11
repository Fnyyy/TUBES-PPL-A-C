<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PeerSupporter extends Model
{
    protected $fillable = [
        'name',
        'email',
        'phone',
        'institution',
        'motivation',
        'code_of_conduct_accepted',
        'accepted_at',
        'verification_status',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'code_of_conduct_accepted' => 'boolean',
            'accepted_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }
}
