<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SafetyPlan extends Model
{
    protected $fillable = [
        'warning_signs',
        'coping_strategies',
        'trusted_people',
        'safe_places',
        'access_token_hash',
    ];

    protected $hidden = [
        'access_token_hash',
    ];
}
