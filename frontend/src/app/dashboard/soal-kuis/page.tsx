'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, SoalKuis } from '@/lib/api';
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from '@/components/Icons';

type FormState = {
  pertanyaan: string;
  pilihan_a: string;
  pilihan_b: string;
  bobot_a: string;
  bobot_b: string;
  status: 'aktif' | 'nonaktif';
  urutan: string;
};

const EMPTY_FORM: FormState = {
  pertanyaan: '',
  pilihan_a: '',
  pilihan_b: '',
  bobot_a: '1',
  bobot_b: '0',
  status: 'aktif',
  urutan: '',
};

type Feedback = { type: 'success' | 'error'; text: string };

function extractError(err: unknown): string {
  const apiErr = err as {
    status?: number;
    data?: { message?: string; errors?: Record<string, string[]> };
  };

  if (apiErr?.data?.errors) {
    const first = Object.values(apiErr.data.errors).flat()[0];
    if (first) return first;
  }

  return apiErr?.data?.message || 'Terjadi kesalahan. Silakan coba lagi.';
}

export default function SoalKuisPage() {
  const router = useRouter();
  const [items, setItems] = useState<SoalKuis[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SoalKuis | null>(null);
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
      const res = await api.getAdminQuizQuestions();
      setItems(res.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: extractError(err) });
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const activeCount = items.filter((item) => item.status === 'aktif').length;
  const inactiveCount = items.length - activeCount;

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, urutan: String(items.length + 1) });
    setFeedback(null);
    setModalOpen(true);
  };

  const openEdit = (item: SoalKuis) => {
    setEditing(item);
    setForm({
      pertanyaan: item.pertanyaan,
      pilihan_a: item.pilihan_a,
      pilihan_b: item.pilihan_b,
      bobot_a: String(item.bobot_a),
      bobot_b: String(item.bobot_b),
      status: item.status,
      urutan: String(item.urutan),
    });
    setFeedback(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      pertanyaan: form.pertanyaan.trim(),
      pilihan_a: form.pilihan_a.trim(),
      pilihan_b: form.pilihan_b.trim(),
      bobot_a: Number(form.bobot_a),
      bobot_b: Number(form.bobot_b),
      status: form.status,
      urutan: Number(form.urutan) || 0,
    };

    try {
      if (editing) {
        await api.updateQuizQuestion(editing.id_soal, payload);
        setFeedback({ type: 'success', text: 'Soal kuis berhasil diperbarui.' });
      } else {
        await api.createQuizQuestion(payload);
        setFeedback({ type: 'success', text: 'Soal kuis berhasil ditambahkan.' });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: extractError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item: SoalKuis) => {
    setBusyId(item.id_soal);
    setFeedback(null);
    try {
      const nextStatus = item.status === 'aktif' ? 'nonaktif' : 'aktif';
      await api.updateQuizQuestion(item.id_soal, { status: nextStatus });
      setFeedback({ type: 'success', text: `Soal berhasil di-set ${nextStatus}.` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: extractError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: SoalKuis) => {
    const confirmed = window.confirm(
      `Hapus soal "${item.pertanyaan}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    setBusyId(item.id_soal);
    setFeedback(null);
    try {
      await api.deleteQuizQuestion(item.id_soal);
      setFeedback({ type: 'success', text: 'Soal kuis berhasil dihapus.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: extractError(err) });
    } finally {
      setBusyId(null);
    }
  };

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
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Kelola Soal Kuis</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Atur pertanyaan dan bobot jawaban widget deteksi dini bullying di beranda.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-primary">
          <PlusIcon size={16} />
          Tambah Soal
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
          { label: 'Total Soal', value: items.length },
          { label: 'Soal Aktif', value: activeCount },
          { label: 'Soal Nonaktif', value: inactiveCount },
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
            Memuat soal kuis...
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>Belum ada soal kuis</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
              Tambahkan minimal 3 soal aktif agar widget kuis tetap tampil.
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Urutan</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pertanyaan &amp; Pilihan</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id_soal} style={{ borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>
                    <td style={{ padding: '1rem 1.25rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary)' }}>
                      {item.urutan}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', maxWidth: '520px' }}>
                      <div style={{ fontWeight: 600, marginBottom: '0.45rem' }}>{item.pertanyaan}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
                        <div>A. {item.pilihan_a} <span className="badge badge-neutral">bobot {item.bobot_a}</span></div>
                        <div>B. {item.pilihan_b} <span className="badge badge-neutral">bobot {item.bobot_b}</span></div>
                      </div>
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
                          disabled={busyId === item.id_soal}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          {item.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          disabled={busyId === item.id_soal}
                          className="btn btn-danger"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          <TrashIcon size={13} />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                  {editing ? 'EDIT SOAL KUIS' : 'SOAL KUIS BARU'}
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                  {editing ? 'Perbarui Pertanyaan' : 'Tambah Pertanyaan'}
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
              <div className="form-group">
                <label className="form-label">Pertanyaan</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={form.pertanyaan}
                  onChange={(e) => setForm({ ...form, pertanyaan: e.target.value })}
                  placeholder="Tulis pertanyaan deteksi dini..."
                  required
                  style={{ fontSize: '0.875rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Pilihan Jawaban A</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.pilihan_a}
                    onChange={(e) => setForm({ ...form, pilihan_a: e.target.value })}
                    placeholder="Contoh: Ya, Berulang"
                    required
                    style={{ fontSize: '0.875rem' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bobot A</label>
                  <input
                    type="number"
                    min={0}
                    className="form-input"
                    value={form.bobot_a}
                    onChange={(e) => setForm({ ...form, bobot_a: e.target.value })}
                    required
                    style={{ fontSize: '0.875rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Pilihan Jawaban B</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.pilihan_b}
                    onChange={(e) => setForm({ ...form, pilihan_b: e.target.value })}
                    placeholder="Contoh: Tidak"
                    required
                    style={{ fontSize: '0.875rem' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bobot B</label>
                  <input
                    type="number"
                    min={0}
                    className="form-input"
                    value={form.bobot_b}
                    onChange={(e) => setForm({ ...form, bobot_b: e.target.value })}
                    required
                    style={{ fontSize: '0.875rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as 'aktif' | 'nonaktif' })
                    }
                    style={{ fontSize: '0.875rem' }}
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Urutan Tampil</label>
                  <input
                    type="number"
                    min={0}
                    className="form-input"
                    value={form.urutan}
                    onChange={(e) => setForm({ ...form, urutan: e.target.value })}
                    placeholder="Otomatis"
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
                  {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Soal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
