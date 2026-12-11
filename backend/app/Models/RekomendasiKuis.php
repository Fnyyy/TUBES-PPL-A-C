<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RekomendasiKuis extends Model
{
    public const MIN_AKTIF_PER_HASIL = 1;

    protected $table = 'rekomendasi_kuis';

    protected $fillable = [
        'hasil',
        'judul',
        'pesan',
        'cta_label',
        'cta_url',
        'status',
    ];

    public function scopeAktif(Builder $query): Builder
    {
        return $query->where('status', 'aktif');
    }

    public function soalKuis(): HasMany
    {
        return $this->hasMany(SoalKuis::class, 'kuisrekomendasi_id');
    }

    public function hasilKuis(): HasMany
    {
        return $this->hasMany(HasilKuis::class, 'kuisrekomendasi_id');
    }
}
