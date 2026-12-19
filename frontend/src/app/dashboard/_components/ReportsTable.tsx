'use client';

import type { DashboardReport } from '@/lib/api';
import { FileTextIcon } from '@/components/Icons';
import type { ReportsState } from '../_hooks/useReports';
import { getCategoryName, getSeverityLabel, StatusBadge } from './dashboardUtils';

const thStyle = {
  padding: '0.85rem 1.25rem',
  fontWeight: 700,
  fontSize: '0.75rem',
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
} as const;

const cellStyle = { padding: '1rem 1.25rem' } as const;

const TABLE_HEADERS = ['Kode Tiket', 'Kanal', 'Kategori', 'Urgensi', 'Status', 'Tanggal'];

// PBI-01: kanal pelaporan (routing kasus)
function SourceBadge({ report }: Readonly<{ report: DashboardReport }>) {
  if (report.source === 'school') {
    return (
      <span className="badge badge-neutral" title="Laporan terafiliasi sekolah mitra">
        {report.institution?.name || 'Sekolah Mitra'}
      </span>
    );
  }
  return (
    <span className="badge badge-neutral" title="Laporan umum/independen">
      Publik
    </span>
  );
}

function ReportRow({ report, onOpen }: Readonly<{ report: DashboardReport; onOpen: (r: DashboardReport) => void }>) {
  return (
    <tr style={{ borderBottom: '1px solid var(--border)' }}>
      <td style={{ ...cellStyle, fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary)' }}>{report.tracking_code}</td>
      <td style={cellStyle}>
        <SourceBadge report={report} />
      </td>
      <td style={cellStyle}>{getCategoryName(report)}</td>
      <td style={cellStyle}>
        <span className="badge badge-neutral">{getSeverityLabel(report.severity, 'Normal')}</span>
      </td>
      <td style={cellStyle}>
        <StatusBadge status={report.status} />
      </td>
      <td style={{ ...cellStyle, color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        {new Date(report.created_at).toLocaleDateString('id-ID')}
      </td>
      <td style={{ ...cellStyle, textAlign: 'right' }}>
        <button onClick={() => onOpen(report)} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.775rem' }}>
          Kelola &rarr;
        </button>
      </td>
    </tr>
  );
}

function ReportsBody({
  loading,
  reports,
  onOpen,
}: Readonly<{ loading: boolean; reports: DashboardReport[]; onOpen: (r: DashboardReport) => void }>) {
  if (loading) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Memuat daftar laporan...
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <FileTextIcon size={32} style={{ color: 'var(--text-dim)', marginBottom: '0.75rem' }} />
        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>Tidak ada laporan</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
          Belum ada data laporan yang sesuai dengan kriteria filter saat ini.
        </div>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
        <thead>
          <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
            {TABLE_HEADERS.map((label) => (
              <th key={label} style={thStyle}>
                {label}
              </th>
            ))}
            <th style={{ ...thStyle, textAlign: 'right' }}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((r) => (
            <ReportRow key={r.id} report={r} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

// PBI-01: kontrol pagination
function ReportsPagination({ meta, onPage }: Readonly<{ meta: ReportsState['reportMeta']; onPage: (page: number) => void }>) {
  const pagerButtonStyle = { padding: '0.4rem 0.9rem', fontSize: '0.8rem' } as const;
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
        padding: '0.85rem 1.25rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        Halaman {meta.currentPage} dari {meta.lastPage} ({meta.total} laporan)
      </span>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button
          type="button"
          className="btn btn-secondary"
          style={pagerButtonStyle}
          disabled={meta.currentPage <= 1}
          onClick={() => onPage(meta.currentPage - 1)}
        >
          &larr; Sebelumnya
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          style={pagerButtonStyle}
          disabled={meta.currentPage >= meta.lastPage}
          onClick={() => onPage(meta.currentPage + 1)}
        >
          Berikutnya &rarr;
        </button>
      </div>
    </div>
  );
}

type Props = { reports: ReportsState; onOpen: (r: DashboardReport) => void };

export default function ReportsTable({ reports, onOpen }: Readonly<Props>) {
  const showPagination = !reports.loading && reports.reportMeta.total > 0;
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <ReportsBody loading={reports.loading} reports={reports.reports} onOpen={onOpen} />
      {showPagination && <ReportsPagination meta={reports.reportMeta} onPage={reports.goToReportPage} />}
    </div>
  );
}
