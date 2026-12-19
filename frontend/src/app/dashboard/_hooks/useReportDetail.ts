'use client';

import { useState } from 'react';
import { api, DashboardReport, extractApiError } from '@/lib/api';

// PBI-02: penampil bukti aman (blob dari endpoint terautentikasi)
function useEvidence() {
  const [evidenceUrl, setEvidenceUrl] = useState<string | null>(null);
  const [evidenceType, setEvidenceType] = useState<string>('');
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);

  const resetEvidence = () => {
    setEvidenceUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setEvidenceType('');
    setEvidenceError(null);
  };

  const loadEvidence = async (id: number) => {
    setEvidenceLoading(true);
    setEvidenceError(null);
    try {
      const blob = await api.getReportEvidence(id);
      resetEvidence();
      setEvidenceType(blob.type);
      setEvidenceUrl(URL.createObjectURL(blob));
    } catch {
      setEvidenceError('Bukti tidak dapat dimuat atau Anda tidak memiliki akses.');
    } finally {
      setEvidenceLoading(false);
    }
  };

  return { evidenceUrl, evidenceType, evidenceLoading, evidenceError, resetEvidence, loadEvidence };
}

export type EvidenceState = ReturnType<typeof useEvidence>;

/**
 * State modal rincian laporan: detail, ubah status, tanggapan/memo internal, dan bukti.
 * `onReportChanged` dipanggil setelah status/tanggapan tersimpan agar daftar & ringkasan dimuat ulang.
 */
export function useReportDetail(onReportChanged: () => void) {
  const [selectedReport, setSelectedReport] = useState<DashboardReport | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // PBI-03: buka modal lalu muat detail lengkap (riwayat tanggapan & memo internal)
  const [detailLoading, setDetailLoading] = useState(false);
  // PBI-03: true = memo rujukan internal untuk sesama konselor
  const [replyInternal, setReplyInternal] = useState(false);
  const evidence = useEvidence();

  const refreshReportDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const res = await api.getReportDetail(id);
      setSelectedReport((current) => (current && current.id === id ? res.data : current));
    } catch {
      // tetap tampilkan data ringkas dari tabel
    } finally {
      setDetailLoading(false);
    }
  };

  const afterAction = (id: number) => {
    onReportChanged();
    refreshReportDetail(id);
  };

  const closeReport = () => {
    evidence.resetEvidence();
    setSelectedReport(null);
  };

  const openReport = (report: DashboardReport) => {
    evidence.resetEvidence();
    setSelectedReport(report);
    setActionSuccess(null);
    setActionError(null);
    refreshReportDetail(report.id);
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedReport) return;
    setUpdatingStatus(true);
    setActionError(null);
    try {
      await api.updateReportStatus(selectedReport.id, newStatus);
      setActionSuccess(`Status berhasil diperbarui menjadi ${newStatus}`);
      setSelectedReport({ ...selectedReport, status: newStatus as DashboardReport['status'] });
      afterAction(selectedReport.id);
    } catch (err) {
      setActionError(`Gagal memperbarui status: ${extractApiError(err)}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !replyMessage.trim()) return;
    setReplyLoading(true);
    setActionError(null);
    try {
      await api.respondToReport(selectedReport.id, replyMessage.trim(), replyInternal);
      setActionSuccess(
        replyInternal
          ? 'Memo rujukan internal tersimpan (tidak terlihat oleh pelapor).'
          : 'Tanggapan berhasil dikirim dan dapat dilihat oleh pelapor.',
      );
      setReplyMessage('');
      afterAction(selectedReport.id);
    } catch (err) {
      setActionError(`Gagal mengirim catatan: ${extractApiError(err)}`);
    } finally {
      setReplyLoading(false);
    }
  };

  return {
    selectedReport,
    replyMessage,
    setReplyMessage,
    replyInternal,
    setReplyInternal,
    updatingStatus,
    replyLoading,
    detailLoading,
    actionSuccess,
    actionError,
    evidence,
    openReport,
    closeReport,
    handleUpdateStatus,
    handleSendResponse,
  };
}

export type ReportDetailState = ReturnType<typeof useReportDetail>;
