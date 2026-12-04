<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RekomendasiKuis extends Model
{
    protected $table = 'rekomendasi_kuis';

    protected $fillable = [];

    public function soalKuis(): HasMany
    {
        return $this->hasMany(SoalKuis::class, 'kuisrekomendasi_id');
    }

    public function hasilKuis(): HasMany
    {
        return $this->hasMany(HasilKuis::class, 'kuisrekomendasi_id');
    }
}
