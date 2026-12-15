<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'role_id',
        'institution_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // Role baru pengguna
    public function assignedRole(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role_id');
    }

    // Institusi tempat pengguna bertugas
    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    // Profil konselor atau staf mitra
    public function counselorProfile(): HasOne
    {
        return $this->hasOne(CounselorProfile::class);
    }

    // Memeriksa apakah pengguna memiliki permission tertentu
    public function hasPermission(string $permission): bool
    {
        return $this->assignedRole()
            ->whereHas('permissions', function ($query) use ($permission) {
                $query->where('permissions.name', $permission);
            })
            ->exists();
    }

    // Memeriksa role baru pengguna
    public function hasRole(string $role): bool
    {
        return $this->assignedRole()
            ->where('name', $role)
            ->exists();
    }
}
