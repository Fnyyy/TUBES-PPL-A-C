'use client';

import { useEffect, useState } from 'react';
import { api, extractApiError, Testimonial, TestimonialPayload, TestimonialStatus } from '@/lib/api';
import { useDebounce } from '@/lib/debounce';
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckIcon,
  EditIcon,
  HeartHandshakeIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '@/components/Icons';

function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

function formatDateID(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function TestimonialManager() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create / Edit Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Testimonial | null>(null);
  const [authorAlias, setAuthorAlias] = useState('');
  const [content, setContent] = useState('');
  const [publishedAt, setPublishedAt] = useState(todayISO());
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTestimonials = async (query = searchQuery) => {
    setLoading(true);
    try {
      const params: { search?: string } = {};
      if (query.trim()) params.search = query.trim();
      const res = await api.getStaffTestimonials(params);
      setTestimonials(res.data || []);
    } catch {
      setTestimonials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTestimonials();
  }, []);

  const debouncedSearch = useDebounce((q: string) => {
    loadTestimonials(q);
  }, 400);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    debouncedSearch(e.target.value);
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setAuthorAlias('');
    setContent('');
    setPublishedAt(todayISO());
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (item: Testimonial) => {
    setEditingItem(item);
    setAuthorAlias(item.author_alias);
    setContent(item.content);
    setPublishedAt(item.published_at);
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    const payload: TestimonialPayload = {
      author_alias: authorAlias.trim(),
      content: content.trim(),
      published_at: publishedAt,
    };

    try {
      if (editingItem) {
        const res = await api.updateTestimonial(editingItem.id, payload);
        setFeedback({ type: 'success', message: res.message || 'Testimoni berhasil diperbarui.' });
      } else {
        const res = await api.createTestimonial(payload);
        setFeedback({ type: 'success', message: res.message || 'Testimoni berhasil ditambahkan.' });
      }
      setFormOpen(false);
      await loadTestimonials();
    } catch (err: unknown) {
      setFormError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteTestimonial(deleteTarget.id);
      setFeedback({
        type: 'success',
        message: res.message || 'Testimoni berhasil dihapus.',
      });
      setDeleteTarget(null);
      await loadTestimonials();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: extractApiError(err),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status?: TestimonialStatus) => {
    if (status === 'scheduled') {
      return <span className="badge badge-investigating">Belum Publish</span>;
    }
    return <span className="badge badge-ditanggapi">Tayang</span>;
  };

  return (
    <div>
      {feedback && (
        <div
          style={{
            background: feedback.type === 'success' ? 'var(--success-subtle)' : 'var(--danger-subtle)',
            border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecdd3'}`,
            color: feedback.type === 'success' ? 'var(--success)' : 'var(--danger)',
            padding: '0.85rem 1.15rem',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1.25rem',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            {feedback.type === 'success' ? <CheckIcon size={16} /> : <AlertTriangleIcon size={16} />}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Search & Create Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ minWidth: '260px', flex: '1 1 260px', maxWidth: '420px' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Cari identitas samaran atau isi cerita..."
              value={searchQuery}
              onChange={handleSearchChange}
              style={{ paddingLeft: '2.25rem', fontSize: '0.85rem' }}
            />
            <SearchIcon
              size={15}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-dim)',
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn btn-primary"
          style={{ padding: '0.62rem 1.1rem', fontSize: '0.85rem' }}
        >
          <PlusIcon size={16} />
          Tambah Testimoni
        </button>
      </div>

      {/* Testimonials Table Card */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Memuat daftar testimoni...
          </div>
        ) : testimonials.length === 0 ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <HeartHandshakeIcon size={32} style={{ color: 'var(--text-dim)', marginBottom: '0.75rem' }} />
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>
              Belum ada testimoni
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem', marginBottom: '1rem' }}>
              Tambahkan cerita pemulihan dengan identitas yang disamarkan.
            </div>
            <button type="button" onClick={openCreateModal} className="btn btn-primary" style={{ fontSize: '0.825rem' }}>
              <PlusIcon size={15} />
              Tambah Testimoni Pertama
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Cerita Anonim
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Tanggal Publikasi
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Status
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {testimonials.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem 1.25rem', maxWidth: '460px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: '0.25rem' }}>
                        {item.author_alias}
                      </div>
                      <div
                        style={{
                          fontSize: '0.825rem',
                          color: 'var(--text-muted)',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.5,
                        }}
                      >
                        {item.content}
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <CalendarIcon size={14} style={{ color: 'var(--primary)' }} />
                        <span>{formatDateID(item.published_at)}</span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.25rem' }}>{getStatusBadge(item.status)}</td>
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="btn btn-secondary"
                          title="Edit testimoni"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          <EditIcon size={13} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="btn btn-secondary"
                          title="Hapus testimoni"
                          style={{
                            padding: '0.35rem 0.65rem',
                            fontSize: '0.75rem',
                            color: 'var(--danger)',
                            borderColor: '#fecdd3',
                          }}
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

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(4px)',
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
          onClick={() => setFormOpen(false)}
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
                <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                  {editingItem ? 'Koreksi Testimoni' : 'Testimoni Baru'}
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                  {editingItem ? 'Edit Testimoni' : 'Tambah Testimoni'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
              >
                ✕ Tutup
              </button>
            </div>

            {formError && (
              <div
                style={{
                  background: 'var(--danger-subtle)',
                  border: '1px solid #fecdd3',
                  color: 'var(--danger)',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '1.15rem',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <AlertTriangleIcon size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label className="form-label">Identitas Samaran (Anonim)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Contoh: Siswa Anonim · Kelas XI / Alumni Sekolah Mitra"
                  value={authorAlias}
                  onChange={(e) => setAuthorAlias(e.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tanggal Publikasi</label>
                <input
                  type="date"
                  className="form-input"
                  value={publishedAt}
                  onChange={(e) => setPublishedAt(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Teks Testimoni / Cerita Keberhasilan</label>
                <textarea
                  className="form-textarea"
                  rows={5}
                  placeholder="Tuliskan cerita pemulihan tanpa mencantumkan nama asli atau identitas pribadi..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  minLength={10}
                  maxLength={2000}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="btn btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Testimoni'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(4px)',
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="card"
            style={{ maxWidth: '440px', width: '100%', padding: '1.85rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: 'var(--danger-subtle)',
                  color: 'var(--danger)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <TrashIcon size={18} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Hapus Testimoni?</h3>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              Testimoni dari <strong>&ldquo;{deleteTarget.author_alias}&rdquo;</strong> akan dihapus secara permanen dan tidak lagi tampil di beranda.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn btn-secondary"
                disabled={deleting}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="btn btn-danger"
                disabled={deleting}
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
