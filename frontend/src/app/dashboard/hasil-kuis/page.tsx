'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, extractApiError, HasilKuis, HasilKuisStatistik } from '@/lib/api';
import {
  ActivityIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckIcon,
  PencilIcon,
  TrashIcon,
} from '@/components/Icons';

const KATEGORI_OPTIONS = [
  'Indikasi Kuat Perundungan',
  'Kemungkinan Konflik Interpersonal',
];

type Period = 'week' | 'month' | 'all';
type Feedback = { type: 'success' | 'error'; text: string };

export default function HasilKuisPage() {
  const router = useRouter();
  const [period, setPeriod] = useState<Period>('all');
  const [stats, setStats] = useState<HasilKuisStatistik | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Modal koreksi kategori
  const [editing, setEditing] = useState<HasilKuis | null>(null);
  const [kategoriInput, setKategoriInput] = useState(KATEGORI_OPTIONS[0]);
  const [saving, setSaving] = useState(false);

  // Retensi bulk delete
  const [beforeDate, setBeforeDate] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('youtheal_token');
    if (!token) {
      router.push('/login');
      return;
    }
    loadStats('all');
  }, []);

  const loadStats = async (selectedPeriod: Period = period) => {
    setLoading(true);
    try {
      const res = await api.getAdminQuizStats(selectedPeriod);
      setStats(res);
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err) });
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (nextPeriod: Period) => {
    setPeriod(nextPeriod);
    loadStats(nextPeriod);
  };

  const openEdit = (item: HasilKuis) => {
    setEditing(item);
    setKategoriInput(item.kategori_hasil);
    setFeedback(null);
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback(null);

    try {
      await api.updateQuizResultCategory(editing.id, kategoriInput);
      setFeedback({ type: 'success', text: 'Kategori hasil kuis berhasil diperbarui.' });
      setEditing(null);
      await loadStats();
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleRetentionDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!beforeDate) return;

    const confirmed = window.confirm(
      `Hapus seluruh riwayat hasil kuis sebelum ${beforeDate}? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setFeedback(null);
    try {
      const res = await api.deleteQuizResultsBefore(beforeDate);
      setFeedback({ type: 'success', text: res.message });
      setBeforeDate('');
      await loadStats();
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err) });
    } finally {
      setDeleting(false);
    }
  };

  const formatTanggal = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="container" style={{ padding: '7rem 1.5rem 5rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.5rem',
          borderBottom: '1px solid var(--border)',
          paddingBottom: '1.25rem',
        }}
      >
        <div>
          <Link
            href="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              marginBottom: '0.65rem',
            }}
          >
            <ArrowLeftIcon size={14} />
            Kembali ke Dashboard Laporan
          </Link>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Statistik &amp; Riwayat Kuis</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Rekap agregat hasil deteksi dini secara anonim beserta manajemen retensi data.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {[
            { id: 'all' as Period, label: 'Semua Waktu' },
            { id: 'month' as Period, label: '30 Hari' },
            { id: 'week' as Period, label: '7 Hari' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handlePeriodChange(tab.id)}
              className={`btn ${period === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          style={{
            background: feedback.type === 'success' ? 'var(--success-subtle)' : 'var(--danger-subtle)',
            border: `1px solid ${feedback.type === 'success' ? '#bbf7d0' : '#fecdd3'}`,
            color: feedback.type === 'success' ? 'var(--success)' : 'var(--danger)',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1.25rem',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          {feedback.type === 'success' ? <CheckIcon size={16} /> : <AlertTriangleIcon size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Stat Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1.5rem',
        }}
      >
        <div className="card" style={{ padding: '1.1rem 1.25rem' }}>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1.2 }}>
            {stats?.total ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Total Pengerjaan Kuis
          </div>
        </div>

        {(stats?.breakdown ?? []).map((item) => {
          const isIndikasi = item.kategori === KATEGORI_OPTIONS[0];
          return (
            <div key={item.kategori} className="card" style={{ padding: '1.1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <span
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 800,
                    color: isIndikasi ? 'var(--danger)' : 'var(--success)',
                    lineHeight: 1.2,
                  }}
                >
                  {item.persentase}%
                </span>
                <span className="badge badge-neutral">{item.jumlah} entri</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '0.25rem' }}>
                {item.kategori}
              </div>
              <div
                style={{
                  marginTop: '0.6rem',
                  height: '6px',
                  borderRadius: '999px',
                  background: 'var(--bg-elevated)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${item.persentase}%`,
                    height: '100%',
                    background: isIndikasi ? 'var(--danger)' : 'var(--success)',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Retensi Data (Bulk Delete) */}
      <div className="card" style={{ padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
        <form
          onSubmit={handleRetentionDelete}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.95rem' }}>
              <ActivityIcon size={16} />
              <span>Kebijakan Retensi Data</span>
            </div>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Hapus massal catatan hasil kuis yang lebih lama dari tanggal batas retensi.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              type="date"
              className="form-input"
              value={beforeDate}
              onChange={(e) => setBeforeDate(e.target.value)}
              required
              style={{ width: 'auto', fontSize: '0.825rem' }}
            />
            <button
              type="submit"
              className="btn btn-danger"
              disabled={deleting || !beforeDate}
              style={{ fontSize: '0.8rem', padding: '0.55rem 0.95rem' }}
            >
              <TrashIcon size={14} />
              {deleting ? 'Menghapus...' : 'Hapus Data Lama'}
            </button>
          </div>
        </form>
      </div>

      {/* Tabel Riwayat Anonim */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Memuat statistik hasil kuis...
          </div>
        ) : !stats || stats.data.length === 0 ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>Belum ada riwayat hasil kuis</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
              Data akan tercatat otomatis saat pengguna menyelesaikan kuis di beranda.
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>ID</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Tanggal</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Skor</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Kategori Hasil</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {stats.data.map((item) => {
                  const isIndikasi = item.kategori_hasil === KATEGORI_OPTIONS[0];
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.9rem 1.25rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary)' }}>
                        #{item.id}
                      </td>
                      <td style={{ padding: '0.9rem 1.25rem', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                        {formatTanggal(item.tanggal)}
                      </td>
                      <td style={{ padding: '0.9rem 1.25rem', fontWeight: 600 }}>
                        {item.skor_total} / {item.skor_maksimal}
                      </td>
                      <td style={{ padding: '0.9rem 1.25rem' }}>
                        <span className={`badge ${isIndikasi ? 'badge-pending' : 'badge-resolved'}`}>
                          {item.kategori_hasil}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1.25rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          <PencilIcon size={13} />
                          Koreksi
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Koreksi Kategori */}
      {editing && (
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
          onClick={() => setEditing(null)}
        >
          <div
            className="card"
            style={{ maxWidth: '480px', width: '100%', padding: '2rem' }}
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
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                  MAINTENANCE ENTRI #{editing.id}
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>Koreksi Kategori Hasil</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
              >
                ✕ Tutup
              </button>
            </div>

            <form onSubmit={handleUpdateCategory}>
              <div className="form-group">
                <label className="form-label">Kategori Hasil</label>
                <select
                  className="form-select"
                  value={kategoriInput}
                  onChange={(e) => setKategoriInput(e.target.value)}
                  style={{ fontSize: '0.875rem' }}
                >
                  {KATEGORI_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.5rem',
                  borderTop: '1px solid var(--border)',
                  paddingTop: '1.25rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.825rem' }}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ fontSize: '0.825rem' }}>
                  {saving ? 'Menyimpan...' : 'Simpan Koreksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
