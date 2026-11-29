<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CounselorProfile extends Model
{
    protected $fillable = [
        'user_id',
        'account_type',
        'institution',
        'license_number',
        'availability',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'availability' => 'array',
            'is_active' => 'boolean',
        ];
    }

    // Setiap profil dimiliki oleh satu akun User
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
