import type { BookingCounts, BookingStatus } from '@/lib/api';

export type StatusFilter = 'all' | BookingStatus;
export type ResponseStatus = 'Dikonfirmasi' | 'Selesai' | 'Dibatalkan';
export type Feedback = { type: 'success' | 'error'; text: string };

export const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'Menunggu', label: 'Menunggu' },
  { id: 'Dikonfirmasi', label: 'Dikonfirmasi' },
  { id: 'Selesai', label: 'Selesai' },
  { id: 'Dibatalkan', label: 'Dibatalkan' },
];

export const RESPONSE_OPTIONS: readonly { id: ResponseStatus; label: string }[] = [
  { id: 'Dikonfirmasi', label: 'Konfirmasi / Reschedule' },
  { id: 'Selesai', label: 'Tandai Selesai' },
  { id: 'Dibatalkan', label: 'Batalkan' },
];

export const DEFAULT_SLOTS = [
  '08:00 - 09:00 WIB',
  '10:00 - 11:00 WIB',
  '13:00 - 14:00 WIB',
  '15:00 - 16:00 WIB',
  '19:30 - 20:30 WIB',
];

export const EMPTY_COUNTS: BookingCounts = {
  all: 0,
  Menunggu: 0,
  Dikonfirmasi: 0,
  Selesai: 0,
  Dibatalkan: 0,
};

export const KPI_CARDS: { label: string; key: keyof BookingCounts; accent: string; bg: string }[] = [
  { label: 'Total Booking', key: 'all', accent: 'var(--primary)', bg: 'var(--primary-subtle)' },
  { label: 'Menunggu', key: 'Menunggu', accent: '#b45309', bg: '#fffbeb' },
  { label: 'Dikonfirmasi', key: 'Dikonfirmasi', accent: '#1d4ed8', bg: '#eff6ff' },
  { label: 'Selesai', key: 'Selesai', accent: '#047857', bg: '#ecfdf5' },
  { label: 'Dibatalkan', key: 'Dibatalkan', accent: '#be123c', bg: '#fff1f2' },
];

const STATUS_STYLES: Record<BookingStatus, { bg: string; color: string; border: string }> = {
  Menunggu: { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
  Dikonfirmasi: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  Selesai: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  Dibatalkan: { bg: '#fff1f2', color: '#be123c', border: '#fecdd3' },
};

export const getStatusStyle = (status: BookingStatus) => STATUS_STYLES[status];

export const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const fmtDate = (s: string) => {
  const hasTime = s.includes('T') || s.includes(' ');
  const iso = hasTime ? s.replace(' ', 'T') : `${s}T00:00:00`;
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const isFinalStatus = (status: BookingStatus) => status === 'Selesai' || status === 'Dibatalkan';

const NOTES_PLACEHOLDERS: Record<ResponseStatus, string> = {
  Dikonfirmasi: 'Contoh: Silakan hadir di Ruang BK Lt. 2 / tautan sesi daring akan dikirim via kontak...',
  Selesai: 'Contoh: Sesi konseling telah terlaksana dengan baik.',
  Dibatalkan: 'Contoh: Jadwal tidak tersedia, silakan ajukan slot lain.',
};

export const getNotesPlaceholder = (status: ResponseStatus) => NOTES_PLACEHOLDERS[status];

export const getSubmitLabel = (status: ResponseStatus, saving: boolean, isReschedule: boolean) => {
  if (saving) return 'Menyimpan Respons...';
  if (status === 'Selesai') return 'Tandai Sesi Selesai';
  if (status === 'Dibatalkan') return 'Batalkan Booking';
  return isReschedule ? 'Simpan Reschedule & Konfirmasi' : 'Konfirmasi Jadwal';
};

export const cardStyle = {
  background: '#ffffff',
  border: '1px solid rgba(226, 232, 240, 0.9)',
  borderRadius: '20px',
  padding: '1.5rem',
  boxShadow: 'var(--shadow-sm)',
} as const;
