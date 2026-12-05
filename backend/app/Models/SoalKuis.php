<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SoalKuis extends Model
{
    /**
     * Jumlah minimal soal aktif yang wajib tersisa agar kuis tetap valid.
     */
    public const MIN_AKTIF = 3;

    protected $table = 'soal_kuis';

    protected $primaryKey = 'id_soal';

    protected $fillable = [
        'pertanyaan', 'pilihan_a', 'pilihan_b',
        'bobot_a', 'bobot_b', 'status', 'urutan',
        'kuisrekomendasi_id',
    ];

    protected $casts = [
        'bobot_a' => 'integer',
        'bobot_b' => 'integer',
        'urutan'  => 'integer',
    ];

    public function scopeAktif(Builder $query): Builder
    {
        return $query->where('status', 'aktif');
    }

    public function rekomendasi(): BelongsTo
    {
        return $this->belongsTo(RekomendasiKuis::class, 'kuisrekomendasi_id');
    }
}
