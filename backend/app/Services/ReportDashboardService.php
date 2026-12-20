<?php

namespace App\Services;

use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportDashboardService
{
    public function summarizeFor(User $user): array
    {
        $since = now()->subDays(6)->startOfDay();
        $recentTotal = Report::accessibleBy($user)->where('created_at', '>=', $since)->count();

        return [
            'total' => Report::accessibleBy($user)->count(),
            'by_status' => $this->mapBuckets($user, 'status', ['Pending', 'Investigating', 'Ditanggapi']),
            'by_source' => $this->mapBuckets($user, 'source', ['public', 'school']),
            'by_severity' => $this->mapBuckets($user, 'severity', ['Ringan', 'Sedang', 'Parah']),
            'last_7_days' => $recentTotal,
        ];
    }

    private function mapBuckets(User $user, string $column, array $keys): array
    {
        $counts = $this->countByColumn($user, $column);
        $buckets = [];
        foreach ($keys as $bucketKey) {
            $buckets[$bucketKey] = (int) $counts->get($bucketKey, 0);
        }

        return $buckets;
    }

    private function countByColumn(User $user, string $column): Collection
    {
        $query = Report::accessibleBy($user)->selectRaw("{$column} as label, count(*) as total");

        return $query->groupBy($column)->pluck('total', 'label');
    }

    public function exportCsvFor(User $user, array $filters): StreamedResponse
    {
        $filteredQuery = Report::accessibleBy($user)->filterDashboard($filters);
        $query = $filteredQuery->with(['category:id,name', 'institution:id,name'])->withCount('responses');

        $total = (clone $query)->toBase()->getCountForPagination();
        $activeFilters = array_filter($filters, fn ($value) => $value !== null && $value !== '');

        ActivityLogger::log(
            'reports_exported',
            "Mengekspor {$total} laporan ke CSV.",
            null,
            null,
            ['filters' => $activeFilters, 'total' => $total]
        );

        $filename = 'laporan-youthheal-' . now()->format('Ymd-His') . '.csv';

        return response()->streamDownload(fn () => $this->writeCsvStream($query), $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function writeCsvStream(Builder $query): void
    {
        $stream = fopen('php://output', 'w');
        fwrite($stream, "\xEF\xBB\xBF");
        fputcsv($stream, [
            'Kode Tiket', 'Kanal', 'Institusi', 'Kategori', 'Urgensi', 'Status',
            'Tanggal Kejadian', 'Lokasi', 'Tanggal Lapor', 'Jumlah Tanggapan',
        ]);

        $query->chunk(200, function ($reports) use ($stream) {
            foreach ($reports as $reportItem) {
                $cells = array_map(fn ($cell) => $this->sanitizeCsvCell($cell), $reportItem->toCsvRow());
                fputcsv($stream, $cells);
            }
        });

        fclose($stream);
    }

    private function sanitizeCsvCell(mixed $value): mixed
    {
        if (is_string($value) && $value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $value;
        }

        return $value;
    }
}
