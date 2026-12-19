'use client';

import { SearchIcon } from '@/components/Icons';
import type { ReportsState, SourceFilter } from '../_hooks/useReports';

const STATUS_FILTERS = [
  { id: 'all', label: 'Semua Laporan' },
  { id: 'Pending', label: 'Pending' },
  { id: 'Investigating', label: 'Investigating' },
  { id: 'Ditanggapi', label: 'Ditanggapi' },
];

const selectStyle = { width: 'auto', fontSize: '0.8rem', padding: '0.45rem 0.75rem' } as const;

// Filter status, kanal, urgensi, dan pencarian debounced
export default function ReportFilters({ reports }: Readonly<{ reports: ReportsState }>) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {STATUS_FILTERS.map((item) => (
          <button
            key={item.id}
            onClick={() => reports.handleStatusFilter(item.id)}
            className={`btn ${reports.filterStatus === item.id ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* PBI-01: filter kanal pelaporan & urgensi */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <select
          className="form-input"
          aria-label="Filter kanal pelaporan"
          value={reports.filterSource}
          onChange={(e) => reports.handleSourceFilter(e.target.value as SourceFilter)}
          style={selectStyle}
        >
          <option value="all">Semua Kanal</option>
          <option value="public">Publik / Independen</option>
          <option value="school">Sekolah Mitra</option>
        </select>
        <select
          className="form-input"
          aria-label="Filter tingkat urgensi"
          value={reports.filterSeverity}
          onChange={(e) => reports.handleSeverityFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">Semua Urgensi</option>
          <option value="Ringan">Ringan</option>
          <option value="Sedang">Sedang</option>
          <option value="Parah">Darurat</option>
        </select>
      </div>

      <div style={{ minWidth: '260px' }}>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Cari kode tiket, pelaku..."
            value={reports.searchQuery}
            onChange={(e) => reports.handleSearchChange(e.target.value)}
            style={{ paddingLeft: '2.25rem', fontSize: '0.85rem' }}
          />
          <SearchIcon
            size={15}
            style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}
          />
        </div>
      </div>
    </div>
  );
}
