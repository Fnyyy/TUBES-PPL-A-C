'use client';

// PBI-18: Manajemen Jadwal / Booking Konseling (CRU Lengkap — Staf / Guru BK)
// [PBI-18 READ Staff]   Staf melihat seluruh daftar booking, ringkasan status, pencarian, filter tanggal, & detail
// [PBI-18 UPDATE Staff] Staf merespons dengan mengonfirmasi, reschedule jadwal, menandai Selesai, atau membatalkan

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, BookingCounts, BookingStatus, CounselingBooking } from '@/lib/api';
import { useDebounce } from '@/lib/debounce';
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  MessageSquareIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersIcon,
} from '@/components/Icons';

const STATUS_TABS: { id: 'all' | BookingStatus; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'Menunggu', label: 'Menunggu' },
  { id: 'Dikonfirmasi', label: 'Dikonfirmasi' },
  { id: 'Selesai', label: 'Selesai' },
  { id: 'Dibatalkan', label: 'Dibatalkan' },
];

const DEFAULT_SLOTS = [
  '08:00 - 09:00 WIB',
  '10:00 - 11:00 WIB',
  '13:00 - 14:00 WIB',
  '15:00 - 16:00 WIB',
  '19:30 - 20:30 WIB',
];

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const fmtDate = (s: string) =>
  new Date(s.includes('T') || s.includes(' ') ? s.replace(' ', 'T') : `${s}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const getStatusStyle = (status: BookingStatus) => {
  switch (status) {
    case 'Menunggu':
      return { bg: '#fffbeb', color: '#b45309', border: '#fde68a' };
    case 'Dikonfirmasi':
      return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
    case 'Selesai':
      return { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
    case 'Dibatalkan':
      return { bg: '#fff1f2', color: '#be123c', border: '#fecdd3' };
  }
};

const cardStyle = {
  background: '#ffffff',
  border: '1px solid rgba(226, 232, 240, 0.9)',
  borderRadius: '20px',
  padding: '1.5rem',
  boxShadow: 'var(--shadow-sm)',
} as const;

export default function AdminBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<CounselingBooking[]>([]);
  const [counts, setCounts] = useState<BookingCounts>({
    all: 0,
    Menunggu: 0,
    Dikonfirmasi: 0,
    Selesai: 0,
    Dibatalkan: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [search, setSearch] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [lastPage, setLastPage] = useState<number>(1);
  const [selected, setSelected] = useState<CounselingBooking | null>(null);

  // [PBI-18 UPDATE Staff] Form konfirmasi / reschedule / selesai / batalkan
  const [timeSlots, setTimeSlots] = useState<string[]>(DEFAULT_SLOTS);
  const [responseStatus, setResponseStatus] = useState<'Dikonfirmasi' | 'Selesai' | 'Dibatalkan'>('Dikonfirmasi');
  const [confirmedDate, setConfirmedDate] = useState<string>('');
  const [confirmedSlot, setConfirmedSlot] = useState<string>(DEFAULT_SLOTS[0]);
  const [staffNotes, setStaffNotes] = useState<string>('');
  const [savingResponse, setSavingResponse] = useState<boolean>(false);
  const [responseFeedback, setResponseFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const detailHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) {
      router.push('/login');
      return;
    }
    api
      .getBookingMeta()
      .then((res) => {
        if (res.time_slots?.length) setTimeSlots(res.time_slots);
      })
      .catch(() => {
        // Fallback memakai slot default
      });
    loadBookings(1, 'all', '', '');
  }, []);

  // [PBI-18 READ Staff]
  const loadBookings = async (
    p = page,
    st: 'all' | BookingStatus = statusFilter,
    q = search,
    d = dateFilter
  ) => {
    setLoading(true);
    setError(null);
    try {
      const params: { status?: string; search?: string; date?: string; page?: string } = {
        page: String(p),
      };
      if (st !== 'all') params.status = st;
      if (q.trim()) params.search = q.trim();
      if (d) params.date = d;

      const res = await api.getAdminBookings(params);
      setBookings(res.data || []);
      setPage(res.current_page || 1);
      setLastPage(res.last_page || 1);
      if (res.counts) setCounts(res.counts);
    } catch (err: unknown) {
      const e = err as { status?: number; data?: { message?: string } };
      if (e?.status === 401) {
        router.push('/login');
        return;
      }
      setError(e?.data?.message || 'Gagal memuat daftar jadwal konseling.');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const debouncedSearch = useDebounce((q: string) => {
    loadBookings(1, statusFilter, q, dateFilter);
  }, 400);

  const selectBooking = (b: CounselingBooking) => {
    setSelected(b);
    setResponseStatus(b.status === 'Dikonfirmasi' ? 'Selesai' : 'Dikonfirmasi');
    setConfirmedDate(b.confirmed_date || b.requested_date);
    setConfirmedSlot(b.confirmed_slot || b.requested_slot || timeSlots[0]);
    setStaffNotes(b.staff_notes || '');
    setResponseFeedback(null);
    setTimeout(() => detailHeadingRef.current?.focus(), 0);
  };

  // [PBI-18 UPDATE Staff] Simpan konfirmasi / reschedule / tandai Selesai / batalkan
  const handleStaffResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    setSavingResponse(true);
    setResponseFeedback(null);
    try {
      const res = await api.adminUpdateBooking(selected.id, {
        status: responseStatus,
        confirmed_date: responseStatus === 'Dikonfirmasi' ? confirmedDate : null,
        confirmed_slot: responseStatus === 'Dikonfirmasi' ? confirmedSlot : null,
        staff_notes: staffNotes.trim() || null,
      });

      setSelected(res.booking);
      setResponseFeedback({ type: 'success', text: res.message });
      await loadBookings(page, statusFilter, search, dateFilter);
    } catch (err: unknown) {
      const e2 = err as { data?: { message?: string; errors?: Record<string, string[]> } };
      const msg = e2?.data?.errors
        ? Object.values(e2.data.errors).flat().join(' ')
        : e2?.data?.message || 'Gagal memperbarui status booking.';
      setResponseFeedback({ type: 'error', text: msg });
    } finally {
      setSavingResponse(false);
    }
  };

  const isRescheduleSelected =
    Boolean(selected) &&
    responseStatus === 'Dikonfirmasi' &&
    (confirmedDate !== selected?.requested_date || confirmedSlot !== selected?.requested_slot);

  const kpiCards: { label: string; key: keyof BookingCounts; accent: string; bg: string }[] = [
    { label: 'Total Booking', key: 'all', accent: 'var(--primary)', bg: 'var(--primary-subtle)' },
    { label: 'Menunggu', key: 'Menunggu', accent: '#b45309', bg: '#fffbeb' },
    { label: 'Dikonfirmasi', key: 'Dikonfirmasi', accent: '#1d4ed8', bg: '#eff6ff' },
    { label: 'Selesai', key: 'Selesai', accent: '#047857', bg: '#ecfdf5' },
    { label: 'Dibatalkan', key: 'Dibatalkan', accent: '#be123c', bg: '#fff1f2' },
  ];

  return (
    <main className="container" style={{ padding: '7rem 1.5rem 5rem', maxWidth: '1160px' }}>
      <nav aria-label="Breadcrumb" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '0.25rem 0',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <ArrowLeftIcon size={16} aria-hidden="true" />
          Kembali ke Portal Konselor BK
        </button>
      </nav>

      <header style={{ marginBottom: '1.75rem', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border)' }}>
        <div className="tech-badge tech-badge-navy" style={{ marginBottom: '0.6rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <CalendarIcon size={13} aria-hidden="true" />
          <span>MANAJEMEN JADWAL // BOOKING KONSELING</span>
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text)', letterSpacing: '-0.02em' }}>
          Daftar &amp; Status Jadwal Konseling
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.35rem', maxWidth: 640, lineHeight: 1.6 }}>
          Pantau seluruh pengajuan jadwal konseling dari siswa dan pengguna umum beserta mode sesi, slot waktu, dan status penanganannya.
        </p>
      </header>

      {/* KPI Cards per Status */}
      <section aria-label="Ringkasan status booking" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.9rem', marginBottom: '1.5rem' }}>
        {kpiCards.map((k) => (
          <div
            key={k.key}
            style={{
              background: k.bg,
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '1rem 1.15rem',
            }}
          >
            <div style={{ fontSize: '0.725rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: k.accent }}>
              {k.label}
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: k.accent, marginTop: '0.2rem', fontFamily: 'var(--font-mono)' }}>
              {counts[k.key]}
            </div>
          </div>
        ))}
      </section>

      {error && (
        <div
          role="alert"
          style={{
            background: 'var(--danger-subtle)',
            border: '1px solid #fecdd3',
            color: '#be123c',
            padding: '0.85rem 1rem',
            borderRadius: '14px',
            marginBottom: '1.25rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <AlertTriangleIcon size={17} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Status, Tanggal, & Search */}
      <div style={{ ...cardStyle, padding: '1.1rem 1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }} role="group" aria-label="Filter status booking">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStatusFilter(tab.id);
                    loadBookings(1, tab.id, search, dateFilter);
                  }}
                  className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
                >
                  {tab.label} ({counts[tab.id]})
                </button>
              );
            })}
          </div>

          <div role="search" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', minWidth: '220px' }}>
              <SearchIcon
                size={15}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '0.8rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="search"
                aria-label="Cari kode booking atau nama siswa"
                className="form-input"
                placeholder="Cari kode BK-... atau nama..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  debouncedSearch(e.target.value);
                }}
                style={{ paddingLeft: '2.25rem', fontSize: '0.825rem' }}
              />
            </div>

            <input
              type="date"
              aria-label="Filter tanggal diajukan"
              className="form-input"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                loadBookings(1, statusFilter, search, e.target.value);
              }}
              style={{ width: 'auto', fontSize: '0.825rem' }}
            />

            {(search || dateFilter || statusFilter !== 'all') && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setDateFilter('');
                  setStatusFilter('all');
                  loadBookings(1, 'all', '', '');
                }}
                style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Konten Utama: Daftar + Panel Detail */}
      <div style={{ display: 'grid', gridTemplateColumns: selected ? 'minmax(0, 1.45fr) minmax(300px, 1fr)' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
        <section aria-labelledby="booking-list-heading" style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
          <h2 id="booking-list-heading" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
            Daftar Pengajuan Booking Konseling
          </h2>

          {loading ? (
            <div role="status" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Memuat daftar jadwal konseling...
            </div>
          ) : bookings.length === 0 ? (
            <div style={{ padding: '3.25rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <CalendarIcon size={30} aria-hidden="true" style={{ marginBottom: '0.6rem', color: 'var(--text-muted)' }} />
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)' }}>
                Belum ada data booking konseling
              </p>
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.825rem' }}>
                Pengajuan jadwal dari halaman /konseling akan tampil otomatis di sini.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '0.85rem 1.1rem', fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Kode</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Siswa</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Jadwal &amp; Slot</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mode Sesi</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => {
                    const st = getStatusStyle(b.status);
                    const isSelected = selected?.id === b.id;
                    return (
                      <tr
                        key={b.id}
                        style={{
                          borderBottom: '1px solid var(--border)',
                          background: isSelected ? 'var(--primary-subtle)' : '#ffffff',
                        }}
                      >
                        <td style={{ padding: '0.9rem 1.1rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                          {b.booking_code}
                        </td>
                        <td style={{ padding: '0.9rem 1.1rem' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text)' }}>{b.student_name}</div>
                          {b.student_contact && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.student_contact}</div>
                          )}
                        </td>
                        <td style={{ padding: '0.9rem 1.1rem', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text)' }}>{fmtDate(b.requested_date)}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.requested_slot}</div>
                        </td>
                        <td style={{ padding: '0.9rem 1.1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {b.session_mode}
                        </td>
                        <td style={{ padding: '0.9rem 1.1rem' }}>
                          <span
                            style={{
                              fontSize: '0.725rem',
                              fontWeight: 700,
                              padding: '0.25rem 0.65rem',
                              borderRadius: '9999px',
                              background: st.bg,
                              color: st.color,
                              border: `1px solid ${st.border}`,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1.1rem', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => selectBooking(b)}
                            className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ fontSize: '0.775rem', padding: '0.35rem 0.75rem' }}
                          >
                            Lihat
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {lastPage > 1 && (
            <nav
              aria-label="Navigasi halaman booking"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.9rem 1.25rem',
                borderTop: '1px solid var(--border)',
                fontSize: '0.8rem',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page <= 1}
                onClick={() => loadBookings(page - 1)}
                style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <ChevronLeftIcon size={15} aria-hidden="true" />
                Sebelumnya
              </button>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                Hal. {page} / {lastPage}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page >= lastPage}
                onClick={() => loadBookings(page + 1)}
                style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              >
                Berikutnya
                <ChevronRightIcon size={15} aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>

        {/* Panel Detail Booking */}
        {selected && (
          <aside aria-labelledby="booking-detail-heading" style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', paddingBottom: '0.9rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
              <div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
                  {selected.booking_code}
                </span>
                <h2
                  id="booking-detail-heading"
                  ref={detailHeadingRef}
                  tabIndex={-1}
                  style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.15rem 0 0', color: 'var(--text)' }}
                >
                  {selected.student_name}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelected(null)}
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
              >
                Tutup
              </button>
            </div>

            <dl style={{ display: 'grid', gap: '0.75rem', margin: '0 0 1rem', fontSize: '0.85rem' }}>
              <div>
                <dt style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</dt>
                <dd style={{ margin: '0.2rem 0 0' }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.25rem 0.7rem',
                      borderRadius: '9999px',
                      background: getStatusStyle(selected.status).bg,
                      color: getStatusStyle(selected.status).color,
                      border: `1px solid ${getStatusStyle(selected.status).border}`,
                    }}
                  >
                    {selected.status}
                  </span>
                </dd>
              </div>

              <div>
                <dt style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Jadwal Diajukan</dt>
                <dd style={{ margin: '0.2rem 0 0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ClockIcon size={14} aria-hidden="true" />
                  <span>{fmtDate(selected.requested_date)} · {selected.requested_slot}</span>
                </dd>
              </div>

              {selected.confirmed_date && (
                <div>
                  <dt style={{ fontSize: '0.725rem', fontWeight: 700, color: '#1d4ed8', textTransform: 'uppercase' }}>Jadwal Dikonfirmasi</dt>
                  <dd style={{ margin: '0.2rem 0 0', fontWeight: 600, color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <CheckIcon size={14} aria-hidden="true" />
                    <span>{fmtDate(selected.confirmed_date)}{selected.confirmed_slot ? ` · ${selected.confirmed_slot}` : ''}</span>
                  </dd>
                </div>
              )}

              <div>
                <dt style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mode Konsultasi</dt>
                <dd style={{ margin: '0.2rem 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <MessageSquareIcon size={14} aria-hidden="true" />
                  <span>{selected.session_mode}</span>
                </dd>
              </div>

              <div>
                <dt style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Preferensi Konselor</dt>
                <dd style={{ margin: '0.2rem 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <UsersIcon size={14} aria-hidden="true" />
                  <span>{selected.preferred_counselor || 'Siapa saja yang tersedia'}</span>
                </dd>
              </div>

              <div>
                <dt style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Kontak</dt>
                <dd style={{ margin: '0.2rem 0 0' }}>{selected.student_contact || '-'}</dd>
              </div>

              <div>
                <dt style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Catatan / Topik Siswa</dt>
                <dd
                  style={{
                    margin: '0.3rem 0 0',
                    padding: '0.75rem 0.9rem',
                    background: 'var(--bg-elevated)',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.6,
                  }}
                >
                  {selected.notes || 'Tidak ada catatan tambahan.'}
                </dd>
              </div>
            </dl>

            {/* [PBI-18 UPDATE Staff] Panel Respons: Konfirmasi / Reschedule / Selesai / Batalkan */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.15rem' }}>
              <div aria-live="polite" aria-atomic="true">
                {responseFeedback && (
                  <div
                    role={responseFeedback.type === 'error' ? 'alert' : 'status'}
                    style={{
                      background: responseFeedback.type === 'success' ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                      border: `1px solid ${responseFeedback.type === 'success' ? '#a7f3d0' : '#fecdd3'}`,
                      color: responseFeedback.type === 'success' ? '#047857' : '#be123c',
                      padding: '0.75rem 0.9rem',
                      borderRadius: '12px',
                      marginBottom: '1rem',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    {responseFeedback.type === 'success' ? (
                      <CheckIcon size={15} aria-hidden="true" />
                    ) : (
                      <AlertTriangleIcon size={15} aria-hidden="true" />
                    )}
                    <span>{responseFeedback.text}</span>
                  </div>
                )}
              </div>

              {selected.status === 'Selesai' || selected.status === 'Dibatalkan' ? (
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    display: 'grid',
                    gap: '0.4rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--text)' }}>
                    <ShieldCheckIcon size={15} aria-hidden="true" />
                    <span>Booking berstatus final ({selected.status}).</span>
                  </div>
                  {selected.staff_notes && (
                    <div>
                      <strong style={{ color: 'var(--text)' }}>Catatan Staf ({selected.handled_by || 'Tim BK'}):</strong>{' '}
                      {selected.staff_notes}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleStaffResponse} style={{ display: 'grid', gap: '1rem' }}>
                  <div>
                    <span style={{ display: 'block', fontSize: '0.775rem', fontWeight: 800, color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.5rem' }}>
                      Respons Konselor / Staf BK
                    </span>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} role="group" aria-label="Pilih tindakan status booking">
                      {(
                        [
                          { id: 'Dikonfirmasi', label: 'Konfirmasi / Reschedule' },
                          { id: 'Selesai', label: 'Tandai Selesai' },
                          { id: 'Dibatalkan', label: 'Batalkan' },
                        ] as const
                      ).map((opt) => {
                        const active = responseStatus === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setResponseStatus(opt.id)}
                            className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ fontSize: '0.775rem', padding: '0.4rem 0.75rem' }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {responseStatus === 'Dikonfirmasi' && (
                    <div
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        borderRadius: '14px',
                        padding: '0.95rem',
                        display: 'grid',
                        gap: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <label htmlFor="confirmed-date" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)' }}>
                          Tanggal Jadwal (ubah jika reschedule)
                        </label>
                        {isRescheduleSelected && (
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.675rem',
                              fontWeight: 700,
                              padding: '0.15rem 0.55rem',
                              borderRadius: '9999px',
                              background: '#fffbeb',
                              color: '#b45309',
                              border: '1px solid #fde68a',
                            }}
                          >
                            RESCHEDULE
                          </span>
                        )}
                      </div>

                      <input
                        id="confirmed-date"
                        type="date"
                        className="form-input"
                        required
                        min={todayLocal()}
                        value={confirmedDate}
                        onChange={(e) => setConfirmedDate(e.target.value)}
                        style={{ width: '100%', background: '#ffffff', fontSize: '0.85rem' }}
                      />

                      <div>
                        <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)', marginBottom: '0.45rem' }}>
                          Slot Waktu Konfirmasi / Reschedule
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {timeSlots.map((slot) => {
                            const active = confirmedSlot === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setConfirmedSlot(slot)}
                                className={active ? 'btn-pill-primary' : 'btn-pill-ghost'}
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', cursor: 'pointer' }}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="staff-notes" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)', marginBottom: '0.35rem' }}>
                      Catatan untuk Siswa <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>(Opsional)</span>
                    </label>
                    <textarea
                      id="staff-notes"
                      className="form-textarea"
                      rows={3}
                      maxLength={1000}
                      placeholder={
                        responseStatus === 'Dikonfirmasi'
                          ? 'Contoh: Silakan hadir di Ruang BK Lt. 2 / tautan sesi daring akan dikirim via kontak...'
                          : responseStatus === 'Selesai'
                            ? 'Contoh: Sesi konseling telah terlaksana dengan baik.'
                            : 'Contoh: Jadwal tidak tersedia, silakan ajukan slot lain.'
                      }
                      value={staffNotes}
                      onChange={(e) => setStaffNotes(e.target.value)}
                      style={{ width: '100%', fontSize: '0.825rem', lineHeight: 1.55 }}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={savingResponse || (responseStatus === 'Dikonfirmasi' && (!confirmedDate || !confirmedSlot))}
                    style={{ width: '100%', padding: '0.65rem 1rem', fontSize: '0.85rem', fontWeight: 700 }}
                  >
                    {savingResponse
                      ? 'Menyimpan Respons...'
                      : responseStatus === 'Dikonfirmasi'
                        ? isRescheduleSelected
                          ? 'Simpan Reschedule & Konfirmasi'
                          : 'Konfirmasi Jadwal'
                        : responseStatus === 'Selesai'
                          ? 'Tandai Sesi Selesai'
                          : 'Batalkan Booking'}
                  </button>
                </form>
              )}
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}
