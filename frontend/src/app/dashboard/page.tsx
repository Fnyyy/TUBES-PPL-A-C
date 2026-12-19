'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, DashboardReport, User, Article, MoodStatsResponse, Faq } from '@/lib/api';
import type { DashboardReportFilters, ReportSort, ReportSource, ReportSummary } from '@/lib/api';
import { extractApiError } from '@/lib/api';
import { useDebounce } from '@/lib/debounce';
import {
  ShieldCheckIcon,
  SearchIcon,
  LogOutIcon,
  MessageSquareIcon,
  AlertTriangleIcon,
  CheckIcon,
  FileTextIcon,
  MegaphoneIcon,
  ActivityIcon,
  LockIcon, // [PBI-17]
  CalendarIcon, // [PBI-18]
  HeartHandshakeIcon,
} from '@/components/Icons';
import AnnouncementManager from '@/components/AnnouncementManager';
import TestimonialManager from '@/components/TestimonialManager';
import StaticPageManager from '@/components/StaticPageManager';

const EMERGENCY_OVERDUE_MS = 24 * 60 * 60 * 1000;

// PBI-01: laporan Parah yang belum selesai ditangani (Pending/Investigating)
const isEmergency = (r: DashboardReport) =>
  r.severity === 'Parah' && (r.status === 'Pending' || r.status === 'Investigating');

// PBI-01: darurat yang masih Pending lebih dari 24 jam sejak dibuat
const isEmergencyOverdue = (r: DashboardReport) =>
  r.severity === 'Parah' &&
  r.status === 'Pending' &&
  Date.now() - new Date(r.created_at).getTime() > EMERGENCY_OVERDUE_MS;

export default function DashboardPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'reports' | 'testimonials' | 'announcements' | 'static-pages'>('reports');
  const [reports, setReports] = useState<DashboardReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSource, setFilterSource] = useState<"all" | ReportSource>("all");
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<ReportSort>('latest');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dateRangeError, setDateRangeError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  // PBI-01: pagination daftar laporan (backend paginate 15 per halaman)
  const [reportPage, setReportPage] = useState(1);
  const [reportMeta, setReportMeta] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
  });

  // [PBI-16 READ] State Statistik Agregat Mood Siswa
  const [moodStats, setMoodStats] = useState<MoodStatsResponse | null>(null);
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodDaysRange, setMoodDaysRange] = useState<number>(7);
  // [PBI-16 UPDATE] state rentang tanggal kustom
  const [moodStart, setMoodStart] = useState("");
  const [moodEnd, setMoodEnd] = useState("");
  const [moodRangeError, setMoodRangeError] = useState<string | null>(null);

  // Selected report for modal / response
  const [selectedReport, setSelectedReport] = useState<DashboardReport | null>(
    null,
  );
  const [replyMessage, setReplyMessage] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Overview artikel
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState(false);

  // Overview FAQ
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [totalFaqs, setTotalFaqs] = useState(0);
  const [activeFaqs, setActiveFaqs] = useState(0);
  const [faqsLoading, setFaqsLoading] = useState(true);
  const [faqsError, setFaqsError] = useState(false);

  useEffect(() => {
    setMounted(true);
    const token = localStorage.getItem("youtheal_token");
    const storedUser = localStorage.getItem("youtheal_user");
    if (!token) {
      router.push("/login");
      return;
    }
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        // ignore parse error
      }
    }
    loadReports();
    loadSummary();
    loadArticles();
    loadMoodStats(7);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("youtheal_token");
    if (!token) return;

    const fetchFaqOverview = async () => {
      setFaqsLoading(true);
      setFaqsError(false);

      try {
        const [latest, active] = await Promise.all([
          // 4 FAQ teratas sesuai urutan, sekaligus ambil total semua FAQ
          api.getAdminFaqs({ per_page: 4 }),
          // Hanya butuh angka total FAQ aktif
          api.getAdminFaqs({ is_active: 1, per_page: 1 }),
        ]);

        setFaqs(latest.data?.data || []);
        setTotalFaqs(latest.data?.total ?? 0);
        setActiveFaqs(active.data?.total ?? 0);
      } catch {
        // Fallback ke endpoint publik /faqs bila login sebagai staf/konselor non-admin (403)
        try {
          const pub = await api.getFaqs();
          const list = (pub.data || []).map((f) => ({
            ...f,
            is_active: f.is_active ?? true,
          }));
          setFaqs(list.slice(0, 4));
          setTotalFaqs(list.length);
          setActiveFaqs(list.length);
        } catch {
          setFaqsError(true);
        }
      } finally {
        setFaqsLoading(false);
      }
    };

    fetchFaqOverview();
  }, []);

  // [PBI-16 READ + UPDATE] Statistik mood; days: 7/30/0(semua) atau -1 (rentang tanggal kustom)
  const fmtDate = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const loadMoodStats = async (
    days: number = moodDaysRange,
    customStart = moodStart,
    customEnd = moodEnd,
  ) => {
    setMoodLoading(true);
    setMoodRangeError(null);
    try {
      const params: { start_date?: string; end_date?: string } = {};
      if (days === -1) {
        // [PBI-16 UPDATE] rentang waktu kustom
        if (!customStart || !customEnd) {
          setMoodRangeError("Isi tanggal mulai dan tanggal akhir.");
          setMoodLoading(false);
          return;
        }
        if (customEnd < customStart) {
          setMoodRangeError("Tanggal akhir tidak boleh sebelum tanggal mulai.");
          setMoodLoading(false);
          return;
        }
        params.start_date = customStart;
        params.end_date = customEnd;
      } else if (days > 0) {
        const start = new Date();
        start.setDate(start.getDate() - days);
        params.start_date = fmtDate(start);
        params.end_date = fmtDate(new Date());
      }
      const data = await api.getMoodStats(params);
      setMoodStats(data);
    } catch {
      setMoodStats(null);
    } finally {
      setMoodLoading(false);
    }
  };

  // PBI-01: ringkasan statistik; gagal memuat tidak mengganggu tabel laporan
  const loadSummary = async () => {
    try {
      setSummary(await api.getReportSummary());
    } catch {
      setSummary(null);
    }
  };

  const loadReports = async (
    query = searchQuery,
    status = filterStatus,
    sourceFilter = filterSource,
    severityFilter = filterSeverity,
    page = 1, // setiap perubahan filter/pencarian kembali ke halaman 1
    sort = sortOrder,
    fromDate = dateFrom,
    toDate = dateTo,
  ) => {
    if (fromDate && toDate && toDate < fromDate) {
      setDateRangeError('Tanggal akhir tidak boleh sebelum tanggal mulai.');
      return;
    }
    setDateRangeError(null);
    setLoading(true);
    try {
      const params: DashboardReportFilters = {};
      if (status !== "all") params.status = status;
      if (query.trim()) params.search = query.trim();
      // PBI-01: filter kanal pelaporan & urgensi
      if (sourceFilter !== "all") params.source = sourceFilter;
      if (severityFilter !== "all") params.severity = severityFilter;
      if (page > 1) params.page = page;
      if (sort !== 'latest') params.sort = sort;
      const res = await api.getDashboardReports(params);
      setReports(res.data || []);
      setReportPage(res.current_page || 1);
      setReportMeta({
        currentPage: res.current_page || 1,
        lastPage: res.last_page || 1,
        total: res.total ?? (res.data || []).length,
      });
    } catch {
      // If error (or backend not yet seeded/migrated), empty list
      setReports([]);
      setReportMeta({ currentPage: 1, lastPage: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  };

  // PBI-01: ekspor CSV mengikuti filter aktif (tanpa halaman)
  const handleExportCsv = async () => {
    if (dateFrom && dateTo && dateTo < dateFrom) {
      setExportError('Rentang tanggal tidak valid.');
      return;
    }
    setExporting(true);
    setExportError(null);
    try {
      const params: Omit<DashboardReportFilters, 'page'> = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (filterSource !== 'all') params.source = filterSource;
      if (filterSeverity !== 'all') params.severity = filterSeverity;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      if (sortOrder !== 'latest') params.sort = sortOrder;
      const blob = await api.exportReportsCsv(params);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `laporan-youthheal-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setExportError('Gagal mengekspor laporan. Coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const loadArticles = async () => {
    setArticlesLoading(true);
    setArticlesError(false);
    try {
      const res = await api.getArticles();
      setArticles(res.data || []);
      setTotalArticles(res.total || 0);
    } catch {
      setArticlesError(true);
    } finally {
      setArticlesLoading(false);
    }
  };

  // Debounced search (400ms)
  const debouncedSearch = useDebounce((q: string) => {
    loadReports(q, filterStatus, filterSource, filterSeverity);
  }, 400);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    debouncedSearch(e.target.value);
  };

  const handleStatusFilter = (status: string) => {
    setFilterStatus(status);
    loadReports(searchQuery, status, filterSource, filterSeverity);
  };

  const goToReportPage = (page: number) => {
    if (
      page < 1 ||
      page > reportMeta.lastPage ||
      page === reportMeta.currentPage
    )
      return;
    loadReports(searchQuery, filterStatus, filterSource, filterSeverity, page);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem("youtheal_token");
    localStorage.removeItem("youtheal_user");
    router.push("/login");
  };

  // PBI-03: buka modal lalu muat detail lengkap (riwayat tanggapan & memo internal)
  const [detailLoading, setDetailLoading] = useState(false);
  // PBI-03: true = memo rujukan internal untuk sesama konselor
  const [replyInternal, setReplyInternal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const refreshReportDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const res = await api.getReportDetail(id);
      setSelectedReport((current) =>
        current && current.id === id ? res.data : current,
      );
    } catch {
      // tetap tampilkan data ringkas dari tabel
    } finally {
      setDetailLoading(false);
    }
  };

  // PBI-02: penampil bukti aman (blob dari endpoint terautentikasi)
  const [evidenceUrl, setEvidenceUrl] = useState<string | null>(null);
  const [evidenceType, setEvidenceType] = useState<string>("");
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);

  const resetEvidence = () => {
    setEvidenceUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setEvidenceType("");
    setEvidenceError(null);
  };

  const loadEvidence = async (id: number) => {
    setEvidenceLoading(true);
    setEvidenceError(null);
    try {
      const blob = await api.getReportEvidence(id);
      resetEvidence();
      setEvidenceType(blob.type);
      setEvidenceUrl(URL.createObjectURL(blob));
    } catch {
      setEvidenceError(
        "Bukti tidak dapat dimuat atau Anda tidak memiliki akses.",
      );
    } finally {
      setEvidenceLoading(false);
    }
  };

  const closeReport = () => {
    resetEvidence();
    setSelectedReport(null);
  };

  const openReport = (report: DashboardReport) => {
    resetEvidence();
    setSelectedReport(report);
    setActionSuccess(null);
    setActionError(null);
    refreshReportDetail(report.id);
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedReport) return;
    setUpdatingStatus(true);
    setActionError(null);
    try {
      await api.updateReportStatus(selectedReport.id, newStatus);
      setActionSuccess(`Status berhasil diperbarui menjadi ${newStatus}`);
      setSelectedReport({
        ...selectedReport,
        status: newStatus as DashboardReport["status"],
      });
      loadReports(
        searchQuery,
        filterStatus,
        filterSource,
        filterSeverity,
        reportPage,
      );
      loadSummary();
      refreshReportDetail(selectedReport.id);
    } catch (err) {
      setActionError(`Gagal memperbarui status: ${extractApiError(err)}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !replyMessage.trim()) return;
    setReplyLoading(true);
    setActionError(null);
    try {
      await api.respondToReport(
        selectedReport.id,
        replyMessage.trim(),
        replyInternal,
      );
      setActionSuccess(
        replyInternal
          ? "Memo rujukan internal tersimpan (tidak terlihat oleh pelapor)."
          : "Tanggapan berhasil dikirim dan dapat dilihat oleh pelapor.",
      );
      setReplyMessage("");
      loadReports(
        searchQuery,
        filterStatus,
        filterSource,
        filterSeverity,
        reportPage,
      );
      loadSummary();
      refreshReportDetail(selectedReport.id);
    } catch (err) {
      setActionError(`Gagal mengirim catatan: ${extractApiError(err)}`);
    } finally {
      setReplyLoading(false);
    }
  };

  const getStatusBadge = (status: DashboardReport["status"]) => {
    switch (status) {
      case "Pending":
        return <span className="badge badge-pending">Pending</span>;
      case "Investigating":
        return <span className="badge badge-investigating">Investigating</span>;
      case "Ditanggapi":
        return <span className="badge badge-ditanggapi">Ditanggapi</span>;
      default:
        return <span className="badge badge-neutral">{status}</span>;
    }
  };

  return (
    <div className="container" style={{ padding: "7rem 1.5rem 5rem" }}>
      {/* Top Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          gap: "1rem",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "1.25rem",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
            Portal Konselor BK
          </h1>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Masuk sebagai:{" "}
            <strong>{user?.name || user?.email || "Staf Konseling"}</strong> (
            {user?.role || "Staff"})
          </p>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/dashboard/hasil-kuis"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            <ActivityIcon size={15} />
            Statistik Kuis
          </Link>
          <Link
            href="/dashboard/rekomendasi-kuis"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            <MessageSquareIcon size={15} />
            Pesan Rekomendasi
          </Link>
          <Link
            href="/dashboard/soal-kuis"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            <FileTextIcon size={15} />
            Kelola Soal Kuis
          </Link>
          {/* [PBI-16 CREATE] Akses ke form tambah opsi mood bagi admin/staff */}
          <Link
            href="/dashboard/mood"
            className="btn btn-secondary"
            style={{
              fontSize: "0.825rem",
              padding: "0.5rem 0.9rem",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
            }}
          >
            <span>😊</span> Kelola Opsi Mood
          </Link>
          {/* PBI-10: Kelola Artikel */}
          <Link
            href="/dashboard/artikel"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            Kelola Artikel
          </Link>
          {/* PBI-12: Kelola FAQ */}
          <Link
            href="/dashboard/faq"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            FAQ
          </Link>
          {/* PBI-11: Manajemen Tag Artikel dan FAQ */}
          <Link
            href="/dashboard/tag-artikel-faq"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            Kelola Tag
          </Link>
          {/* PBI-07/08/09: Manajemen akun, role & hak akses, riwayat aktivitas */}
          <Link
            href="/dashboard/accounts"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            Manajemen Akun
          </Link>
          <Link
            href="/dashboard/institutions"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            Institusi Mitra
          </Link>
          <Link
            href="/dashboard/roles"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            Role &amp; Hak Akses
          </Link>
          <Link
            href="/dashboard/activity-logs"
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            Riwayat Aktivitas
          </Link>
          {/* [PBI-17] Akses catatan / rekam hasil konseling */}
          <Link
            href="/dashboard/catatan-konseling"
            className="btn btn-secondary"
            style={{ fontSize: '0.825rem', padding: '0.5rem 0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <LockIcon size={15} aria-hidden="true" />
            Catatan Konseling
          </Link>
          {/* [PBI-18] Akses daftar & status jadwal booking konseling */}
          <Link
            href="/dashboard/jadwal-konseling"
            className="btn btn-secondary"
            style={{ fontSize: '0.825rem', padding: '0.5rem 0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <CalendarIcon size={15} aria-hidden="true" />
            Jadwal Konseling
          </Link>
          <button
            onClick={handleLogout}
            className="btn btn-secondary"
            style={{ fontSize: "0.825rem", padding: "0.5rem 0.9rem" }}
          >
            <LogOutIcon size={15} />
            Keluar
          </button>
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div
        style={{
          display: "flex",
          gap: "0.6rem",
          marginBottom: "1.75rem",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("reports")}
          className={`btn ${activeTab === "reports" ? "btn-primary" : "btn-secondary"}`}
          style={{ padding: "0.55rem 1.05rem", fontSize: "0.85rem" }}
        >
          <FileTextIcon size={16} />
          Laporan Siswa
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('testimonials')}
          className={`btn ${activeTab === 'testimonials' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ padding: '0.55rem 1.05rem', fontSize: '0.85rem' }}
        >
          <HeartHandshakeIcon size={16} />
          Cerita Pemulihan
        </button>
        {user?.role === "admin" && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab("announcements")}
              className={`btn ${activeTab === "announcements" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "0.55rem 1.05rem", fontSize: "0.85rem" }}
            >
              <MegaphoneIcon size={16} />
              Pengumuman &amp; Mitra
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("static-pages")}
              className={`btn ${activeTab === "static-pages" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "0.55rem 1.05rem", fontSize: "0.85rem" }}
            >
              <FileTextIcon size={16} />
              Halaman Statis
            </button>
          </>
        )}
      </div>

      {activeTab === "announcements" && user?.role === "admin" ? (
        <AnnouncementManager />
      ) : activeTab === "static-pages" && user?.role === "admin" ? (
        <StaticPageManager />
      ) : activeTab === 'testimonials' ? (
        <TestimonialManager />
      ) : (
        <>
          {/* [PBI-16 READ] Widget Statistik Agregat Kondisi Emosional Siswa (Mood Tracker) */}
          <div
            style={{
              padding: "1.5rem",
              marginBottom: "2.5rem",
              background: "#ffffff",
              borderRadius: "var(--radius)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                marginBottom: "1.25rem",
                borderBottom: "1px solid var(--border)",
                paddingBottom: "1rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: "12px",
                    background: "var(--primary-subtle)",
                    color: "var(--primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ActivityIcon size={22} />
                </div>
                <div>
                  <h2
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: 800,
                      margin: 0,
                      color: "var(--text)",
                    }}
                  >
                    Pemantauan Kondisi Emosional Siswa (Mood Tracker)
                  </h2>
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.8rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    Statistik agregat akumulasi klik mood anonim siswa dari
                    beranda
                  </p>
                </div>
              </div>

              {/* Filter Rentang Waktu (PBI-16 Update/Filter) */}
              <div
                style={{
                  display: "flex",
                  gap: "0.35rem",
                  alignItems: "center",
                  background: "var(--bg-elevated)",
                  padding: "0.25rem 0.4rem",
                  borderRadius: "10px",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: "var(--text-dim)",
                    margin: "0 0.35rem",
                  }}
                >
                  Rentang:
                </span>
                {[
                  { label: "7 Hari", value: 7 },
                  { label: "30 Hari", value: 30 },
                  { label: "Semua", value: 0 },
                ].map((rng) => (
                  <button
                    key={rng.value}
                    type="button"
                    onClick={() => {
                      setMoodDaysRange(rng.value);
                      loadMoodStats(rng.value);
                    }}
                    className={`btn ${moodDaysRange === rng.value ? "btn-primary" : "btn-secondary"}`}
                    style={{
                      fontSize: "0.75rem",
                      padding: "0.3rem 0.65rem",
                      borderRadius: "8px",
                      border: "none",
                    }}
                  >
                    {rng.label}
                  </button>
                ))}
              </div>
            </div>

            {/* [PBI-16 UPDATE] Rentang tanggal kustom untuk grafik */}
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                alignItems: "center",
                flexWrap: "wrap",
                marginBottom: "1rem",
                fontSize: "0.8rem",
              }}
            >
              <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>
                Kustom:
              </span>
              <input
                type="date"
                className="form-input"
                value={moodStart}
                max={moodEnd || undefined}
                onChange={(e) => setMoodStart(e.target.value)}
                style={{
                  width: "auto",
                  fontSize: "0.8rem",
                  padding: "0.3rem 0.5rem",
                }}
              />
              <span>s/d</span>
              <input
                type="date"
                className="form-input"
                value={moodEnd}
                min={moodStart || undefined}
                onChange={(e) => setMoodEnd(e.target.value)}
                style={{
                  width: "auto",
                  fontSize: "0.8rem",
                  padding: "0.3rem 0.5rem",
                }}
              />
              <button
                type="button"
                className={`btn ${moodDaysRange === -1 ? "btn-primary" : "btn-secondary"}`}
                onClick={() => {
                  setMoodDaysRange(-1);
                  loadMoodStats(-1, moodStart, moodEnd);
                }}
                style={{ fontSize: "0.75rem", padding: "0.3rem 0.75rem" }}
              >
                Terapkan
              </button>
              {moodRangeError && (
                <span style={{ color: "var(--danger)", fontWeight: 600 }}>
                  {moodRangeError}
                </span>
              )}
            </div>

            {moodLoading ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "var(--text-muted)",
                  fontSize: "0.85rem",
                }}
              >
                Memuat statistik grafik mood...
              </div>
            ) : !moodStats || moodStats.total === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem 1rem",
                  background: "var(--bg-elevated)",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <div style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
                  📊
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.9rem",
                    fontWeight: 700,
                    color: "var(--text)",
                  }}
                >
                  Belum ada data refleksi mood siswa pada rentang waktu ini
                </p>
                <p
                  style={{
                    margin: "0.35rem 0 0",
                    fontSize: "0.8rem",
                    color: "var(--text-muted)",
                  }}
                >
                  Klik tombol mood di beranda (misal: Sedih, Cemas, atau Baik)
                  untuk mencatat data awal.
                </p>
              </div>
            ) : (
              <div>
                {/* KPI Summary Cards */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "1rem",
                    marginBottom: "1.5rem",
                  }}
                >
                  <div
                    style={{
                      background: "var(--primary-subtle)",
                      border: "1px solid var(--primary-border)",
                      padding: "1rem 1.25rem",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: "var(--primary)",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Total Refleksi Siswa
                    </div>
                    <div
                      style={{
                        fontSize: "1.75rem",
                        fontWeight: 800,
                        color: "var(--primary)",
                        marginTop: "0.2rem",
                      }}
                    >
                      {moodStats.total}{" "}
                      <span
                        style={{
                          fontSize: "0.85rem",
                          fontWeight: 600,
                          color: "var(--text-muted)",
                        }}
                      >
                        klik tercatat
                      </span>
                    </div>
                  </div>

                  {moodStats.summary.length > 0 && (
                    <div
                      style={{
                        background: "var(--bg-elevated)",
                        border: "1px solid var(--border)",
                        padding: "1rem 1.25rem",
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Emosi Paling Sering Dirasakan
                      </div>
                      <div
                        style={{
                          fontSize: "1.35rem",
                          fontWeight: 800,
                          color: "var(--text)",
                          marginTop: "0.2rem",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <span>{moodStats.summary[0].emoji}</span>
                        <span>{moodStats.summary[0].label}</span>
                        <span
                          style={{
                            fontSize: "0.825rem",
                            color: "var(--text-dim)",
                            fontWeight: 600,
                          }}
                        >
                          (
                          {Math.round(
                            (moodStats.summary[0].total / moodStats.total) *
                              100,
                          )}
                          %)
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Agregat Bar Charts */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    Grafik Distribusi Agregat:
                  </div>

                  {moodStats.summary.map((item) => {
                    const percentage = Math.round(
                      (item.total / (moodStats.total || 1)) * 100,
                    );
                    return (
                      <div
                        key={item.id}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.35rem",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: "0.875rem",
                            fontWeight: 700,
                          }}
                        >
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.45rem",
                            }}
                          >
                            <span style={{ fontSize: "1.1rem" }}>
                              {item.emoji}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          <span
                            style={{
                              color: "var(--text-muted)",
                              fontSize: "0.825rem",
                              fontFamily: "monospace",
                            }}
                          >
                            <strong style={{ color: "var(--text)" }}>
                              {item.total}
                            </strong>{" "}
                            ({percentage}%)
                          </span>
                        </div>

                        <div
                          style={{
                            width: "100%",
                            height: "14px",
                            background: "var(--bg-elevated)",
                            borderRadius: "9999px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${percentage}%`,
                              height: "100%",
                              background: item.color || "var(--primary)",
                              borderRadius: "9999px",
                              transition:
                                "width 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Filter and Debounced Search Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "1rem",
              marginBottom: "1.5rem",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {[
                { id: "all", label: "Semua Laporan" },
                { id: "Pending", label: "Pending" },
                { id: "Investigating", label: "Investigating" },
                { id: "Ditanggapi", label: "Ditanggapi" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleStatusFilter(item.id)}
                  className={`btn ${filterStatus === item.id ? "btn-primary" : "btn-secondary"}`}
                  style={{ padding: "0.45rem 0.85rem", fontSize: "0.8rem" }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* PBI-01: filter kanal pelaporan & urgensi */}
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <select
                className="form-input"
                aria-label="Filter kanal pelaporan"
                value={filterSource}
                onChange={(e) => {
                  const value = e.target.value as "all" | ReportSource;
                  setFilterSource(value);
                  loadReports(searchQuery, filterStatus, value, filterSeverity);
                }}
                style={{
                  width: "auto",
                  fontSize: "0.8rem",
                  padding: "0.45rem 0.75rem",
                }}
              >
                <option value="all">Semua Kanal</option>
                <option value="public">Publik / Independen</option>
                <option value="school">Sekolah Mitra</option>
              </select>
              <select
                className="form-input"
                aria-label="Filter tingkat urgensi"
                value={filterSeverity}
                onChange={(e) => {
                  setFilterSeverity(e.target.value);
                  loadReports(
                    searchQuery,
                    filterStatus,
                    filterSource,
                    e.target.value,
                  );
                }}
                style={{
                  width: "auto",
                  fontSize: "0.8rem",
                  padding: "0.45rem 0.75rem",
                }}
              >
                <option value="all">Semua Urgensi</option>
                <option value="Ringan">Ringan</option>
                <option value="Sedang">Sedang</option>
                <option value="Parah">Darurat</option>
              </select>
            </div>

            <div style={{ minWidth: "260px" }}>
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Cari kode tiket, pelaku..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  style={{ paddingLeft: "2.25rem", fontSize: "0.85rem" }}
                />
                <SearchIcon
                  size={15}
                  style={{
                    position: "absolute",
                    left: "0.85rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--text-dim)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Reports Table / List */}
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            {loading ? (
              <div
                style={{
                  padding: "3rem",
                  textAlign: "center",
                  color: "var(--text-muted)",
                  fontSize: "0.9rem",
                }}
              >
                Memuat daftar laporan...
              </div>
            ) : reports.length === 0 ? (
              <div
                style={{
                  padding: "3.5rem",
                  textAlign: "center",
                  color: "var(--text-muted)",
                }}
              >
                <FileTextIcon
                  size={32}
                  style={{ color: "var(--text-dim)", marginBottom: "0.75rem" }}
                />
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    color: "var(--text)",
                  }}
                >
                  Tidak ada laporan
                </div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--text-dim)",
                    marginTop: "0.25rem",
                  }}
                >
                  Belum ada data laporan yang sesuai dengan kriteria filter saat
                  ini.
                </div>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    textAlign: "left",
                    fontSize: "0.875rem",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: "var(--bg-elevated)",
                        borderBottom: "1px solid var(--border)",
                      }}
                    >
                      <th
                        style={{
                          padding: "0.85rem 1.25rem",
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                        }}
                      >
                        Kode Tiket
                      </th>
                      <th
                        style={{
                          padding: "0.85rem 1.25rem",
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                        }}
                      >
                        Kanal
                      </th>
                      <th
                        style={{
                          padding: "0.85rem 1.25rem",
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                        }}
                      >
                        Kategori
                      </th>
                      <th
                        style={{
                          padding: "0.85rem 1.25rem",
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                        }}
                      >
                        Urgensi
                      </th>
                      <th
                        style={{
                          padding: "0.85rem 1.25rem",
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                        }}
                      >
                        Status
                      </th>
                      <th
                        style={{
                          padding: "0.85rem 1.25rem",
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                        }}
                      >
                        Tanggal
                      </th>
                      <th
                        style={{
                          padding: "0.85rem 1.25rem",
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                          textAlign: "right",
                        }}
                      >
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((r) => {
                      const catName =
                        typeof r.category === "object"
                          ? r.category.name
                          : r.category;
                      return (
                        <tr
                          key={r.id}
                          style={{ borderBottom: "1px solid var(--border)" }}
                        >
                          <td
                            style={{
                              padding: "1rem 1.25rem",
                              fontFamily: "monospace",
                              fontWeight: 700,
                              color: "var(--primary)",
                            }}
                          >
                            {r.tracking_code}
                          </td>
                          <td style={{ padding: "1rem 1.25rem" }}>
                            {/* PBI-01: kanal pelaporan (routing kasus) */}
                            {r.source === "school" ? (
                              <span
                                className="badge badge-neutral"
                                title="Laporan terafiliasi sekolah mitra"
                              >
                                {r.institution?.name || "Sekolah Mitra"}
                              </span>
                            ) : (
                              <span
                                className="badge badge-neutral"
                                title="Laporan umum/independen"
                              >
                                Publik
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "1rem 1.25rem" }}>{catName}</td>
                          <td style={{ padding: "1rem 1.25rem" }}>
                            <span className="badge badge-neutral">
                              {r.severity === "Parah"
                                ? "Darurat"
                                : r.severity || "Normal"}
                            </span>
                          </td>
                          <td style={{ padding: "1rem 1.25rem" }}>
                            {getStatusBadge(r.status)}
                          </td>
                          <td
                            style={{
                              padding: "1rem 1.25rem",
                              color: "var(--text-muted)",
                              fontSize: "0.8rem",
                            }}
                          >
                            {new Date(r.created_at).toLocaleDateString("id-ID")}
                          </td>
                          <td
                            style={{
                              padding: "1rem 1.25rem",
                              textAlign: "right",
                            }}
                          >
                            <button
                              onClick={() => openReport(r)}
                              className="btn btn-secondary"
                              style={{
                                padding: "0.35rem 0.75rem",
                                fontSize: "0.775rem",
                              }}
                            >
                              Kelola &rarr;
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* PBI-01: kontrol pagination */}
            {!loading && reportMeta.total > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                  padding: "0.85rem 1.25rem",
                  borderTop: "1px solid var(--border)",
                }}
              >
                <span
                  style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}
                >
                  Halaman {reportMeta.currentPage} dari {reportMeta.lastPage} (
                  {reportMeta.total} laporan)
                </span>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: "0.4rem 0.9rem", fontSize: "0.8rem" }}
                    disabled={reportMeta.currentPage <= 1}
                    onClick={() => goToReportPage(reportMeta.currentPage - 1)}
                  >
                    &larr; Sebelumnya
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: "0.4rem 0.9rem", fontSize: "0.8rem" }}
                    disabled={reportMeta.currentPage >= reportMeta.lastPage}
                    onClick={() => goToReportPage(reportMeta.currentPage + 1)}
                  >
                    Berikutnya &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Overview Artikel Edukasi */}
          <div style={{ marginTop: "2.5rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <div>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0 }}>
                  Artikel Edukasi
                </h2>
                {!articlesLoading && !articlesError && (
                  <p
                    style={{
                      color: "var(--text-muted)",
                      fontSize: "0.85rem",
                      margin: 0,
                    }}
                  >
                    Total {totalArticles} artikel
                  </p>
                )}
              </div>

              <Link
                href="/dashboard/artikel"
                className="btn btn-secondary"
                style={{ fontSize: "0.8rem" }}
              >
                Kelola Artikel &rarr;
              </Link>
            </div>

            {articlesLoading || articlesError || articles.length === 0 ? (
              <div
                className="card"
                style={{
                  padding: "2.5rem",
                  textAlign: "center",
                  color: "var(--text-muted)",
                }}
              >
                {articlesLoading
                  ? "Memuat artikel..."
                  : articlesError
                    ? "Gagal memuat artikel."
                    : "Belum ada artikel edukasi."}
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                  gap: "1rem",
                }}
              >
                {articles.map((article) => (
                  <div
                    key={article.id}
                    className="card"
                    style={{ padding: "1.25rem" }}
                  >
                    <FileTextIcon
                      size={20}
                      style={{ color: "var(--primary)" }}
                    />
                    <h3
                      style={{
                        fontSize: "0.95rem",
                        fontWeight: 700,
                        margin: "0.5rem 0",
                      }}
                    >
                      {article.title}
                    </h3>
                    <p
                      style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}
                    >
                      {article.excerpt}
                    </p>
                    <span
                      style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}
                    >
                      {new Date(article.created_at).toLocaleDateString("id-ID")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Overview FAQ */}
          <div style={{ marginTop: "2.5rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <div>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0 }}>
                  FAQ
                </h2>
                {!faqsLoading && !faqsError && (
                  <p
                    style={{
                      color: "var(--text-muted)",
                      fontSize: "0.85rem",
                      margin: 0,
                    }}
                  >
                    Total {totalFaqs} FAQ &middot; {activeFaqs} aktif &middot;{" "}
                    {Math.max(0, totalFaqs - activeFaqs)} nonaktif
                  </p>
                )}
              </div>

              <Link
                href="/dashboard/faq"
                className="btn btn-secondary"
                style={{ fontSize: "0.8rem" }}
              >
                Kelola FAQ &rarr;
              </Link>
            </div>

            {faqsLoading || faqsError || faqs.length === 0 ? (
              <div
                className="card"
                style={{
                  padding: "2.5rem",
                  textAlign: "center",
                  color: "var(--text-muted)",
                }}
              >
                {faqsLoading
                  ? "Memuat FAQ..."
                  : faqsError
                    ? "Gagal memuat FAQ."
                    : "Belum ada FAQ."}
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                  gap: "1rem",
                }}
              >
                {faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="card"
                    style={{
                      padding: "1.25rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.5rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <FileTextIcon
                        size={20}
                        style={{ color: "var(--primary)" }}
                      />
                      <span
                        style={{
                          padding: "0.2rem 0.6rem",
                          borderRadius: "999px",
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          background: faq.is_active
                            ? "var(--success-subtle)"
                            : "var(--bg-elevated)",
                          color: faq.is_active
                            ? "var(--success)"
                            : "var(--text-muted)",
                        }}
                      >
                        {faq.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>

                    <h3
                      style={{
                        fontSize: "0.95rem",
                        fontWeight: 700,
                        margin: 0,
                      }}
                    >
                      {faq.question}
                    </h3>

                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "var(--text-muted)",
                        margin: 0,
                        display: "-webkit-box",
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {faq.answer}
                    </p>

                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-dim)",
                        marginTop: "auto",
                      }}
                    >
                      {faq.tags && faq.tags.length > 0
                        ? faq.tags.map((tag) => tag.name).join(", ")
                        : "Tanpa tag"}{" "}
                      &middot; #
                      {faq.sort_order}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Detail & Response Modal */}
          {selectedReport && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0, 0, 0, 0.4)",
                backdropFilter: "blur(4px)",
                zIndex: 1000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "1.5rem",
              }}
              onClick={closeReport}
            >
              <div
                className="card"
                style={{
                  maxWidth: "640px",
                  width: "100%",
                  maxHeight: "90vh",
                  overflowY: "auto",
                  padding: "2rem",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid var(--border)",
                    paddingBottom: "1rem",
                    marginBottom: "1.25rem",
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-dim)",
                        fontWeight: 600,
                      }}
                    >
                      RINCIAN LAPORAN
                    </span>
                    <h3
                      style={{
                        fontSize: "1.25rem",
                        fontWeight: 800,
                        margin: 0,
                        fontFamily: "monospace",
                        color: "var(--primary)",
                      }}
                    >
                      {selectedReport.tracking_code}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={closeReport}
                    className="btn btn-secondary"
                    style={{ padding: "0.35rem 0.65rem", fontSize: "0.75rem" }}
                  >
                    ✕ Tutup
                  </button>
                </div>

                {actionSuccess && (
                  <div
                    style={{
                      background: "var(--success-subtle)",
                      border: "1px solid #bbf7d0",
                      color: "var(--success)",
                      padding: "0.75rem 1rem",
                      borderRadius: "var(--radius-sm)",
                      marginBottom: "1.25rem",
                      fontSize: "0.85rem",
                    }}
                  >
                    {actionSuccess}
                  </div>
                )}
                {actionError && (
                  <div
                    role="alert"
                    style={{
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      color: "var(--danger)",
                      padding: "0.75rem 1rem",
                      borderRadius: "var(--radius-sm)",
                      marginBottom: "1.25rem",
                      fontSize: "0.85rem",
                    }}
                  >
                    {actionError}
                  </div>
                )}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, 1fr)",
                    gap: "0.85rem",
                    marginBottom: "1.25rem",
                    background: "var(--bg-elevated)",
                    padding: "1rem",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "0.85rem",
                  }}
                >
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>
                      Kategori:
                    </span>{" "}
                    <strong>
                      {typeof selectedReport.category === "object"
                        ? selectedReport.category.name
                        : selectedReport.category}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>
                      Status Saat Ini:
                    </span>{" "}
                    {getStatusBadge(selectedReport.status)}
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>
                      Pelaku Terduga:
                    </span>{" "}
                    <strong>{selectedReport.perpetrator_name || "-"}</strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Lokasi:</span>{" "}
                    <strong>{selectedReport.incident_location || "-"}</strong>
                  </div>
                  {/* PBI-03: tag routing kasus & urgensi */}
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Kanal:</span>{" "}
                    <strong>
                      {selectedReport.source === "school"
                        ? `Sekolah Mitra — ${selectedReport.institution?.name || "-"}`
                        : "Publik / Independen"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Urgensi:</span>{" "}
                    <strong>
                      {selectedReport.severity === "Parah"
                        ? "Darurat"
                        : selectedReport.severity || "-"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>
                      Tanggal Kejadian:
                    </span>{" "}
                    <strong>
                      {selectedReport.incident_date
                        ? new Date(
                            selectedReport.incident_date,
                          ).toLocaleDateString("id-ID")
                        : "-"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>
                      Dilaporkan:
                    </span>{" "}
                    <strong>
                      {new Date(selectedReport.created_at).toLocaleString(
                        "id-ID",
                      )}
                    </strong>
                  </div>
                </div>

                <div style={{ marginBottom: "1.5rem" }}>
                  <div
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      marginBottom: "0.4rem",
                      textTransform: "uppercase",
                    }}
                  >
                    Kronologi Laporan:
                  </div>
                  <div
                    style={{
                      padding: "1rem",
                      background: "#ffffff",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-sm)",
                      fontSize: "0.875rem",
                      lineHeight: 1.7,
                    }}
                  >
                    {selectedReport.description}
                  </div>
                </div>

                {/* PBI-02: Lampiran bukti (diambil lewat endpoint terautentikasi) */}
                {selectedReport.photo_path && (
                  <div style={{ marginBottom: "1.5rem" }}>
                    <div
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        color: "var(--text-muted)",
                        marginBottom: "0.4rem",
                        textTransform: "uppercase",
                      }}
                    >
                      Lampiran Bukti:
                    </div>
                    {!evidenceUrl ? (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={evidenceLoading}
                        onClick={() => loadEvidence(selectedReport.id)}
                        style={{
                          fontSize: "0.8rem",
                          padding: "0.45rem 0.85rem",
                        }}
                      >
                        {evidenceLoading ? "Memuat bukti..." : "Lihat Bukti"}
                      </button>
                    ) : evidenceType === "application/pdf" ? (
                      <a
                        href={evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                        style={{ fontSize: "0.8rem" }}
                      >
                        Buka dokumen PDF bukti
                      </a>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- blob URL privat
                      <img
                        src={evidenceUrl}
                        alt="Bukti lampiran laporan"
                        style={{
                          maxWidth: "100%",
                          maxHeight: 360,
                          borderRadius: "var(--radius-sm)",
                          border: "1px solid var(--border)",
                          objectFit: "contain",
                        }}
                      />
                    )}
                    {evidenceError && (
                      <p
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--danger)",
                          marginTop: "0.4rem",
                        }}
                      >
                        {evidenceError}
                      </p>
                    )}
                  </div>
                )}

                {/* PBI-03: Riwayat tanggapan & memo rujukan internal */}
                <div style={{ marginBottom: "1.5rem" }}>
                  <div
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      marginBottom: "0.4rem",
                      textTransform: "uppercase",
                    }}
                  >
                    Riwayat Tindak Lanjut:
                  </div>
                  {detailLoading && !selectedReport.responses ? (
                    <div
                      style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}
                    >
                      Memuat riwayat...
                    </div>
                  ) : !selectedReport.responses ||
                    selectedReport.responses.length === 0 ? (
                    <div
                      style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}
                    >
                      Belum ada tanggapan atau memo.
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.6rem",
                      }}
                    >
                      {selectedReport.responses.map((resp) => (
                        <div
                          key={resp.id}
                          style={{
                            padding: "0.75rem 1rem",
                            borderRadius: "var(--radius-sm)",
                            border: "1px solid var(--border)",
                            borderLeft: `4px solid ${resp.is_internal ? "#f59e0b" : "var(--primary)"}`,
                            background: resp.is_internal
                              ? "#fffbeb"
                              : "#ffffff",
                            fontSize: "0.85rem",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: "0.5rem",
                              fontSize: "0.75rem",
                              color: "var(--text-muted)",
                              marginBottom: "0.3rem",
                            }}
                          >
                            <span>
                              <strong>{resp.user?.name || "Konselor"}</strong>
                              {resp.is_internal
                                ? " · Memo internal (tidak terlihat pelapor)"
                                : " · Tanggapan ke pelapor"}
                            </span>
                            <span>
                              {new Date(resp.created_at).toLocaleString(
                                "id-ID",
                              )}
                            </span>
                          </div>
                          <div
                            style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}
                          >
                            {resp.message}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Change Status Action */}
                <div
                  style={{
                    marginBottom: "1.5rem",
                    borderTop: "1px solid var(--border)",
                    paddingTop: "1.25rem",
                  }}
                >
                  <label className="form-label">
                    Ubah Status Tindak Lanjut
                  </label>
                  <div
                    style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}
                  >
                    {["Pending", "Investigating", "Ditanggapi"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={
                          updatingStatus || selectedReport.status === st
                        }
                        onClick={() => handleUpdateStatus(st)}
                        className={`btn ${selectedReport.status === st ? "btn-primary" : "btn-secondary"}`}
                        style={{
                          fontSize: "0.8rem",
                          padding: "0.45rem 0.85rem",
                        }}
                      >
                        Set {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Counselor Response Form */}
                <form
                  onSubmit={handleSendResponse}
                  style={{
                    borderTop: "1px solid var(--border)",
                    paddingTop: "1.25rem",
                  }}
                >
                  <label className="form-label">
                    {replyInternal
                      ? "Tulis Memo Rujukan Internal"
                      : "Tulis Catatan / Tindak Lanjut untuk Pelapor"}
                  </label>
                  {/* PBI-03: pilih tujuan catatan */}
                  <div
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      marginBottom: "0.6rem",
                      flexWrap: "wrap",
                    }}
                  >
                    {[
                      { internal: false, label: "Tanggapan ke pelapor" },
                      { internal: true, label: "Memo internal konselor" },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setReplyInternal(opt.internal)}
                        className={`btn ${replyInternal === opt.internal ? "btn-primary" : "btn-secondary"}`}
                        style={{
                          fontSize: "0.75rem",
                          padding: "0.35rem 0.75rem",
                        }}
                        aria-pressed={replyInternal === opt.internal}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    placeholder={
                      replyInternal
                        ? "Contoh: Rujuk ke psikolog mitra, koordinasi dengan wali kelas 11B..."
                        : "Tuliskan rekomendasi atau langkah perlindungan yang diambil oleh tim BK..."
                    }
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    required
                    style={{ fontSize: "0.85rem", marginBottom: "0.75rem" }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={replyLoading || !replyMessage.trim()}
                    style={{ fontSize: "0.825rem" }}
                  >
                    {replyLoading
                      ? "Mengirim..."
                      : replyInternal
                        ? "Simpan Memo Internal"
                        : "Kirim Catatan Konselor"}
                  </button>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
