'use client';

import type { CounselingBooking } from '@/lib/api';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@/components/Icons';
import { cardStyle, fmtDate, getStatusStyle } from './bookingUtils';

const thStyle = {
  padding: '0.85rem 1.1rem',
  fontSize: '0.725rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
} as const;

const TABLE_HEADERS = ['Kode', 'Siswa', 'Jadwal & Slot', 'Mode Sesi', 'Status'];

function BookingRow({
  booking,
  isSelected,
  onSelect,
}: Readonly<{ booking: CounselingBooking; isSelected: boolean; onSelect: (b: CounselingBooking) => void }>) {
  const st = getStatusStyle(booking.status);
  return (
    <tr
      style={{
        borderBottom: '1px solid var(--border)',
        background: isSelected ? 'var(--primary-subtle)' : '#ffffff',
      }}
    >
      <td style={{ padding: '0.9rem 1.1rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)', whiteSpace: 'nowrap' }}>
        {booking.booking_code}
      </td>
      <td style={{ padding: '0.9rem 1.1rem' }}>
        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{booking.student_name}</div>
        {booking.student_contact && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{booking.student_contact}</div>
        )}
      </td>
      <td style={{ padding: '0.9rem 1.1rem', whiteSpace: 'nowrap' }}>
        <div style={{ fontWeight: 600, color: 'var(--text)' }}>{fmtDate(booking.requested_date)}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{booking.requested_slot}</div>
      </td>
      <td style={{ padding: '0.9rem 1.1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{booking.session_mode}</td>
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
          {booking.status}
        </span>
      </td>
      <td style={{ padding: '0.9rem 1.1rem', textAlign: 'right' }}>
        <button
          type="button"
          onClick={() => onSelect(booking)}
          className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '0.775rem', padding: '0.35rem 0.75rem' }}
        >
          Lihat
        </button>
      </td>
    </tr>
  );
}

function BookingListBody({
  loading,
  bookings,
  selectedId,
  onSelect,
}: Readonly<{
  loading: boolean;
  bookings: CounselingBooking[];
  selectedId: number | undefined;
  onSelect: (b: CounselingBooking) => void;
}>) {
  if (loading) {
    return (
      <div role="status" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Memuat daftar jadwal konseling...
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div style={{ padding: '3.25rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <CalendarIcon size={30} aria-hidden="true" style={{ marginBottom: '0.6rem', color: 'var(--text-muted)' }} />
        <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)' }}>Belum ada data booking konseling</p>
        <p style={{ margin: '0.3rem 0 0', fontSize: '0.825rem' }}>
          Pengajuan jadwal dari halaman /konseling akan tampil otomatis di sini.
        </p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
        <thead>
          <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
            {TABLE_HEADERS.map((label) => (
              <th key={label} style={thStyle}>
                {label}
              </th>
            ))}
            <th style={{ ...thStyle, textAlign: 'right' }}>Detail</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <BookingRow key={b.id} booking={b} isSelected={selectedId === b.id} onSelect={onSelect} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Pagination({
  page,
  lastPage,
  onPageChange,
}: Readonly<{ page: number; lastPage: number; onPageChange: (page: number) => void }>) {
  return (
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
        onClick={() => onPageChange(page - 1)}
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
        onClick={() => onPageChange(page + 1)}
        style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
      >
        Berikutnya
        <ChevronRightIcon size={15} aria-hidden="true" />
      </button>
    </nav>
  );
}

type Props = {
  loading: boolean;
  bookings: CounselingBooking[];
  selectedId: number | undefined;
  page: number;
  lastPage: number;
  onSelect: (b: CounselingBooking) => void;
  onPageChange: (page: number) => void;
};

export default function BookingTable({ loading, bookings, selectedId, page, lastPage, onSelect, onPageChange }: Readonly<Props>) {
  return (
    <section aria-labelledby="booking-list-heading" style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
      <h2 id="booking-list-heading" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
        Daftar Pengajuan Booking Konseling
      </h2>

      <BookingListBody loading={loading} bookings={bookings} selectedId={selectedId} onSelect={onSelect} />

      {lastPage > 1 && <Pagination page={page} lastPage={lastPage} onPageChange={onPageChange} />}
    </section>
  );
}
