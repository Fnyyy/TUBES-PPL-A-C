<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Institution;
use App\Models\Report;
use App\Services\EvidenceStorageService;
use App\Services\ReportDashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function store(Request $request, EvidenceStorageService $evidenceStorage): JsonResponse
    {
        $validated = $this->validateStorePayload($request);
        $source = (string) data_get($validated, 'source', 'public');
        $institutionId = $source === 'public' ? null : data_get($validated, 'institution_id');

        if ($errorResponse = $this->validateSchoolSource($source, $institutionId)) {
            return $errorResponse;
        }

        $payload = Arr::except($validated, ['photo']);
        $payload['source'] = $source;
        $payload['institution_id'] = $institutionId;

        if ($request->hasFile('photo')) {
            $payload['photo_path'] = $evidenceStorage->storeSanitized($request->file('photo'));
        }

        $report = Report::create($payload);

        return response()->json([
            'message' => 'Laporan berhasil dikirim.',
            'tracking_code' => $report->tracking_code,
        ], 201);
    }

    public function track(string $code): JsonResponse
    {
        $query = Report::with([
            'category',
            'institution:id,name',
            'responses' => fn ($responseQuery) => $responseQuery->where('is_internal', false)->orderBy('created_at'),
            'responses.user:id,name',
        ]);
        $report = $query->where('tracking_code', strtoupper($code))->first();

        if (!$report) {
            return response()->json([
                'message' => 'Kode pelacakan tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'report' => $report->toTrackingPayload(),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $filters = $this->validateDashboardFilters($request, true);
        $query = Report::accessibleBy($request->user())->filterDashboard($filters);
        $reports = $query->with(['category', 'institution:id,name'])->paginate(15);

        return response()->json($reports);
    }

    public function export(Request $request, ReportDashboardService $dashboardService): StreamedResponse
    {
        $filters = $this->validateDashboardFilters($request, false);

        return $dashboardService->exportCsvFor($request->user(), $filters);
    }

    public function summary(Request $request, ReportDashboardService $dashboardService): JsonResponse
    {
        return response()->json($dashboardService->summarizeFor($request->user()));
    }

    public function show(Request $request, string $report): JsonResponse
    {
        $scopedQuery = Report::accessibleBy($request->user())->with([
            'category',
            'institution:id,name',
            'responses' => fn ($responseQuery) => $responseQuery->orderBy('created_at'),
            'responses.user:id,name',
        ]);
        $reportData = $scopedQuery->where('id', $report)->first();

        if (!$reportData) {
            return $this->reportNotFoundResponse();
        }

        return response()->json(['data' => $reportData]);
    }

    public function evidence(Request $request, string $report): StreamedResponse|JsonResponse
    {
        $reportData = $this->findAccessibleReport($request, $report);

        if (!$reportData || !$reportData->photo_path) {
            return response()->json([
                'message' => 'Bukti tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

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

    public function updateStatus(Request $request, string $report): JsonResponse
    {
        $reportData = $this->findAccessibleReport($request, $report);
        if (!$reportData) {
            return $this->reportNotFoundResponse();
        }

        $validated = $request->validate([
            'status' => 'required|in:Pending,Investigating,Ditanggapi',
        ]);

        $reportData->changeStatus((string) data_get($validated, 'status'));

        return response()->json([
            'message' => 'Status laporan berhasil diperbarui.',
        ]);
    }

    public function respond(Request $request, string $report): JsonResponse
    {
        $reportData = $this->findAccessibleReport($request, $report);
        if (!$reportData) {
            return $this->reportNotFoundResponse();
        }

        $validated = $request->validate([
            'message' => 'required|string|max:2000',
            'is_internal' => 'sometimes|boolean',
        ]);

        $isInternal = (bool) data_get($validated, 'is_internal', false);
        $response = $reportData->addCounselorResponse(
            $request->user(),
            (string) data_get($validated, 'message'),
            $isInternal
        );

        return response()->json([
            'message' => $isInternal
                ? 'Memo rujukan internal berhasil disimpan.'
                : 'Tanggapan berhasil dikirim.',
            'response' => $response,
        ]);
    }

    private function validateStorePayload(Request $request): array
    {
        return $request->validate([
            'category_id' => ['required', Rule::exists('categories', 'id')->where('is_active', true)],
            'source' => 'sometimes|in:public,school',
            'institution_id' => 'nullable|exists:institutions,id',
            'severity' => 'nullable|in:Ringan,Sedang,Parah',
            'perpetrator_name' => 'nullable|string|max:255',
            'incident_date' => 'nullable|date|before_or_equal:today',
            'incident_location' => 'nullable|string|max:255',
            'description' => 'required|string|min:30|max:2000',
            'photo' => 'nullable|file|mimes:png,jpg,jpeg,webp,pdf|max:5120',
        ], [
            'photo.mimes' => 'Format bukti harus JPG, PNG, WebP, atau PDF.',
            'photo.max' => 'Ukuran file bukti maksimal 5MB.',
        ]);
    }

    private function validateSchoolSource(string $source, mixed $institutionId): ?JsonResponse
    {
        if ($source !== 'school') {
            return null;
        }

        if (!$institutionId) {
            return response()->json(['message' => 'Laporan sekolah harus memiliki institusi.'], 422);
        }

        $isActiveInstitution = Institution::where(['id' => $institutionId, 'is_active' => true])->exists();

        return $isActiveInstitution
            ? null
            : response()->json(['message' => 'Institusi tidak ditemukan atau tidak aktif.'], 422);
    }

    private function validateDashboardFilters(Request $request, bool $includePage): array
    {
        $rules = [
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
        ];

        if ($includePage) {
            $rules['page'] = 'nullable|integer|min:1';
        }

        return $request->validate($rules);
    }

    private function findAccessibleReport(Request $request, string $reportId): ?Report
    {
        return Report::accessibleBy($request->user())->where('id', $reportId)->first();
    }

    private function reportNotFoundResponse(): JsonResponse
    {
        return response()->json([
            'message' => 'Laporan tidak ditemukan atau Anda tidak memiliki akses.',
        ], 404);
    }
}
