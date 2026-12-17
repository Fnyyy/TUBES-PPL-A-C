'use client';

// PBI-18: Manajemen Jadwal / Booking Konseling (CRU Lengkap — Siswa / Pengguna Umum)
// [PBI-18 CREATE] Siswa mengajukan jadwal konseling (mode sesi, tanggal, slot waktu, preferensi konselor)
// [PBI-18 READ]   Siswa melihat daftar & status booking (Menunggu / Dikonfirmasi / Selesai / Dibatalkan)
// [PBI-18 UPDATE] Siswa mengajukan pembatalan booking (mengubah status menjadi "Dibatalkan")

import { useEffect, useRef, useState } from 'react';
import { api, BookingStatus, CounselingBooking, CounselorOption } from '@/lib/api';
import {
  AlertTriangleIcon,
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  HeartHandshakeIcon,
  MessageSquareIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersIcon,
} from '@/components/Icons';

const STORAGE_KEY = 'youtheal_booking_codes';

const DEFAULT_MODES = [
  {
    value: 'Daring Anonim (Chat/Audio Call)',
    title: 'Sesi Daring Anonim (Chat / Audio)',
    desc: 'Terbuka untuk siswa, remaja, & pengguna umum secara privat dan aman.',
    icon: MessageSquareIcon,
  },
  {
    value: 'Tatap Muka di Ruang BK',
    title: 'Tatap Muka di Ruang BK',
    desc: 'Khusus siswa sekolah/kampus mitra yang ingin bertemu langsung dengan Guru BK.',
    icon: BuildingIcon,
  },
];

const DEFAULT_SLOTS = [
  '08:00 - 09:00 WIB',
  '10:00 - 11:00 WIB',
  '13:00 - 14:00 WIB',
  '15:00 - 16:00 WIB',
  '19:30 - 20:30 WIB',
];

const STATUS_FILTERS: { id: 'all' | BookingStatus; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'Menunggu', label: 'Menunggu' },
  { id: 'Dikonfirmasi', label: 'Dikonfirmasi' },
  { id: 'Selesai', label: 'Selesai' },
  { id: 'Dibatalkan', label: 'Dibatalkan' },
];

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const fmtDate = (s: string) =>
  new Date(s.includes('T') || s.includes(' ') ? s.replace(' ', 'T') : `${s}T00:00:00`).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const extractError = (err: unknown, fallback: string) => {
  const e = err as { data?: { message?: string; errors?: Record<string, string[]> } };
  if (e?.data?.errors) return Object.values(e.data.errors).flat().join(' ');
  return e?.data?.message ?? fallback;
};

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
  padding: '1.75rem',
  boxShadow: 'var(--shadow-sm)',
} as const;

const labelStyle = {
  display: 'block',
  fontWeight: 700,
  fontSize: '0.85rem',
  color: 'var(--text)',
  marginBottom: '0.4rem',
} as const;

const hintStyle = {
  fontSize: '0.775rem',
  color: 'var(--text-muted)',
  marginTop: '0.35rem',
  lineHeight: 1.5,
} as const;

export default function CounselingBookingPage() {
  // Metadata dari backend (konselor & slot waktu)
  const [counselors, setCounselors] = useState<CounselorOption[]>([]);
  const [timeSlots, setTimeSlots] = useState<string[]>(DEFAULT_SLOTS);

  // [PBI-18 CREATE] Form booking
  const [sessionMode, setSessionMode] = useState<string>(DEFAULT_MODES[0].value);
  const [requestedDate, setRequestedDate] = useState<string>(todayLocal());
  const [requestedSlot, setRequestedSlot] = useState<string>(DEFAULT_SLOTS[0]);
  const [preferredCounselorId, setPreferredCounselorId] = useState<string>('');
  const [studentName, setStudentName] = useState<string>('');
  const [studentContact, setStudentContact] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [createdBooking, setCreatedBooking] = useState<CounselingBooking | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // [PBI-18 READ] Daftar booking milik siswa & pencarian kode
  const [savedCodes, setSavedCodes] = useState<string[]>([]);
  const [bookings, setBookings] = useState<CounselingBooking[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [lookupCode, setLookupCode] = useState<string>('');
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // [PBI-18 UPDATE Siswa] State pembatalan booking
  const [cancelTargetCode, setCancelTargetCode] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [canceling, setCanceling] = useState<boolean>(false);
  const [cancelFeedback, setCancelFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const successBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api
      .getBookingMeta()
      .then((res) => {
        if (res.counselors) setCounselors(res.counselors);
        if (res.time_slots?.length) {
          setTimeSlots(res.time_slots);
          setRequestedSlot(res.time_slots[0]);
        }
      })
      .catch(() => {
        // Fallback memakai daftar slot default
      });

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedCodes(parsed);
          fetchSavedBookings(parsed, 'all');
        }
      }
    } catch {
      // Abaikan jika localStorage tidak valid
    }
  }, []);

  const persistCodes = (codes: string[]) => {
    const unique = Array.from(new Set(codes)).slice(0, 30);
    setSavedCodes(unique);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(unique));
    } catch {
      // Abaikan jika storage penuh
    }
    return unique;
  };

  // [PBI-18 READ] Muat daftar & status booking milik siswa
  const fetchSavedBookings = async (codes: string[], filter: 'all' | BookingStatus = statusFilter) => {
    if (codes.length === 0) {
      setBookings([]);
      return;
    }
    setListLoading(true);
    try {
      const params: { codes: string; status?: string } = { codes: codes.join(',') };
      if (filter !== 'all') params.status = filter;
      const res = await api.getPublicBookings(params);
      setBookings(res.data || []);
    } catch {
      setBookings([]);
    } finally {
      setListLoading(false);
    }
  };

  // [PBI-18 CREATE] Submit pengajuan jadwal konseling
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !requestedDate || !requestedSlot) return;

    setSubmitting(true);
    setFormError(null);
    setCreatedBooking(null);

    try {
      const res = await api.createBooking({
        student_name: studentName.trim(),
        student_contact: studentContact.trim() || undefined,
        session_mode: sessionMode,
        preferred_counselor_id: preferredCounselorId ? Number(preferredCounselorId) : null,
        requested_date: requestedDate,
        requested_slot: requestedSlot,
        notes: notes.trim() || undefined,
      });

      setCreatedBooking(res.booking);
      const nextCodes = persistCodes([res.booking.booking_code, ...savedCodes]);
      await fetchSavedBookings(nextCodes, statusFilter);

      // Reset form input
      setStudentName('');
      setStudentContact('');
      setNotes('');
      setPreferredCounselorId('');

      setTimeout(() => successBoxRef.current?.focus(), 0);
    } catch (err) {
      setFormError(extractError(err, 'Gagal mengajukan jadwal konseling. Periksa kembali isian Anda.'));
    } finally {
      setSubmitting(false);
    }
  };

  // [PBI-18 READ] Lacak & tambahkan booking dari kode (misal dari perangkat lain)
  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase();
    if (!cleaned) return;

    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await api.trackBooking(cleaned);
      const nextCodes = persistCodes([res.booking.booking_code, ...savedCodes]);
      setStatusFilter('all');
      await fetchSavedBookings(nextCodes, 'all');
      setLookupCode('');
    } catch (err) {
      setLookupError(extractError(err, 'Kode booking tidak ditemukan.'));
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  };

  // [PBI-18 UPDATE Siswa] Ajukan pembatalan booking (status -> Dibatalkan)
  const handleConfirmCancel = async (bookingCode: string) => {
    setCanceling(true);
    setCancelFeedback(null);
    try {
      const res = await api.cancelBooking(bookingCode, cancelReason.trim() || undefined);
      setCancelTargetCode(null);
      setCancelReason('');
      setCancelFeedback({
        type: 'success',
        text: `${res.message} (${res.booking.booking_code} kini berstatus Dibatalkan).`,
      });
      await fetchSavedBookings(savedCodes, statusFilter);
    } catch (err) {
      setCancelFeedback({
        type: 'error',
        text: extractError(err, 'Gagal membatalkan booking konseling.'),
      });
    } finally {
      setCanceling(false);
    }
  };

  return (
    <main className="container" style={{ padding: '7rem 1.5rem 5rem', maxWidth: '1120px' }}>
      {/* Header PRD Style */}
      <header style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 2.5rem' }}>
        <div
          className="tech-badge tech-badge-cyan"
          style={{ marginBottom: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <HeartHandshakeIcon size={14} aria-hidden="true" />
          <span>LAYANAN KONSELING // BOOKING SESI PRIVAT</span>
        </div>
        <h1 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.35rem)', fontWeight: 800, margin: '0 0 0.65rem', color: 'var(--text)', letterSpacing: '-0.025em' }}>
          Jadwalkan Sesi Konseling Bersama YouthHeal
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.7, margin: 0 }}>
          Pilih mode konsultasi, tanggal, serta slot waktu yang nyaman bagimu. Identitasmu dapat menggunakan inisial dan status pengajuan dapat dipantau langsung menggunakan kode booking unik.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.75rem', alignItems: 'start' }}>
        {/* ─── KIRI: [PBI-18 CREATE] FORM PENGAJUAN JADWAL ─────────────────── */}
        <section aria-labelledby="booking-form-heading" style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '12px',
                background: 'var(--primary-subtle)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CalendarIcon size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 id="booking-form-heading" style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                Ajukan Jadwal Konseling
              </h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Isi tanggal &amp; slot waktu yang tersedia
              </p>
            </div>
          </div>

          {/* Live region hasil submit */}
          <div aria-live="polite" aria-atomic="true">
            {formError && (
              <div
                role="alert"
                style={{
                  background: 'var(--danger-subtle)',
                  border: '1px solid #fecdd3',
                  color: '#be123c',
                  padding: '0.85rem 1rem',
                  borderRadius: '14px',
                  marginBottom: '1.25rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <AlertTriangleIcon size={16} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {createdBooking && (
              <div
                ref={successBoxRef}
                tabIndex={-1}
                role="status"
                style={{
                  background: 'var(--success-subtle)',
                  border: '1px solid #a7f3d0',
                  borderRadius: '16px',
                  padding: '1.15rem',
                  marginBottom: '1.35rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#047857', fontWeight: 800, fontSize: '0.925rem', marginBottom: '0.45rem' }}>
                  <CheckIcon size={17} aria-hidden="true" />
                  <span>Pengajuan Jadwal Berhasil Dikirim!</span>
                </div>
                <p style={{ fontSize: '0.825rem', color: '#065f46', margin: '0 0 0.75rem', lineHeight: 1.55 }}>
                  Simpan kode booking di bawah ini untuk memantau status konfirmasi dari Guru BK / Konselor:
                </p>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    background: '#ffffff',
                    border: '1px solid #a7f3d0',
                    borderRadius: '12px',
                    padding: '0.65rem 0.9rem',
                  }}
                >
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.05em' }}>
                    {createdBooking.booking_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(createdBooking.booking_code)}
                    className="btn btn-secondary"
                    style={{ fontSize: '0.775rem', padding: '0.35rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <CopyIcon size={14} aria-hidden="true" />
                    {copiedCode === createdBooking.booking_code ? 'Tersalin' : 'Salin Kode'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
            {/* Mode Konsultasi (PRD Section 4.2) */}
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend style={labelStyle}>
                Mode Konsultasi <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
              </legend>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                {DEFAULT_MODES.map((m) => {
                  const Icon = m.icon;
                  const active = sessionMode === m.value;
                  return (
                    <label
                      key={m.value}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem',
                        padding: '0.9rem 1rem',
                        borderRadius: '14px',
                        border: active ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: active ? 'var(--primary-subtle)' : '#ffffff',
                        cursor: 'pointer',
                        transition: 'var(--transition)',
                      }}
                    >
                      <input
                        type="radio"
                        name="session_mode"
                        value={m.value}
                        checked={active}
                        onChange={() => setSessionMode(m.value)}
                        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.85rem', color: active ? 'var(--primary)' : 'var(--text)' }}>
                        <Icon size={16} aria-hidden="true" />
                        <span>{m.title}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>{m.desc}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Tanggal Konseling */}
            <div>
              <label htmlFor="requested-date" style={labelStyle}>
                Pilih Tanggal Konseling <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input
                id="requested-date"
                type="date"
                className="form-input"
                required
                min={todayLocal()}
                value={requestedDate}
                onChange={(e) => setRequestedDate(e.target.value)}
                aria-describedby="date-hint"
                style={{ width: '100%' }}
              />
              <p id="date-hint" style={hintStyle}>
                Pilih tanggal hari ini atau tanggal mendatang yang sesuai dengan jadwalmu.
              </p>
            </div>

            {/* Slot Waktu (Pill Selectors sesuai PRD) */}
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend style={labelStyle}>
                Pilih Slot Waktu <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
              </legend>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                {timeSlots.map((slot) => {
                  const active = requestedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRequestedSlot(slot)}
                      className={active ? 'btn-pill-primary' : 'btn-pill-ghost'}
                      style={{
                        padding: '0.5rem 0.95rem',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <ClockIcon size={14} aria-hidden="true" />
                      <span>{slot}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Preferensi Konselor (PRD) */}
            <div>
              <label htmlFor="preferred-counselor" style={labelStyle}>
                Preferensi Konselor / Guru BK <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>(Opsional)</span>
              </label>
              <select
                id="preferred-counselor"
                className="form-input"
                value={preferredCounselorId}
                onChange={(e) => setPreferredCounselorId(e.target.value)}
                style={{ width: '100%', background: '#ffffff' }}
              >
                <option value="">Konselor mana saja yang tersedia</option>
                {counselors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Identitas & Kontak */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label htmlFor="student-name" style={labelStyle}>
                  Nama / Inisial <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <input
                  id="student-name"
                  type="text"
                  className="form-input"
                  required
                  maxLength={255}
                  placeholder="Contoh: R.A. / Kelas X-3"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label htmlFor="student-contact" style={labelStyle}>
                  Kontak <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>(Opsional)</span>
                </label>
                <input
                  id="student-contact"
                  type="text"
                  className="form-input"
                  maxLength={100}
                  placeholder="No. WA / Email"
                  value={studentContact}
                  onChange={(e) => setStudentContact(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            {/* Catatan / Topik */}
            <div>
              <label htmlFor="booking-notes" style={labelStyle}>
                Topik atau Keluhan Singkat <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>(Opsional)</span>
              </label>
              <textarea
                id="booking-notes"
                className="form-textarea"
                rows={3}
                maxLength={1000}
                placeholder="Ceritakan singkat hal yang ingin kamu diskusikan agar konselor dapat bersiap..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ width: '100%', lineHeight: 1.6 }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !studentName.trim() || !requestedDate || !requestedSlot}
              style={{ width: '100%', padding: '0.8rem 1.25rem', fontSize: '0.925rem', fontWeight: 700 }}
            >
              {submitting ? 'Mengirim Pengajuan...' : 'Ajukan Jadwal Konseling'}
            </button>
          </form>
        </section>

        {/* ─── KANAN: [PBI-18 READ] DAFTAR & STATUS BOOKING SISWA ──────────── */}
        <section aria-labelledby="my-bookings-heading" style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '12px',
                  background: '#f0f9ff',
                  color: 'var(--accent)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShieldCheckIcon size={20} aria-hidden="true" />
              </div>
              <div>
                <h2 id="my-bookings-heading" style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                  Daftar &amp; Status Booking Saya
                </h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Pantau status Menunggu, Dikonfirmasi, Selesai, atau Dibatalkan
                </p>
              </div>
            </div>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.725rem',
                fontWeight: 700,
                padding: '0.25rem 0.65rem',
                borderRadius: '9999px',
                background: 'var(--primary-subtle)',
                color: 'var(--primary)',
                border: '1px solid var(--primary-border)',
              }}
            >
              {bookings.length} JADWAL
            </span>
          </div>

          {/* Pencarian Kode Booking */}
          <form onSubmit={handleLookup} role="search" aria-label="Cari status berdasarkan kode booking" style={{ marginBottom: '1rem' }}>
            <label htmlFor="lookup-code" style={labelStyle}>
              Lacak dengan Kode Booking
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <SearchIcon
                  size={15}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  id="lookup-code"
                  type="text"
                  className="form-input"
                  placeholder="Contoh: BK-A1B2C3"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  style={{ width: '100%', paddingLeft: '2.35rem', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={lookupLoading || !lookupCode.trim()} style={{ fontSize: '0.825rem', padding: '0.5rem 1rem' }}>
                {lookupLoading ? 'Mencari...' : 'Lacak'}
              </button>
            </div>
            {lookupError && (
              <p role="alert" style={{ color: '#be123c', fontSize: '0.8rem', fontWeight: 600, margin: '0.4rem 0 0' }}>
                {lookupError}
              </p>
            )}
          </form>

          {/* Live region notifikasi pembatalan siswa */}
          <div aria-live="polite" aria-atomic="true">
            {cancelFeedback && (
              <div
                role={cancelFeedback.type === 'error' ? 'alert' : 'status'}
                style={{
                  background: cancelFeedback.type === 'success' ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                  border: `1px solid ${cancelFeedback.type === 'success' ? '#a7f3d0' : '#fecdd3'}`,
                  color: cancelFeedback.type === 'success' ? '#047857' : '#be123c',
                  padding: '0.75rem 0.95rem',
                  borderRadius: '12px',
                  marginBottom: '1rem',
                  fontSize: '0.825rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                {cancelFeedback.type === 'success' ? (
                  <CheckIcon size={16} aria-hidden="true" />
                ) : (
                  <AlertTriangleIcon size={16} aria-hidden="true" />
                )}
                <span>{cancelFeedback.text}</span>
              </div>
            )}
          </div>

          {/* Filter Status */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.15rem' }} role="group" aria-label="Filter status booking">
            {STATUS_FILTERS.map((sf) => {
              const active = statusFilter === sf.id;
              return (
                <button
                  key={sf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStatusFilter(sf.id);
                    fetchSavedBookings(savedCodes, sf.id);
                  }}
                  className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}
                >
                  {sf.label}
                </button>
              );
            })}
          </div>

          {/* Daftar Kartu Booking */}
          {listLoading ? (
            <p role="status" style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Memuat status jadwal konseling...
            </p>
          ) : bookings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.25rem 1rem', background: 'var(--bg-elevated)', borderRadius: '16px', color: 'var(--text-muted)' }}>
              <CalendarIcon size={28} aria-hidden="true" style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }} />
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.9rem', color: 'var(--text)' }}>
                {savedCodes.length > 0 ? 'Tidak ada booking pada status ini' : 'Belum ada jadwal booking tersimpan'}
              </p>
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', lineHeight: 1.55 }}>
                {savedCodes.length > 0
                  ? 'Pilih filter "Semua" untuk melihat seluruh jadwal booking milikmu.'
                  : 'Ajukan jadwal konseling di formulir sebelah kiri, atau masukkan kode booking (BK-XXXXXX) di atas.'}
              </p>
            </div>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.85rem' }}>
              {bookings.map((b) => {
                const st = getStatusStyle(b.status);
                return (
                  <li
                    key={b.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: '16px',
                      padding: '1rem 1.15rem',
                      background: '#ffffff',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '0.875rem', color: 'var(--primary)' }}>
                          {b.booking_code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(b.booking_code)}
                          aria-label={`Salin kode ${b.booking_code}`}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '0.15rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                          }}
                        >
                          {copiedCode === b.booking_code ? <CheckIcon size={14} aria-hidden="true" /> : <CopyIcon size={14} aria-hidden="true" />}
                        </button>
                      </div>

                      <span
                        style={{
                          fontSize: '0.725rem',
                          fontWeight: 700,
                          padding: '0.25rem 0.7rem',
                          borderRadius: '9999px',
                          background: st.bg,
                          color: st.color,
                          border: `1px solid ${st.border}`,
                        }}
                      >
                        {b.status}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--text)', marginBottom: '0.35rem' }}>
                      {b.student_name}
                    </div>

                    <div style={{ display: 'grid', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <CalendarIcon size={14} aria-hidden="true" />
                        <span>
                          Jadwal Diajukan: <strong style={{ color: 'var(--text)' }}>{fmtDate(b.requested_date)}</strong> · {b.requested_slot}
                        </span>
                      </div>

                      {b.confirmed_date && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#1d4ed8' }}>
                          <CheckIcon size={14} aria-hidden="true" />
                          <span>
                            Jadwal Dikonfirmasi: <strong>{fmtDate(b.confirmed_date)}</strong>
                            {b.confirmed_slot ? ` · ${b.confirmed_slot}` : ''}
                          </span>
                        </div>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <MessageSquareIcon size={14} aria-hidden="true" />
                        <span>{b.session_mode}</span>
                      </div>

                      {b.preferred_counselor && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <UsersIcon size={14} aria-hidden="true" />
                          <span>Preferensi Konselor: {b.preferred_counselor}</span>
                        </div>
                      )}
                    </div>

                    {b.staff_notes && (
                      <div
                        style={{
                          marginTop: '0.65rem',
                          padding: '0.65rem 0.85rem',
                          background: 'var(--primary-subtle)',
                          borderLeft: '3px solid var(--primary)',
                          borderRadius: '0 10px 10px 0',
                          fontSize: '0.8rem',
                          color: 'var(--text)',
                        }}
                      >
                        <strong style={{ display: 'block', fontSize: '0.725rem', color: 'var(--primary)', marginBottom: '0.15rem' }}>
                          Catatan Konselor ({b.handled_by || 'Tim BK'}):
                        </strong>
                        {b.staff_notes}
                      </div>
                    )}

                    {/* [PBI-18 UPDATE Siswa] Tombol & konfirmasi pembatalan (untuk Menunggu / Dikonfirmasi) */}
                    {(b.status === 'Menunggu' || b.status === 'Dikonfirmasi') && (
                      <div style={{ marginTop: '0.8rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                        {cancelTargetCode === b.booking_code ? (
                          <div
                            style={{
                              background: '#fff1f2',
                              border: '1px solid #fecdd3',
                              borderRadius: '12px',
                              padding: '0.85rem',
                              display: 'grid',
                              gap: '0.6rem',
                            }}
                          >
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#be123c' }}>
                              Konfirmasi Pembatalan Jadwal ({b.booking_code})
                            </div>
                            <div>
                              <label htmlFor={`cancel-reason-${b.id}`} style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.25rem' }}>
                                Alasan pembatalan (opsional)
                              </label>
                              <input
                                id={`cancel-reason-${b.id}`}
                                type="text"
                                className="form-input"
                                maxLength={300}
                                placeholder="Contoh: Berhalangan hadir di jam tersebut..."
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                style={{ width: '100%', fontSize: '0.8rem', background: '#ffffff' }}
                              />
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                disabled={canceling}
                                onClick={() => handleConfirmCancel(b.booking_code)}
                                style={{
                                  fontSize: '0.775rem',
                                  fontWeight: 700,
                                  padding: '0.45rem 0.85rem',
                                  borderRadius: '10px',
                                  border: '1px solid #be123c',
                                  background: '#be123c',
                                  color: '#ffffff',
                                  cursor: canceling ? 'not-allowed' : 'pointer',
                                }}
                              >
                                {canceling ? 'Membatalkan...' : 'Ya, Batalkan Jadwal'}
                              </button>
                              <button
                                type="button"
                                disabled={canceling}
                                onClick={() => {
                                  setCancelTargetCode(null);
                                  setCancelReason('');
                                }}
                                className="btn btn-secondary"
                                style={{ fontSize: '0.775rem', padding: '0.45rem 0.85rem' }}
                              >
                                Kembali
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTargetCode(b.booking_code);
                              setCancelReason('');
                              setCancelFeedback(null);
                            }}
                            style={{
                              fontSize: '0.775rem',
                              fontWeight: 700,
                              padding: '0.4rem 0.8rem',
                              borderRadius: '10px',
                              border: '1px solid #fecdd3',
                              background: '#fff1f2',
                              color: '#be123c',
                              cursor: 'pointer',
                            }}
                          >
                            Ajukan Pembatalan
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
