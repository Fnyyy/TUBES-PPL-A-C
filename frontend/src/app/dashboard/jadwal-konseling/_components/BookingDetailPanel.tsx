'use client';

import type { ReactNode, Ref } from 'react';
import type { CounselingBooking } from '@/lib/api';
import { CheckIcon, ClockIcon, MessageSquareIcon, UsersIcon } from '@/components/Icons';
import { cardStyle, fmtDate, getStatusStyle } from './bookingUtils';

const dtStyle = { fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' } as const;
const iconRowStyle = { margin: '0.2rem 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' } as const;

function DetailItem({ label, labelColor, children }: Readonly<{ label: string; labelColor?: string; children: ReactNode }>) {
  return (
    <div>
      <dt style={labelColor ? { ...dtStyle, color: labelColor } : dtStyle}>{label}</dt>
      {children}
    </div>
  );
}

function StatusBadge({ booking }: Readonly<{ booking: CounselingBooking }>) {
  const st = getStatusStyle(booking.status);
  return (
    <span
      style={{
        fontSize: '0.75rem',
        fontWeight: 700,
        padding: '0.25rem 0.7rem',
        borderRadius: '9999px',
        background: st.bg,
        color: st.color,
        border: `1px solid ${st.border}`,
      }}
    >
      {booking.status}
    </span>
  );
}

function BookingDetailList({ booking }: Readonly<{ booking: CounselingBooking }>) {
  const confirmedSlotSuffix = booking.confirmed_slot ? ` · ${booking.confirmed_slot}` : '';

  return (
    <dl style={{ display: 'grid', gap: '0.75rem', margin: '0 0 1rem', fontSize: '0.85rem' }}>
      <DetailItem label="Status">
        <dd style={{ margin: '0.2rem 0 0' }}>
          <StatusBadge booking={booking} />
        </dd>
      </DetailItem>

      <DetailItem label="Jadwal Diajukan">
        <dd style={{ ...iconRowStyle, fontWeight: 600 }}>
          <ClockIcon size={14} aria-hidden="true" />
          <span>
            {fmtDate(booking.requested_date)} · {booking.requested_slot}
          </span>
        </dd>
      </DetailItem>

      {booking.confirmed_date && (
        <DetailItem label="Jadwal Dikonfirmasi" labelColor="#1d4ed8">
          <dd style={{ ...iconRowStyle, fontWeight: 600, color: '#1d4ed8' }}>
            <CheckIcon size={14} aria-hidden="true" />
            <span>
              {fmtDate(booking.confirmed_date)}
              {confirmedSlotSuffix}
            </span>
          </dd>
        </DetailItem>
      )}

      <DetailItem label="Mode Konsultasi">
        <dd style={iconRowStyle}>
          <MessageSquareIcon size={14} aria-hidden="true" />
          <span>{booking.session_mode}</span>
        </dd>
      </DetailItem>

      <DetailItem label="Preferensi Konselor">
        <dd style={iconRowStyle}>
          <UsersIcon size={14} aria-hidden="true" />
          <span>{booking.preferred_counselor || 'Siapa saja yang tersedia'}</span>
        </dd>
      </DetailItem>

      <DetailItem label="Kontak">
        <dd style={{ margin: '0.2rem 0 0' }}>{booking.student_contact || '-'}</dd>
      </DetailItem>

      <DetailItem label="Catatan / Topik Siswa">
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
          {booking.notes || 'Tidak ada catatan tambahan.'}
        </dd>
      </DetailItem>
    </dl>
  );
}

type Props = {
  booking: CounselingBooking;
  headingRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
  children: ReactNode;
};

export default function BookingDetailPanel({ booking, headingRef, onClose, children }: Readonly<Props>) {
  return (
    <aside aria-labelledby="booking-detail-heading" style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', paddingBottom: '0.9rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
        <div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
            {booking.booking_code}
          </span>
          <h2
            id="booking-detail-heading"
            ref={headingRef}
            tabIndex={-1}
            style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.15rem 0 0', color: 'var(--text)' }}
          >
            {booking.student_name}
          </h2>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onClose} style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}>
          Tutup
        </button>
      </div>

      <BookingDetailList booking={booking} />

      {children}
    </aside>
  );
}
