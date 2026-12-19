'use client';

import type { BookingCounts } from '@/lib/api';
import { SearchIcon } from '@/components/Icons';
import { cardStyle, STATUS_TABS, StatusFilter } from './bookingUtils';

type Props = {
  counts: BookingCounts;
  statusFilter: StatusFilter;
  search: string;
  dateFilter: string;
  onStatusChange: (status: StatusFilter) => void;
  onSearchChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onReset: () => void;
};

export default function BookingFilters({
  counts,
  statusFilter,
  search,
  dateFilter,
  onStatusChange,
  onSearchChange,
  onDateChange,
  onReset,
}: Readonly<Props>) {
  const hasActiveFilter = Boolean(search || dateFilter || statusFilter !== 'all');

  return (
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
                onClick={() => onStatusChange(tab.id)}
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
              onChange={(e) => onSearchChange(e.target.value)}
              style={{ paddingLeft: '2.25rem', fontSize: '0.825rem' }}
            />
          </div>

          <input
            type="date"
            aria-label="Filter tanggal diajukan"
            className="form-input"
            value={dateFilter}
            onChange={(e) => onDateChange(e.target.value)}
            style={{ width: 'auto', fontSize: '0.825rem' }}
          />

          {hasActiveFilter && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onReset}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
