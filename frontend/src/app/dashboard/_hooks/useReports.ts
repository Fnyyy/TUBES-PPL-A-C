'use client';

import { useState } from 'react';
import { api, DashboardReport } from '@/lib/api';
import type { DashboardReportFilters, ReportSort, ReportSource, ReportSummary } from '@/lib/api';
import { useDebounce } from '@/lib/debounce';

export type SourceFilter = 'all' | ReportSource;

export type ReportQuery = {
  search: string;
  status: string;
  source: SourceFilter;
  severity: string;
  page: number;
  sort: ReportSort;
  dateFrom: string;
  dateTo: string;
};

type ReportMeta = { currentPage: number; lastPage: number; total: number };

const EMPTY_META: ReportMeta = { currentPage: 1, lastPage: 1, total: 0 };

const isInvalidRange = (from: string, to: string) => Boolean(from && to && to < from);

// Parameter filter yang sama dipakai daftar laporan & ekspor CSV
const buildFilterParams = (q: Omit<ReportQuery, 'page'>): DashboardReportFilters => {
  const params: DashboardReportFilters = {};
  if (q.status !== 'all') params.status = q.status;
  if (q.search.trim()) params.search = q.search.trim();
  // PBI-01: filter kanal pelaporan & urgensi
  if (q.source !== 'all') params.source = q.source;
  if (q.severity !== 'all') params.severity = q.severity;
  if (q.sort !== 'latest') params.sort = q.sort;
  return params;
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export function useReports() {
  const [reports, setReports] = useState<DashboardReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<SourceFilter>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<ReportSort>('latest');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dateRangeError, setDateRangeError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  // PBI-01: pagination daftar laporan (backend paginate 15 per halaman)
  const [reportPage, setReportPage] = useState(1);
  const [reportMeta, setReportMeta] = useState<ReportMeta>(EMPTY_META);

  // PBI-01: ringkasan statistik; gagal memuat tidak mengganggu tabel laporan
  const loadSummary = async () => {
    try {
      setSummary(await api.getReportSummary());
    } catch {
      setSummary(null);
    }
  };

  // Setiap perubahan filter/pencarian kembali ke halaman 1 kecuali page dikirim
  const loadReports = async (overrides: Partial<ReportQuery> = {}) => {
    const q: ReportQuery = {
      search: searchQuery,
      status: filterStatus,
      source: filterSource,
      severity: filterSeverity,
      page: 1,
      sort: sortOrder,
      dateFrom,
      dateTo,
      ...overrides,
    };

    if (isInvalidRange(q.dateFrom, q.dateTo)) {
      setDateRangeError('Tanggal akhir tidak boleh sebelum tanggal mulai.');
      return;
    }
    setDateRangeError(null);
    setLoading(true);
    try {
      const params = buildFilterParams(q);
      if (q.page > 1) params.page = q.page;
      const res = await api.getDashboardReports(params);
      const data = res.data || [];
      setReports(data);
      setReportPage(res.current_page || 1);
      setReportMeta({
        currentPage: res.current_page || 1,
        lastPage: res.last_page || 1,
        total: res.total ?? data.length,
      });
    } catch {
      // If error (or backend not yet seeded/migrated), empty list
      setReports([]);
      setReportMeta(EMPTY_META);
    } finally {
      setLoading(false);
    }
  };

  const reloadCurrentPage = () => loadReports({ page: reportPage });

  // PBI-01: ekspor CSV mengikuti filter aktif (tanpa halaman)
  const handleExportCsv = async () => {
    if (isInvalidRange(dateFrom, dateTo)) {
      setExportError('Rentang tanggal tidak valid.');
      return;
    }
    setExporting(true);
    setExportError(null);
    try {
      const params: Omit<DashboardReportFilters, 'page'> = buildFilterParams({
        search: searchQuery,
        status: filterStatus,
        source: filterSource,
        severity: filterSeverity,
        sort: sortOrder,
        dateFrom,
        dateTo,
      });
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const blob = await api.exportReportsCsv(params);
      downloadBlob(blob, `laporan-youthheal-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch {
      setExportError('Gagal mengekspor laporan. Coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  // Debounced search (400ms)
  const debouncedSearch = useDebounce((q: string) => {
    loadReports({ search: q });
  }, 400);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    debouncedSearch(value);
  };

  const handleStatusFilter = (status: string) => {
    setFilterStatus(status);
    loadReports({ status });
  };

  const handleSourceFilter = (source: SourceFilter) => {
    setFilterSource(source);
    loadReports({ source });
  };

  const handleSeverityFilter = (severity: string) => {
    setFilterSeverity(severity);
    loadReports({ severity });
  };

  const goToReportPage = (page: number) => {
    const outOfRange = page < 1 || page > reportMeta.lastPage;
    if (outOfRange || page === reportMeta.currentPage) return;
    loadReports({ page });
  };

  return {
    reports,
    loading,
    summary,
    reportMeta,
    searchQuery,
    filterStatus,
    filterSource,
    filterSeverity,
    sortOrder,
    setSortOrder,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    dateRangeError,
    exporting,
    exportError,
    loadReports,
    loadSummary,
    reloadCurrentPage,
    handleExportCsv,
    handleSearchChange,
    handleStatusFilter,
    handleSourceFilter,
    handleSeverityFilter,
    goToReportPage,
  };
}

export type ReportsState = ReturnType<typeof useReports>;
