'use client';

import type { ReactNode } from 'react';
import type { DashboardReport, ReportResponseItem } from '@/lib/api';
import type { EvidenceState, ReportDetailState } from '../_hooks/useReportDetail';
import { getCategoryName, getSeverityLabel, sectionLabelStyle, StatusBadge } from './dashboardUtils';

const REPORT_STATUSES = ['Pending', 'Investigating', 'Ditanggapi'];

const REPLY_TARGETS = [
  { internal: false, label: 'Tanggapan ke pelapor' },
  { internal: true, label: 'Memo internal konselor' },
];

const mutedTextStyle = { fontSize: '0.8rem', color: 'var(--text-muted)' } as const;

const formatSource = (report: DashboardReport) =>
  report.source === 'school' ? `Sekolah Mitra — ${report.institution?.name || '-'}` : 'Publik / Independen';

const formatIncidentDate = (date: string | null) => (date ? new Date(date).toLocaleDateString('id-ID') : '-');

function InfoItem({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div>
      <span style={{ color: 'var(--text-muted)' }}>{label}</span> {children}
    </div>
  );
}

function ActionMessages({ success, error }: Readonly<{ success: string | null; error: string | null }>) {
  const boxStyle = { padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.25rem', fontSize: '0.85rem' } as const;
  return (
    <>
      {success && (
        <div style={{ ...boxStyle, background: 'var(--success-subtle)', border: '1px solid #bbf7d0', color: 'var(--success)' }}>{success}</div>
      )}
      {error && (
        <div role="alert" style={{ ...boxStyle, background: '#fef2f2', border: '1px solid #fecaca', color: 'var(--danger)' }}>
          {error}
        </div>
      )}
    </>
  );
}

function ReportInfoGrid({ report }: Readonly<{ report: DashboardReport }>) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '0.85rem',
        marginBottom: '1.25rem',
        background: 'var(--bg-elevated)',
        padding: '1rem',
        borderRadius: 'var(--radius-sm)',
        fontSize: '0.85rem',
      }}
    >
      <InfoItem label="Kategori:">
        <strong>{getCategoryName(report)}</strong>
      </InfoItem>
      <InfoItem label="Status Saat Ini:">
        <StatusBadge status={report.status} />
      </InfoItem>
      <InfoItem label="Pelaku Terduga:">
        <strong>{report.perpetrator_name || '-'}</strong>
      </InfoItem>
      <InfoItem label="Lokasi:">
        <strong>{report.incident_location || '-'}</strong>
      </InfoItem>
      {/* PBI-03: tag routing kasus & urgensi */}
      <InfoItem label="Kanal:">
        <strong>{formatSource(report)}</strong>
      </InfoItem>
      <InfoItem label="Urgensi:">
        <strong>{getSeverityLabel(report.severity, '-')}</strong>
      </InfoItem>
      <InfoItem label="Tanggal Kejadian:">
        <strong>{formatIncidentDate(report.incident_date)}</strong>
      </InfoItem>
      <InfoItem label="Dilaporkan:">
        <strong>{new Date(report.created_at).toLocaleString('id-ID')}</strong>
      </InfoItem>
    </div>
  );
}

function EvidenceViewer({ evidence, onLoad }: Readonly<{ evidence: EvidenceState; onLoad: () => void }>) {
  if (!evidence.evidenceUrl) {
    return (
      <button
        type="button"
        className="btn btn-secondary"
        disabled={evidence.evidenceLoading}
        onClick={onLoad}
        style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
      >
        {evidence.evidenceLoading ? 'Memuat bukti...' : 'Lihat Bukti'}
      </button>
    );
  }

  if (evidence.evidenceType === 'application/pdf') {
    return (
      <a href={evidence.evidenceUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
        Buka dokumen PDF bukti
      </a>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- blob URL privat
    <img
      src={evidence.evidenceUrl}
      alt="Bukti lampiran laporan"
      style={{ maxWidth: '100%', maxHeight: 360, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', objectFit: 'contain' }}
    />
  );
}

// PBI-02: Lampiran bukti (diambil lewat endpoint terautentikasi)
function EvidenceSection({ reportId, evidence }: Readonly<{ reportId: number; evidence: EvidenceState }>) {
  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <div style={sectionLabelStyle}>Lampiran Bukti:</div>
      <EvidenceViewer evidence={evidence} onLoad={() => evidence.loadEvidence(reportId)} />
      {evidence.evidenceError && <p style={{ fontSize: '0.8rem', color: 'var(--danger)', marginTop: '0.4rem' }}>{evidence.evidenceError}</p>}
    </div>
  );
}

function ResponseItem({ resp }: Readonly<{ resp: ReportResponseItem }>) {
  const internal = Boolean(resp.is_internal);
  return (
    <div
      style={{
        padding: '0.75rem 1rem',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border)',
        borderLeft: `4px solid ${internal ? '#f59e0b' : 'var(--primary)'}`,
        background: internal ? '#fffbeb' : '#ffffff',
        fontSize: '0.85rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '0.5rem',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          marginBottom: '0.3rem',
        }}
      >
        <span>
          <strong>{resp.user?.name || 'Konselor'}</strong>
          {internal ? ' · Memo internal (tidak terlihat pelapor)' : ' · Tanggapan ke pelapor'}
        </span>
        <span>{new Date(resp.created_at).toLocaleString('id-ID')}</span>
      </div>
      <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{resp.message}</div>
    </div>
  );
}

function ResponseHistoryBody({ responses, loading }: Readonly<{ responses: ReportResponseItem[] | undefined; loading: boolean }>) {
  if (loading && !responses) return <div style={mutedTextStyle}>Memuat riwayat...</div>;
  if (!responses || responses.length === 0) return <div style={mutedTextStyle}>Belum ada tanggapan atau memo.</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      {responses.map((resp) => (
        <ResponseItem key={resp.id} resp={resp} />
      ))}
    </div>
  );
}

function StatusActions({
  currentStatus,
  updating,
  onUpdate,
}: Readonly<{ currentStatus: string; updating: boolean; onUpdate: (status: string) => void }>) {
  return (
    <div style={{ marginBottom: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
      <label className="form-label">Ubah Status Tindak Lanjut</label>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {REPORT_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            disabled={updating || currentStatus === st}
            onClick={() => onUpdate(st)}
            className={`btn ${currentStatus === st ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
          >
            Set {st}
          </button>
        ))}
      </div>
    </div>
  );
}

const getSubmitLabel = (loading: boolean, internal: boolean) => {
  if (loading) return 'Mengirim...';
  return internal ? 'Simpan Memo Internal' : 'Kirim Catatan Konselor';
};

function ResponseForm({ detail }: Readonly<{ detail: ReportDetailState }>) {
  const { replyInternal, replyMessage, replyLoading } = detail;
  return (
    <form onSubmit={detail.handleSendResponse} style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
      <label className="form-label">{replyInternal ? 'Tulis Memo Rujukan Internal' : 'Tulis Catatan / Tindak Lanjut untuk Pelapor'}</label>
      {/* PBI-03: pilih tujuan catatan */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
        {REPLY_TARGETS.map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => detail.setReplyInternal(opt.internal)}
            className={`btn ${replyInternal === opt.internal ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}
            aria-pressed={replyInternal === opt.internal}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <textarea
        className="form-textarea"
        rows={3}
        placeholder={
          replyInternal
            ? 'Contoh: Rujuk ke psikolog mitra, koordinasi dengan wali kelas 11B...'
            : 'Tuliskan rekomendasi atau langkah perlindungan yang diambil oleh tim BK...'
        }
        value={replyMessage}
        onChange={(e) => detail.setReplyMessage(e.target.value)}
        required
        style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}
      />
      <button type="submit" className="btn btn-primary" disabled={replyLoading || !replyMessage.trim()} style={{ fontSize: '0.825rem' }}>
        {getSubmitLabel(replyLoading, replyInternal)}
      </button>
    </form>
  );
}

// Detail & Response Modal
export default function ReportDetailModal({ detail, report }: Readonly<{ detail: ReportDetailState; report: DashboardReport }>) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
      onClick={detail.closeReport}
    >
      <div
        className="card"
        style={{ maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '2rem' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid var(--border)',
            paddingBottom: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600 }}>RINCIAN LAPORAN</span>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, fontFamily: 'monospace', color: 'var(--primary)' }}>
              {report.tracking_code}
            </h3>
          </div>
          <button type="button" onClick={detail.closeReport} className="btn btn-secondary" style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}>
            ✕ Tutup
          </button>
        </div>

        <ActionMessages success={detail.actionSuccess} error={detail.actionError} />

        <ReportInfoGrid report={report} />

        <div style={{ marginBottom: '1.5rem' }}>
          <div style={sectionLabelStyle}>Kronologi Laporan:</div>
          <div
            style={{
              padding: '1rem',
              background: '#ffffff',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.875rem',
              lineHeight: 1.7,
            }}
          >
            {report.description}
          </div>
        </div>

        {report.photo_path && <EvidenceSection reportId={report.id} evidence={detail.evidence} />}

        {/* PBI-03: Riwayat tanggapan & memo rujukan internal */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={sectionLabelStyle}>Riwayat Tindak Lanjut:</div>
          <ResponseHistoryBody responses={report.responses} loading={detail.detailLoading} />
        </div>

        <StatusActions currentStatus={report.status} updating={detail.updatingStatus} onUpdate={detail.handleUpdateStatus} />

        <ResponseForm detail={detail} />
      </div>
    </div>
  );
}
