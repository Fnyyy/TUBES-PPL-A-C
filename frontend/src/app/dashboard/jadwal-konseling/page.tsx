'use client';

// PBI-18: Manajemen Jadwal / Booking Konseling (CRU Lengkap — Staf / Guru BK)
// [PBI-18 READ Staff]   Staf melihat seluruh daftar booking, ringkasan status, pencarian, filter tanggal, & detail
// [PBI-18 UPDATE Staff] Staf merespons dengan mengonfirmasi, reschedule jadwal, menandai Selesai, atau membatalkan

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, BookingCounts, CounselingBooking } from '@/lib/api';
import { useDebounce } from '@/lib/debounce';
import { AlertTriangleIcon, ArrowLeftIcon, CalendarIcon } from '@/components/Icons';
import BookingFilters from './_components/BookingFilters';
import BookingTable from './_components/BookingTable';
import BookingDetailPanel from './_components/BookingDetailPanel';
import BookingResponseSection, { ResponseFormState } from './_components/BookingResponseForm';
import { DEFAULT_SLOTS, EMPTY_COUNTS, Feedback, KPI_CARDS, StatusFilter } from './_components/bookingUtils';

type ApiError = { status?: number; data?: { message?: string; errors?: Record<string, string[]> } };

const INITIAL_FORM: ResponseFormState = {
  responseStatus: 'Dikonfirmasi',
  confirmedDate: '',
  confirmedSlot: DEFAULT_SLOTS[0],
  staffNotes: '',
};

const getErrorMessage = (err: unknown, fallback: string) => {
  const e = err as ApiError;
  if (e?.data?.errors) return Object.values(e.data.errors).flat().join(' ');
  return e?.data?.message || fallback;
};

function KpiCards({ counts }: Readonly<{ counts: BookingCounts }>) {
  return (
    <section aria-label="Ringkasan status booking" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.9rem', marginBottom: '1.5rem' }}>
      {KPI_CARDS.map((k) => (
        <div key={k.key} style={{ background: k.bg, border: '1px solid var(--border)', borderRadius: '16px', padding: '1rem 1.15rem' }}>
          <div style={{ fontSize: '0.725rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: k.accent }}>{k.label}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: k.accent, marginTop: '0.2rem', fontFamily: 'var(--font-mono)' }}>{counts[k.key]}</div>
        </div>
      ))}
    </section>
  );
}

function PageHeader({ onBack }: Readonly<{ onBack: () => void }>) {
  return (
    <>
      <nav aria-label="Breadcrumb" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={onBack}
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
    </>
  );
}

function ErrorAlert({ message }: Readonly<{ message: string }>) {
  return (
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
      <span>{message}</span>
    </div>
  );
}

export default function AdminBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<CounselingBooking[]>([]);
  const [counts, setCounts] = useState<BookingCounts>(EMPTY_COUNTS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [lastPage, setLastPage] = useState<number>(1);
  const [selected, setSelected] = useState<CounselingBooking | null>(null);

  // [PBI-18 UPDATE Staff] Form konfirmasi / reschedule / selesai / batalkan
  const [timeSlots, setTimeSlots] = useState<string[]>(DEFAULT_SLOTS);
  const [form, setForm] = useState<ResponseFormState>(INITIAL_FORM);
  const [savingResponse, setSavingResponse] = useState<boolean>(false);
  const [responseFeedback, setResponseFeedback] = useState<Feedback | null>(null);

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
  const loadBookings = async (p = page, st: StatusFilter = statusFilter, q = search, d = dateFilter) => {
    setLoading(true);
    setError(null);
    try {
      const params: { status?: string; search?: string; date?: string; page?: string } = { page: String(p) };
      if (st !== 'all') params.status = st;
      if (q.trim()) params.search = q.trim();
      if (d) params.date = d;

      const res = await api.getAdminBookings(params);
      setBookings(res.data || []);
      setPage(res.current_page || 1);
      setLastPage(res.last_page || 1);
      if (res.counts) setCounts(res.counts);
    } catch (err: unknown) {
      const apiError = err as ApiError;
      if (apiError?.status === 401) {
        router.push('/login');
        return;
      }
      setError(apiError?.data?.message || 'Gagal memuat daftar jadwal konseling.');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const debouncedSearch = useDebounce((q: string) => {
    loadBookings(1, statusFilter, q, dateFilter);
  }, 400);

  const handleStatusChange = (status: StatusFilter) => {
    setStatusFilter(status);
    loadBookings(1, status, search, dateFilter);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    debouncedSearch(value);
  };

  const handleDateChange = (value: string) => {
    setDateFilter(value);
    loadBookings(1, statusFilter, search, value);
  };

  const handleResetFilters = () => {
    setSearch('');
    setDateFilter('');
    setStatusFilter('all');
    loadBookings(1, 'all', '', '');
  };

  const selectBooking = (b: CounselingBooking) => {
    setSelected(b);
    setForm({
      responseStatus: b.status === 'Dikonfirmasi' ? 'Selesai' : 'Dikonfirmasi',
      confirmedDate: b.confirmed_date || b.requested_date,
      confirmedSlot: b.confirmed_slot || b.requested_slot || timeSlots[0],
      staffNotes: b.staff_notes || '',
    });
    setResponseFeedback(null);
    setTimeout(() => detailHeadingRef.current?.focus(), 0);
  };

  const updateForm = (patch: Partial<ResponseFormState>) => setForm((prev) => ({ ...prev, ...patch }));

  // [PBI-18 UPDATE Staff] Simpan konfirmasi / reschedule / tandai Selesai / batalkan
  const handleStaffResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    const isConfirm = form.responseStatus === 'Dikonfirmasi';
    setSavingResponse(true);
    setResponseFeedback(null);
    try {
      const res = await api.adminUpdateBooking(selected.id, {
        status: form.responseStatus,
        confirmed_date: isConfirm ? form.confirmedDate : null,
        confirmed_slot: isConfirm ? form.confirmedSlot : null,
        staff_notes: form.staffNotes.trim() || null,
      });

      setSelected(res.booking);
      setResponseFeedback({ type: 'success', text: res.message });
      await loadBookings(page, statusFilter, search, dateFilter);
    } catch (err: unknown) {
      setResponseFeedback({ type: 'error', text: getErrorMessage(err, 'Gagal memperbarui status booking.') });
    } finally {
      setSavingResponse(false);
    }
  };

  const isRescheduleSelected =
    selected !== null &&
    form.responseStatus === 'Dikonfirmasi' &&
    (form.confirmedDate !== selected.requested_date || form.confirmedSlot !== selected.requested_slot);

  return (
    <main className="container" style={{ padding: '7rem 1.5rem 5rem', maxWidth: '1160px' }}>
      <PageHeader onBack={() => router.push('/dashboard')} />

      <KpiCards counts={counts} />

      {error && <ErrorAlert message={error} />}

      <BookingFilters
        counts={counts}
        statusFilter={statusFilter}
        search={search}
        dateFilter={dateFilter}
        onStatusChange={handleStatusChange}
        onSearchChange={handleSearchChange}
        onDateChange={handleDateChange}
        onReset={handleResetFilters}
      />

      {/* Konten Utama: Daftar + Panel Detail */}
      <div style={{ display: 'grid', gridTemplateColumns: selected ? 'minmax(0, 1.45fr) minmax(300px, 1fr)' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
        <BookingTable
          loading={loading}
          bookings={bookings}
          selectedId={selected?.id}
          page={page}
          lastPage={lastPage}
          onSelect={selectBooking}
          onPageChange={(p) => loadBookings(p)}
        />

        {selected && (
          <BookingDetailPanel booking={selected} headingRef={detailHeadingRef} onClose={() => setSelected(null)}>
            <BookingResponseSection
              booking={selected}
              timeSlots={timeSlots}
              saving={savingResponse}
              feedback={responseFeedback}
              isReschedule={isRescheduleSelected}
              onChange={updateForm}
              onSubmit={handleStaffResponse}
              {...form}
            />
          </BookingDetailPanel>
        )}
      </div>
    </main>
  );
}
