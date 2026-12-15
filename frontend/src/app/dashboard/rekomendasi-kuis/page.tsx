'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, extractApiError, KATEGORI_HASIL_OPTIONS, RekomendasiKuis } from '@/lib/api';
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from '@/components/Icons';

type FormState = {
  hasil: string;
  judul: string;
  pesan: string;
  cta_label: string;
  cta_url: string;
  status: 'aktif' | 'nonaktif';
};

const EMPTY_FORM: FormState = {
  hasil: KATEGORI_HASIL_OPTIONS[0],
  judul: '',
  pesan: '',
  cta_label: '',
  cta_url: '',
  status: 'aktif',
};

type Feedback = { type: 'success' | 'error'; text: string };

export default function RekomendasiKuisPage() {
  const router = useRouter();
  const [items, setItems] = useState<RekomendasiKuis[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RekomendasiKuis | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('youtheal_token');
    if (!token) {
      router.push('/login');
      return;
    }
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminRekomendasi();
      setItems(res.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err) });
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFeedback(null);
    setModalOpen(true);
  };

  const openEdit = (item: RekomendasiKuis) => {
    setEditing(item);
    setForm({
      hasil: item.hasil,
      judul: item.judul || '',
      pesan: item.pesan,
      cta_label: item.cta_label || '',
      cta_url: item.cta_url || '',
      status: item.status,
    });
    setFeedback(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      hasil: form.hasil,
      judul: form.judul.trim() || null,
      pesan: form.pesan.trim(),
      cta_label: form.cta_label.trim() || null,
      cta_url: form.cta_url.trim() || null,
      status: form.status,
    };

    try {
      if (editing) {
        await api.updateRekomendasi(editing.id, payload);
        setFeedback({ type: 'success', text: 'Pesan rekomendasi berhasil diperbarui.' });
      } else {
        await api.createRekomendasi(payload);
        setFeedback({ type: 'success', text: 'Pesan rekomendasi berhasil ditambahkan.' });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item: RekomendasiKuis) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const nextStatus = item.status === 'aktif' ? 'nonaktif' : 'aktif';
      await api.updateRekomendasi(item.id, { status: nextStatus });
      setFeedback({ type: 'success', text: `Pesan berhasil di-set ${nextStatus}.` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: RekomendasiKuis) => {
    const confirmed = window.confirm(
      `Hapus pesan rekomendasi untuk "${item.hasil}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    setFeedback(null);
    try {
      await api.deleteRekomendasi(item.id);
      setFeedback({ type: 'success', text: 'Pesan rekomendasi berhasil dihapus.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = items.filter((i) => i.status === 'aktif').length;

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
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Pesan Rekomendasi Hasil Kuis</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Atur pesan tindak lanjut dan tombol aksi yang tampil setelah siswa menyelesaikan kuis.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-primary">
          <PlusIcon size={16} />
          Tambah Rekomendasi
        </button>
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1.5rem',
        }}
      >
        {[
          { label: 'Total Pesan', value: items.length },
          { label: 'Pesan Aktif', value: activeCount },
          { label: 'Pesan Nonaktif', value: items.length - activeCount },
        ].map((stat) => (
          <div key={stat.label} className="card" style={{ padding: '1rem 1.25rem' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1.2 }}>
              {stat.value}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Memuat pesan rekomendasi...
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>Belum ada pesan rekomendasi</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
              Tambahkan minimal 1 pesan aktif untuk setiap kategori hasil kuis.
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Kategori Hasil</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Judul &amp; Pesan</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Tombol Aksi</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isIndikasi = item.hasil === KATEGORI_HASIL_OPTIONS[0];
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>
                      <td style={{ padding: '1rem 1.25rem', whiteSpace: 'nowrap' }}>
                        <span className={`badge ${isIndikasi ? 'badge-pending' : 'badge-resolved'}`}>
                          {item.hasil}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', maxWidth: '420px' }}>
                        {item.judul && <div style={{ fontWeight: 700, marginBottom: '0.3rem' }}>{item.judul}</div>}
                        <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                          {item.pesan}
                        </div>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {item.cta_label ? (
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text)' }}>{item.cta_label}</div>
                            <div style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{item.cta_url}</div>
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span className={`badge ${item.status === 'aktif' ? 'badge-resolved' : 'badge-neutral'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="btn btn-secondary"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          >
                            <PencilIcon size={13} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            disabled={busyId === item.id}
                            className="btn btn-secondary"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          >
                            {item.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            disabled={busyId === item.id}
                            className="btn btn-danger"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          >
                            <TrashIcon size={13} />
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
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
          onClick={() => setModalOpen(false)}
        >
          <div
            className="card"
            style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '2rem' }}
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
                  {editing ? 'EDIT REKOMENDASI' : 'REKOMENDASI BARU'}
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                  {editing ? 'Perbarui Pesan Rekomendasi' : 'Tambah Pesan Rekomendasi'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
              >
                ✕ Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Kategori Hasil Kuis</label>
                  <select
                    className="form-select"
                    value={form.hasil}
                    onChange={(e) => setForm({ ...form, hasil: e.target.value })}
                    style={{ fontSize: '0.875rem' }}
                  >
                    {KATEGORI_HASIL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as 'aktif' | 'nonaktif' })}
                    style={{ fontSize: '0.875rem' }}
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Judul Pesan (Opsional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  placeholder="Contoh: ⚠ Indikasi Kuat Perundungan"
                  style={{ fontSize: '0.875rem' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Isi Pesan Rekomendasi</label>
                <textarea
                  className="form-textarea"
                  rows={4}
                  value={form.pesan}
                  onChange={(e) => setForm({ ...form, pesan: e.target.value })}
                  placeholder="Tulis arahan tindak lanjut untuk siswa..."
                  required
                  style={{ fontSize: '0.875rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Teks Tombol Aksi (Opsional)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.cta_label}
                    onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                    placeholder="Contoh: Buat Laporan Sekarang"
                    style={{ fontSize: '0.875rem' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">URL Tujuan Tombol (Opsional)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.cta_url}
                    onChange={(e) => setForm({ ...form, cta_url: e.target.value })}
                    placeholder="Contoh: /report"
                    style={{ fontSize: '0.875rem' }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.5rem',
                  borderTop: '1px solid var(--border)',
                  paddingTop: '1.25rem',
                  marginTop: '0.25rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.825rem' }}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ fontSize: '0.825rem' }}>
                  {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Rekomendasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
