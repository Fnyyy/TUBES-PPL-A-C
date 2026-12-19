import type { DashboardReport } from '@/lib/api';

const EMERGENCY_OVERDUE_MS = 24 * 60 * 60 * 1000;

// PBI-01: laporan Parah yang belum selesai ditangani (Pending/Investigating)
export const isEmergency = (r: DashboardReport) =>
  r.severity === 'Parah' && (r.status === 'Pending' || r.status === 'Investigating');

// PBI-01: darurat yang masih Pending lebih dari 24 jam sejak dibuat
export const isEmergencyOverdue = (r: DashboardReport) =>
  r.severity === 'Parah' &&
  r.status === 'Pending' &&
  Date.now() - new Date(r.created_at).getTime() > EMERGENCY_OVERDUE_MS;

export const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const getCategoryName = (report: DashboardReport) =>
  typeof report.category === 'object' ? report.category.name : report.category;

export const getSeverityLabel = (severity: string | null, fallback: string) =>
  severity === 'Parah' ? 'Darurat' : severity || fallback;

const STATUS_BADGE_CLASS: Record<string, string> = {
  Pending: 'badge-pending',
  Investigating: 'badge-investigating',
  Ditanggapi: 'badge-ditanggapi',
};

export function StatusBadge({ status }: Readonly<{ status: DashboardReport['status'] }>) {
  const className = STATUS_BADGE_CLASS[status] ?? 'badge-neutral';
  return <span className={`badge ${className}`}>{status}</span>;
}

export const sectionLabelStyle = {
  fontSize: '0.8rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  marginBottom: '0.4rem',
  textTransform: 'uppercase',
} as const;
