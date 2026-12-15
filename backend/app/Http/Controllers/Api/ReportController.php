<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Report;
use App\Services\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /**
     * Menentukan laporan yang boleh diakses pengguna.
     */
    private function accessibleReports(Request $request): Builder
    {
        $user = $request->user();

        // Super Admin dapat mengakses semua laporan.
        if ($user->hasRole('super_admin')) {
            return Report::query();
        }

        // Konselor Publik hanya dapat mengakses laporan umum.
        if ($user->hasRole('public_counselor')) {
            return Report::where('source', 'public');
        }

        // Admin/Guru BK hanya dapat mengakses laporan institusinya.
        if ($user->hasRole('school_admin') && $user->institution_id) {
            return Report::where('source', 'school')
                ->where('institution_id', $user->institution_id);
        }

        // Role yang tidak dikenali tidak boleh melihat laporan.
        return Report::whereRaw('1 = 0');
    }

    /**
     * Mengirim laporan baru.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            // Kategori yang dinonaktifkan admin tidak boleh dipakai laporan baru.
            'category_id' => ['required', Rule::exists('categories', 'id')->where('is_active', true)],
            'source' => 'sometimes|in:public,school',
            'institution_id' => 'nullable|exists:institutions,id',
            'severity' => 'nullable|in:Ringan,Sedang,Parah',
            'perpetrator_name' => 'nullable|string|max:255',
            'incident_date' => 'nullable|date|before_or_equal:today',
            'incident_location' => 'nullable|string|max:255',
            'description' => 'required|string|min:30|max:2000',
            // PBI-02: bukti berupa tangkapan layar/foto atau dokumen PDF, maks. 5MB
            'photo' => 'nullable|file|mimes:png,jpg,jpeg,webp,pdf|max:5120',
        ], [
            'photo.mimes' => 'Format bukti harus JPG, PNG, WebP, atau PDF.',
            'photo.max' => 'Ukuran file bukti maksimal 5MB.',
        ]);

        $source = $validated['source'] ?? 'public';
        $institutionId = $validated['institution_id'] ?? null;

        if ($source === 'public') {
            $institutionId = null;
        }

        if ($source === 'school') {
            if (!$institutionId) {
                return response()->json([
                    'message' => 'Laporan sekolah harus memiliki institusi.',
                ], 422);
            }

            $institutionExists = \App\Models\Institution::where(
                'id',
                $institutionId
            )->where('is_active', true)->exists();

            if (!$institutionExists) {
                return response()->json([
                    'message' => 'Institusi tidak ditemukan atau tidak aktif.',
                ], 422);
            }
        }

        if ($request->hasFile('photo')) {
            // PBI-02: bukti disimpan di disk privat (bukan public) agar tidak bisa
            // diakses lewat URL langsung; hanya konselor berwenang yang bisa melihatnya.
            $validated['photo_path'] = $request->file('photo')
                ->store('reports/evidence', 'local');
        }

        unset($validated['photo']);

        $validated['source'] = $source;
        $validated['institution_id'] = $institutionId;

        $report = Report::create($validated);

        return response()->json([
            'message' => 'Laporan berhasil dikirim.',
            'tracking_code' => $report->tracking_code,
        ], 201);
    }

    /**
     * Melacak laporan menggunakan kode pelacakan.
     */
    public function track(string $code): JsonResponse
    {
        // Memo internal konselor (PBI-03) tidak pernah dikirim ke pelapor.
        $report = Report::with([
            'category',
            'institution:id,name',
            'responses' => fn ($q) => $q->where('is_internal', false)->orderBy('created_at'),
            'responses.user:id,name',
        ])
            ->where('tracking_code', strtoupper($code))
            ->first();

        if (!$report) {
            return response()->json([
                'message' => 'Kode pelacakan tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'report' => [
                'tracking_code' => $report->tracking_code,
                // PBI-01: pelapor dapat melihat ke mana laporannya diteruskan
                'source' => $report->source ?? 'public',
                'handled_by' => $report->source === 'school'
                    ? 'Guru BK ' . ($report->institution?->name ?? 'Sekolah Mitra')
                    : 'Konselor Publik YouthHeal',
                'category' => $report->category->name,
                'severity' => $report->severity,
                'description' => $report->description,
                'status' => $report->status,
                'incident_date' => $report->incident_date?->format('Y-m-d'),
                'incident_location' => $report->incident_location,
                // ISO 8601 agar dapat diparse konsisten di semua browser; format tampilan diatur frontend.
                'created_at' => $report->created_at->toIso8601String(),
                'responses' => $report->responses->map(fn ($r) => [
                    'staff' => $r->user?->name ?? 'Konselor YouthHeal',
                    'message' => $r->message,
                    'created_at' => $r->created_at->toIso8601String(),
                ]),
            ],
        ]);
    }

    /**
     * Laporan yang dapat diakses beserta filter dan urutan dashboard (PBI-01).
     * Dipakai bersama oleh daftar laporan dan ekspor CSV agar hasilnya konsisten.
     */
    private function filteredReports(Request $request, array $filters): Builder
    {
        return $this->accessibleReports($request)
            ->when($filters['status'] ?? null, fn (Builder $q, string $status) => $q->where('status', $status))
            // Kanal pelaporan: Publik vs Sekolah Mitra
            ->when($filters['source'] ?? null, fn (Builder $q, string $source) => $q->where('source', $source))
            // Tingkat urgensi
            ->when($filters['severity'] ?? null, fn (Builder $q, string $severity) => $q->where('severity', $severity))
            // Rentang tanggal pengiriman laporan (inklusif awal s.d. akhir hari)
            ->when($filters['date_from'] ?? null, fn (Builder $q, string $from) => $q->whereDate('created_at', '>=', $from))
            ->when($filters['date_to'] ?? null, fn (Builder $q, string $to) => $q->whereDate('created_at', '<=', $to))
            ->when($filters['search'] ?? null, function (Builder $q, string $search) {
                // Cari berdasarkan kode tiket, pelaku, deskripsi, atau lokasi kejadian.
                $q->where(function (Builder $inner) use ($search) {
                    $inner->where('tracking_code', 'like', '%' . strtoupper($search) . '%')
                        ->orWhere('perpetrator_name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhere('incident_location', 'like', "%{$search}%");
                });
            })
            ->when(
                ($filters['sort'] ?? 'latest') === 'priority',
                fn (Builder $q) => $this->applyPriorityOrder($q)
            )
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }

    /**
     * Menampilkan laporan sesuai role dan institusi.
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => 'nullable|in:Pending,Investigating,Ditanggapi',
            'search' => 'nullable|string|max:100',
            'source' => 'nullable|in:public,school',
            'severity' => 'nullable|in:Ringan,Sedang,Parah',
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => array_values(array_filter([
                'nullable',
                'date_format:Y-m-d',
                $request->filled('date_from') ? 'after_or_equal:date_from' : null,
            ])),
            'page' => 'nullable|integer|min:1',
            'sort' => 'nullable|in:priority,latest',
        ]);

        $reports = $this->filteredReports($request, $filters)
            ->with(['category', 'institution:id,name'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(15);

        return response()->json($reports);
    }

    /**
     * Ekspor laporan ke CSV untuk Guru BK/konselor (PBI-01).
     * Memakai cakupan role dan filter yang sama dengan daftar laporan. Sengaja tidak
     * memuat kronologi, nama pelaku, path bukti, maupun memo internal demi privasi pelapor.
     */
    public function export(Request $request): StreamedResponse
    {
        $filters = $request->validate([
            'status' => 'nullable|in:Pending,Investigating,Ditanggapi',
            'search' => 'nullable|string|max:100',
            'source' => 'nullable|in:public,school',
            'severity' => 'nullable|in:Ringan,Sedang,Parah',
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => array_values(array_filter([
                'nullable',
                'date_format:Y-m-d',
                $request->filled('date_from') ? 'after_or_equal:date_from' : null,
            ])),
            'sort' => 'nullable|in:priority,latest',
        ]);

        $query = $this->filteredReports($request, $filters)
            ->with(['category:id,name', 'institution:id,name'])
            ->withCount('responses');

        $total = (clone $query)->toBase()->getCountForPagination();

        ActivityLogger::log(
            'reports_exported',
            "Mengekspor {$total} laporan ke CSV.",
            null,
            null,
            ['filters' => array_filter($filters, fn ($v) => $v !== null && $v !== ''), 'total' => $total]
        );

        $filename = 'laporan-youthheal-' . now()->format('Ymd-His') . '.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            // BOM UTF-8 agar Excel membaca karakter non-ASCII dengan benar.
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, [
                'Kode Tiket', 'Kanal', 'Institusi', 'Kategori', 'Urgensi', 'Status',
                'Tanggal Kejadian', 'Lokasi', 'Tanggal Lapor', 'Jumlah Tanggapan',
            ]);

            $query->chunk(200, function ($reports) use ($out) {
                foreach ($reports as $r) {
                    fputcsv($out, array_map([$this, 'csvSafe'], [
                        $r->tracking_code,
                        $r->source === 'school' ? 'Sekolah Mitra' : 'Publik',
                        $r->institution?->name ?? '-',
                        $r->category?->name ?? '-',
                        $r->severity ?? '-',
                        $r->status,
                        $r->incident_date?->format('Y-m-d') ?? '',
                        $r->incident_location ?? '',
                        $r->created_at->format('Y-m-d H:i:s'),
                        $r->responses_count,
                    ]));
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Cegah injeksi formula spreadsheet pada sel yang diawali = + - @ (isi lokasi dari pelapor).
     */
    private function csvSafe(mixed $value): mixed
    {
        if (is_string($value) && $value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $value;
        }

        return $value;
    }

    /**
     * Urutan prioritas darurat (PBI-01): Parah > Sedang > Ringan > tanpa urgensi,
     * lalu laporan Pending lebih dulu. CASE standar SQL agar jalan di SQLite & PostgreSQL.
     */
    private function applyPriorityOrder(Builder $query): Builder
    {
        return $query
            ->orderByRaw("CASE severity WHEN 'Parah' THEN 0 WHEN 'Sedang' THEN 1 WHEN 'Ringan' THEN 2 ELSE 3 END")
            ->orderByRaw("CASE status WHEN 'Pending' THEN 0 ELSE 1 END");
    }

    /**
     * Ringkasan statistik laporan untuk kartu dashboard konselor (PBI-01).
     * Memakai accessibleReports() sehingga angka tetap terbatas per role.
     */
    public function summary(Request $request): JsonResponse
    {
        $count = fn (string $column) => $this->accessibleReports($request)
            ->selectRaw("{$column} as label, count(*) as total")
            ->groupBy($column)
            ->pluck('total', 'label');

        $byStatus = $count('status');
        $bySource = $count('source');
        $bySeverity = $count('severity');

        // 7 hari terakhir, termasuk hari ini.
        $recent = $this->accessibleReports($request)
            ->where('created_at', '>=', now()->subDays(6)->startOfDay())
            ->count();

        return response()->json([
            'total' => $this->accessibleReports($request)->count(),
            'by_status' => [
                'Pending' => (int) ($byStatus['Pending'] ?? 0),
                'Investigating' => (int) ($byStatus['Investigating'] ?? 0),
                'Ditanggapi' => (int) ($byStatus['Ditanggapi'] ?? 0),
            ],
            'by_source' => [
                'public' => (int) ($bySource['public'] ?? 0),
                'school' => (int) ($bySource['school'] ?? 0),
            ],
            'by_severity' => [
                'Ringan' => (int) ($bySeverity['Ringan'] ?? 0),
                'Sedang' => (int) ($bySeverity['Sedang'] ?? 0),
                'Parah' => (int) ($bySeverity['Parah'] ?? 0),
            ],
            'last_7_days' => $recent,
        ]);
    }

    /**
     * Detail laporan untuk konselor, termasuk riwayat tanggapan & memo internal (PBI-03).
     */
    public function show(Request $request, string $report): JsonResponse
    {
        $reportData = $this->accessibleReports($request)
            ->with([
                'category',
                'institution:id,name',
                'responses' => fn ($q) => $q->orderBy('created_at'),
                'responses.user:id,name',
            ])
            ->where('id', $report)
            ->first();

        if (!$reportData) {
            return response()->json([
                'message' => 'Laporan tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

        return response()->json(['data' => $reportData]);
    }

    /**
     * Menampilkan file bukti laporan secara aman (PBI-02).
     * Hanya pengguna yang berhak mengakses laporan tersebut yang dapat melihatnya.
     */
    public function evidence(Request $request, string $report): StreamedResponse|JsonResponse
    {
        $reportData = $this->accessibleReports($request)
            ->where('id', $report)
            ->first();

        if (!$reportData || !$reportData->photo_path) {
            return response()->json([
                'message' => 'Bukti tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

        // Laporan lama masih tersimpan di disk public.
        $disk = Storage::disk('local')->exists($reportData->photo_path) ? 'local' : 'public';

        if (!Storage::disk($disk)->exists($reportData->photo_path)) {
            return response()->json(['message' => 'File bukti tidak tersedia.'], 404);
        }

        return Storage::disk($disk)->response($reportData->photo_path, null, [
            'Content-Disposition' => 'inline',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Memperbarui status laporan.
     */
    public function updateStatus(
        Request $request,
        string $report
    ): JsonResponse {
        $reportData = $this->accessibleReports($request)
            ->where('id', $report)
            ->first();

        if (!$reportData) {
            return response()->json([
                'message' => 'Laporan tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

        $validated = $request->validate([
            'status' => 'required|in:Pending,Investigating,Ditanggapi',
        ]);

        $oldStatus = $reportData->status;
        $reportData->update($validated);

        // Audit trail tindak lanjut laporan (terintegrasi dengan PBI-09)
        ActivityLogger::log(
            'report_status_updated',
            "Status laporan {$reportData->tracking_code} diubah dari {$oldStatus} menjadi {$validated['status']}.",
            $reportData,
            ['status' => $oldStatus],
            ['status' => $validated['status']]
        );

        return response()->json([
            'message' => 'Status laporan berhasil diperbarui.',
        ]);
    }

    /**
     * Memberikan tanggapan pada laporan.
     */
    public function respond(
        Request $request,
        string $report
    ): JsonResponse {
        $reportData = $this->accessibleReports($request)
            ->where('id', $report)
            ->first();

        if (!$reportData) {
            return response()->json([
                'message' => 'Laporan tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

        $validated = $request->validate([
            'message' => 'required|string|max:2000',
            // PBI-03: true = memo rujukan internal (tidak terlihat oleh pelapor)
            'is_internal' => 'sometimes|boolean',
        ]);

        $isInternal = (bool) ($validated['is_internal'] ?? false);

        $response = $reportData->responses()->create([
            'user_id' => $request->user()->id,
            'message' => $validated['message'],
            'is_internal' => $isInternal,
        ]);

        // Isi pesan tidak dicatat di log demi kerahasiaan pelapor.
        ActivityLogger::log(
            $isInternal ? 'report_internal_memo_added' : 'report_responded',
            $isInternal
                ? "Memo rujukan internal ditambahkan pada laporan {$reportData->tracking_code}."
                : "Tanggapan dikirim ke pelapor laporan {$reportData->tracking_code}.",
            $reportData,
            null,
            ['is_internal' => $isInternal]
        );

        // Hanya tanggapan yang dikirim ke pelapor yang memajukan status laporan.
        if (!$isInternal && $reportData->status === 'Pending') {
            $reportData->update([
                'status' => 'Investigating',
            ]);
        }

        return response()->json([
            'message' => $isInternal
                ? 'Memo rujukan internal berhasil disimpan.'
                : 'Tanggapan berhasil dikirim.',
            'response' => $response,
        ]);
    }
}
