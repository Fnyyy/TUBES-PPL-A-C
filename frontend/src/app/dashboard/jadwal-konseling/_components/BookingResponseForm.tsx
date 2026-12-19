'use client';

import type { CounselingBooking } from '@/lib/api';
import { AlertTriangleIcon, CheckIcon, ShieldCheckIcon } from '@/components/Icons';
import {
  Feedback,
  getNotesPlaceholder,
  getSubmitLabel,
  isFinalStatus,
  RESPONSE_OPTIONS,
  ResponseStatus,
  todayLocal,
} from './bookingUtils';

export type ResponseFormState = {
  responseStatus: ResponseStatus;
  confirmedDate: string;
  confirmedSlot: string;
  staffNotes: string;
};

type Props = ResponseFormState & {
  booking: CounselingBooking;
  timeSlots: string[];
  saving: boolean;
  feedback: Feedback | null;
  isReschedule: boolean;
  onChange: (patch: Partial<ResponseFormState>) => void;
  onSubmit: (e: React.FormEvent) => void;
};

function FeedbackBanner({ feedback }: Readonly<{ feedback: Feedback }>) {
  const isSuccess = feedback.type === 'success';
  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      style={{
        background: isSuccess ? 'var(--success-subtle)' : 'var(--danger-subtle)',
        border: `1px solid ${isSuccess ? '#a7f3d0' : '#fecdd3'}`,
        color: isSuccess ? '#047857' : '#be123c',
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
      {isSuccess ? <CheckIcon size={15} aria-hidden="true" /> : <AlertTriangleIcon size={15} aria-hidden="true" />}
      <span>{feedback.text}</span>
    </div>
  );
}

function FinalStatusNotice({ booking }: Readonly<{ booking: CounselingBooking }>) {
  return (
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
        <span>Booking berstatus final ({booking.status}).</span>
      </div>
      {booking.staff_notes && (
        <div>
          <strong style={{ color: 'var(--text)' }}>Catatan Staf ({booking.handled_by || 'Tim BK'}):</strong>{' '}
          {booking.staff_notes}
        </div>
      )}
    </div>
  );
}

function ScheduleFields({
  confirmedDate,
  confirmedSlot,
  timeSlots,
  isReschedule,
  onChange,
}: Readonly<{
  confirmedDate: string;
  confirmedSlot: string;
  timeSlots: string[];
  isReschedule: boolean;
  onChange: (patch: Partial<ResponseFormState>) => void;
}>) {
  return (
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
        {isReschedule && (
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
        onChange={(e) => onChange({ confirmedDate: e.target.value })}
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
                onClick={() => onChange({ confirmedSlot: slot })}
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
  );
}

function ResponseForm({
  responseStatus,
  confirmedDate,
  confirmedSlot,
  staffNotes,
  timeSlots,
  saving,
  isReschedule,
  onChange,
  onSubmit,
}: Readonly<Omit<Props, 'booking' | 'feedback'>>) {
  const isConfirm = responseStatus === 'Dikonfirmasi';
  const scheduleIncomplete = isConfirm && (!confirmedDate || !confirmedSlot);

  return (
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: '1rem' }}>
      <div>
        <span style={{ display: 'block', fontSize: '0.775rem', fontWeight: 800, color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.5rem' }}>
          Respons Konselor / Staf BK
        </span>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} role="group" aria-label="Pilih tindakan status booking">
          {RESPONSE_OPTIONS.map((opt) => {
            const active = responseStatus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ responseStatus: opt.id })}
                className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.775rem', padding: '0.4rem 0.75rem' }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {isConfirm && (
        <ScheduleFields
          confirmedDate={confirmedDate}
          confirmedSlot={confirmedSlot}
          timeSlots={timeSlots}
          isReschedule={isReschedule}
          onChange={onChange}
        />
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
          placeholder={getNotesPlaceholder(responseStatus)}
          value={staffNotes}
          onChange={(e) => onChange({ staffNotes: e.target.value })}
          style={{ width: '100%', fontSize: '0.825rem', lineHeight: 1.55 }}
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        disabled={saving || scheduleIncomplete}
        style={{ width: '100%', padding: '0.65rem 1rem', fontSize: '0.85rem', fontWeight: 700 }}
      >
        {getSubmitLabel(responseStatus, saving, isReschedule)}
      </button>
    </form>
  );
}

// [PBI-18 UPDATE Staff] Panel Respons: Konfirmasi / Reschedule / Selesai / Batalkan
export default function BookingResponseSection({ booking, feedback, ...formProps }: Readonly<Props>) {
  return (
    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.15rem' }}>
      <div aria-live="polite" aria-atomic="true">
        {feedback && <FeedbackBanner feedback={feedback} />}
      </div>

      {isFinalStatus(booking.status) ? <FinalStatusNotice booking={booking} /> : <ResponseForm {...formProps} />}
    </div>
  );
}
