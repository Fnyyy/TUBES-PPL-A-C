<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HasilKuis;
use App\Models\SoalKuis;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class HasilKuisController extends Controller
{
    /**
     * POST /api/kuis/submit
     * Hitung skor dari jawaban soal kuis, tentukan kategori, lalu simpan secara atomik.
     */
    public function submit(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'answers'            => 'required_without:skor_total|array|min:1',
            'answers.*.id_soal'  => 'required_with:answers|integer|exists:soal_kuis,id_soal',
            'answers.*.pilihan'  => 'required_with:answers|in:a,b',
            'skor_total'         => 'required_without:answers|integer|min:0',
            'skor_maksimal'      => 'required_without:answers|integer|min:0',
        ]);

        $hasil = DB::transaction(function () use ($request, $validated) {
            $skorTotal = 0;
            $skorMaksimal = 0;
            $rekomendasiId = null;

            if (!empty($validated['answers'])) {
                $soalIds = collect($validated['answers'])->pluck('id_soal')->unique()->all();
                $soalMap = SoalKuis::whereIn('id_soal', $soalIds)->get()->keyBy('id_soal');

                foreach ($validated['answers'] as $answer) {
                    $soal = $soalMap->get($answer['id_soal']);
                    if (!$soal) {
                        continue;
                    }

                    $skorTotal += $answer['pilihan'] === 'a' ? $soal->bobot_a : $soal->bobot_b;
                    $skorMaksimal += max($soal->bobot_a, $soal->bobot_b);

                    if ($rekomendasiId === null && $soal->kuisrekomendasi_id !== null) {
                        $rekomendasiId = $soal->kuisrekomendasi_id;
                    }
                }
            } else {
                $skorTotal = (int) $validated['skor_total'];
                $skorMaksimal = (int) $validated['skor_maksimal'];
            }

            return HasilKuis::create([
                'skor_total'         => $skorTotal,
                'skor_maksimal'      => $skorMaksimal,
                'kategori_hasil'     => HasilKuis::tentukanKategori($skorTotal, $skorMaksimal),
                'kuisrekomendasi_id' => $rekomendasiId,
                'user_id'            => $request->user('sanctum')?->id,
                'tanggal'            => now(),
            ]);
        });

        return response()->json([
            'message' => 'Hasil kuis berhasil dicatat.',
            'data'    => $hasil,
        ], 201);
    }

    /**
     * GET /api/admin/hasil-kuis/statistik?period=week|month|all
     * Mengembalikan statistik agregat persentase per kategori & riwayat ringkas anonim.
     */
    public function statistik(Request $request): JsonResponse
    {
        $period = $request->query('period', 'all');
        $query = HasilKuis::query();

        if ($period === 'week') {
            $query->where('tanggal', '>=', now()->subDays(7)->startOfDay());
        } elseif ($period === 'month') {
            $query->where('tanggal', '>=', now()->subDays(30)->startOfDay());
        }

        $total = (clone $query)->count();

        $grouped = (clone $query)
            ->select('kategori_hasil', DB::raw('COUNT(*) as jumlah'))
            ->groupBy('kategori_hasil')
            ->pluck('jumlah', 'kategori_hasil');

        $breakdown = collect(HasilKuis::KATEGORI_LIST)->map(function (string $kategori) use ($grouped, $total) {
            $jumlah = (int) ($grouped[$kategori] ?? 0);

            return [
                'kategori'   => $kategori,
                'jumlah'     => $jumlah,
                'persentase' => $total > 0 ? round(($jumlah / $total) * 100, 1) : 0,
            ];
        })->values();

        $riwayat = (clone $query)
            ->select([
                'id',
                'skor_total',
                'skor_maksimal',
                'kategori_hasil',
                'kuisrekomendasi_id',
                'tanggal',
            ])
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        return response()->json([
            'period'    => $period,
            'total'     => $total,
            'breakdown' => $breakdown,
            'data'      => $riwayat,
        ]);
    }

    /**
     * PATCH /api/admin/hasil-kuis/{hasilKuis}
     * Koreksi kategori hasil untuk keperluan maintenance teknis oleh Admin/Staff.
     */
    public function update(Request $request, HasilKuis $hasilKuis): JsonResponse
    {
        $validated = $request->validate([
            'kategori_hasil'     => ['required', 'string', Rule::in(HasilKuis::KATEGORI_LIST)],
            'kuisrekomendasi_id' => 'sometimes|nullable|integer|exists:rekomendasi_kuis,id',
        ]);

        $hasilKuis->update($validated);

        return response()->json([
            'message' => 'Kategori hasil kuis berhasil diperbarui.',
            'data'    => $hasilKuis->fresh(),
        ]);
    }

    /**
     * DELETE /api/admin/hasil-kuis?before=YYYY-MM-DD
     * Bulk delete data hasil kuis yang lebih lama dari tanggal retensi.
     */
    public function destroyBefore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'before' => 'required|date_format:Y-m-d',
        ]);

        $cutoff = Carbon::createFromFormat('Y-m-d', $validated['before'])->startOfDay();

        $deletedCount = DB::transaction(function () use ($cutoff) {
            return HasilKuis::where('tanggal', '<', $cutoff)->delete();
        });

        return response()->json([
            'message'       => "{$deletedCount} data hasil kuis sebelum {$validated['before']} berhasil dihapus.",
            'deleted_count' => $deletedCount,
            'before'        => $validated['before'],
        ]);
    }
}
