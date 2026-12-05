<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HasilKuis extends Model
{
    public const KATEGORI_INDIKASI = 'Indikasi Kuat Perundungan';
    public const KATEGORI_KONFLIK = 'Kemungkinan Konflik Interpersonal';

    public const KATEGORI_LIST = [
        self::KATEGORI_INDIKASI,
        self::KATEGORI_KONFLIK,
    ];

    protected $table = 'hasil_kuis';

    protected $fillable = [
        'skor_total',
        'skor_maksimal',
        'kategori_hasil',
        'kuisrekomendasi_id',
        'user_id',
        'tanggal',
    ];

    protected $casts = [
        'skor_total'         => 'integer',
        'skor_maksimal'      => 'integer',
        'kuisrekomendasi_id' => 'integer',
        'user_id'            => 'integer',
        'tanggal'            => 'datetime',
    ];

    public static function tentukanKategori(int $skorTotal, int $skorMaksimal): string
    {
        if ($skorMaksimal > 0 && $skorTotal >= (int) ceil($skorMaksimal / 2)) {
            return self::KATEGORI_INDIKASI;
        }

        return self::KATEGORI_KONFLIK;
    }

    public function rekomendasi(): BelongsTo
    {
        return $this->belongsTo(RekomendasiKuis::class, 'kuisrekomendasi_id');
    }
}
