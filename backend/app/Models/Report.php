<?php

namespace App\Models;

use App\Services\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Report extends Model
{
    protected $fillable = [
        'category_id',
        'source',
        'institution_id',
        'severity',
        'perpetrator_name',
        'incident_date',
        'incident_location',
        'description',
        'photo_path',
        'tracking_code',
        'status',
    ];

    protected $casts = [
        'incident_date' => 'date',
    ];

    protected static function booted(): void
    {
        static::creating(function (Report $report) {
            if (empty($report->tracking_code)) {
                $report->tracking_code = self::generateTrackingCode();
            }
        });
    }

    public static function generateTrackingCode(): string
    {
        do {
            $code = strtoupper(Str::random(6));
        } while (self::where('tracking_code', $code)->exists());

        return $code;
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function responses(): HasMany
    {
        return $this->hasMany(ReportResponse::class);
    }

    public function scopeAccessibleBy(Builder $query, User $user): Builder
    {
        if ($user->hasRole('super_admin')) {
            return $query;
        }

        if ($user->hasRole('public_counselor')) {
            return $query->where('source', 'public');
        }

        $institutionId = $user->institution_id;
        if ($institutionId && $user->hasRole('school_admin')) {
            return $query->where([
                'source' => 'school',
                'institution_id' => $institutionId,
            ]);
        }

        return $query->whereRaw('1 = 0');
    }

    public function scopeFilterDashboard(Builder $query, array $filters): Builder
    {
        foreach (['status', 'source', 'severity'] as $field) {
            $fieldValue = data_get($filters, $field);
            if (!empty($fieldValue)) {
                $query->where($field, $fieldValue);
            }
        }

        $dateFrom = data_get($filters, 'date_from');
        if (!empty($dateFrom)) {
            $query->whereDate('created_at', '>=', $dateFrom);
        }

        $dateTo = data_get($filters, 'date_to');
        if (!empty($dateTo)) {
            $query->whereDate('created_at', '<=', $dateTo);
        }

        $search = data_get($filters, 'search');
        if (!empty($search)) {
            $this->applySearchFilter($query, (string) $search);
        }

        return $this->applySortOrder($query, (string) data_get($filters, 'sort', 'latest'));
    }

    private function applySearchFilter(Builder $query, string $search): void
    {
        $upperPattern = '%' . strtoupper($search) . '%';
        $likePattern = "%{$search}%";

        $query->where(function (Builder $innerQuery) use ($upperPattern, $likePattern) {
            $innerQuery->where('tracking_code', 'like', $upperPattern);
            $innerQuery->orWhere('perpetrator_name', 'like', $likePattern);
            $innerQuery->orWhere('description', 'like', $likePattern);
            $innerQuery->orWhere('incident_location', 'like', $likePattern);
        });
    }

    private function applySortOrder(Builder $query, string $sort): Builder
    {
        if ($sort === 'priority') {
            $query->orderByRaw("CASE severity WHEN 'Parah' THEN 0 WHEN 'Sedang' THEN 1 WHEN 'Ringan' THEN 2 ELSE 3 END");
            $query->orderByRaw("CASE status WHEN 'Pending' THEN 0 ELSE 1 END");
        }

        $query->orderByDesc('created_at');

        return $query->orderByDesc('id');
    }

    public function changeStatus(string $newStatus): void
    {
        $oldStatus = $this->status;
        $this->update(['status' => $newStatus]);

        ActivityLogger::log(
            'report_status_updated',
            "Status laporan {$this->tracking_code} diubah dari {$oldStatus} menjadi {$newStatus}.",
            $this,
            ['status' => $oldStatus],
            ['status' => $newStatus]
        );
    }

    public function addCounselorResponse(User $author, string $message, bool $isInternal): ReportResponse
    {
        $response = $this->responses()->create([
            'user_id' => $author->id,
            'message' => $message,
            'is_internal' => $isInternal,
        ]);

        ActivityLogger::log(
            $isInternal ? 'report_internal_memo_added' : 'report_responded',
            $isInternal
                ? "Memo rujukan internal ditambahkan pada laporan {$this->tracking_code}."
                : "Tanggapan dikirim ke pelapor laporan {$this->tracking_code}.",
            $this,
            null,
            ['is_internal' => $isInternal]
        );

        if (!$isInternal && $this->status === 'Pending') {
            $this->update(['status' => 'Investigating']);
        }

        return $response;
    }

    public function toTrackingPayload(): array
    {
        $handledBy = $this->source === 'school'
            ? 'Guru BK ' . ($this->institution?->name ?? 'Sekolah Mitra')
            : 'Konselor Publik YouthHeal';

        return [
            'tracking_code' => $this->tracking_code,
            'source' => $this->source ?? 'public',
            'handled_by' => $handledBy,
            'category' => $this->category->name,
            'severity' => $this->severity,
            'description' => $this->description,
            'status' => $this->status,
            'incident_date' => $this->incident_date?->format('Y-m-d'),
            'incident_location' => $this->incident_location,
            'created_at' => $this->created_at->toIso8601String(),
            'responses' => $this->responses->map(fn (ReportResponse $item) => [
                'staff' => $item->user?->name ?? 'Konselor YouthHeal',
                'message' => $item->message,
                'created_at' => $item->created_at->toIso8601String(),
            ]),
        ];
    }

    public function toCsvRow(): array
    {
        return [
            $this->tracking_code,
            $this->source === 'school' ? 'Sekolah Mitra' : 'Publik',
            $this->institution?->name ?? '-',
            $this->category?->name ?? '-',
            $this->severity ?? '-',
            $this->status,
            $this->incident_date?->format('Y-m-d') ?? '',
            $this->incident_location ?? '',
            $this->created_at->format('Y-m-d H:i:s'),
            $this->responses_count,
        ];
    }
}
