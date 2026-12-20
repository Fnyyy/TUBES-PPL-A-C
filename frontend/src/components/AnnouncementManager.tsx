'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  api,
  Announcement,
  AnnouncementCategory,
  AnnouncementPayload,
  AnnouncementStatus,
} from '@/lib/api';
import { useDebounce } from '@/lib/debounce';
import {
  SearchIcon,
  MegaphoneIcon,
  CalendarIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  ClockIcon,
  BuildingIcon,
  AlertTriangleIcon,
  CheckIcon,
} from '@/components/Icons';

const CATEGORY_OPTIONS: { value: AnnouncementCategory; label: string }[] = [
  { value: 'kampanye', label: 'Kampanye' },
  { value: 'sekolah', label: 'Khusus Sekolah' },
  { value: 'mitra', label: 'Institusi Mitra' },
  { value: 'umum', label: 'Umum' },
];

const CATEGORY_BADGE_LABELS: Record<AnnouncementCategory, string> = {
  kampanye: 'Kampanye',
  sekolah: 'Sekolah',
  mitra: 'Mitra',
  umum: 'Umum',
};

function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

function addDaysISO(baseDate: string, days: number): string {
  const today = todayISO();
  const effectiveBase = baseDate > today ? baseDate : today;
  const date = new Date(`${effectiveBase}T00:00:00`);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateID(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function AnnouncementManager() {
  const [mounted, setMounted] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [trashView, setTrashView] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create / Edit Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('kampanye');
  const [priority, setPriority] = useState<'normal' | 'important' | 'urgent'>('normal');
  const [partnerName, setPartnerName] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [releaseAt, setReleaseAt] = useState('');
  const [endDate, setEndDate] = useState(addDaysISO(todayISO(), 7));
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Extend Modal State
  const [extendTarget, setExtendTarget] = useState<Announcement | null>(null);
  const [extendEndDate, setExtendEndDate] = useState('');
  const [extendActivate, setExtendActivate] = useState(true);
  const [extendError, setExtendError] = useState<string | null>(null);
  const [extending, setExtending] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAnnouncements = async (query = searchQuery, status = filterStatus) => {
    setLoading(true);
    try {
      const params: { status?: string; search?: string; trash?: number } = {};
      if (trashView) params.trash = 1;
      if (status !== 'all') params.status = status;
      if (query.trim()) params.search = query.trim();
      const res = await api.getAdminAnnouncements(params);
      setAnnouncements(res.data || []);
    } catch {
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  };

  const restoreAnnouncement = async (item: Announcement) => {
    try { const result = await api.restoreAnnouncement(item.id); setFeedback({ type: 'success', message: result.message }); await loadAnnouncements(); }
    catch { setFeedback({ type: 'error', message: 'Gagal memulihkan pengumuman.' }); }
  };

  const permanentlyDeleteAnnouncement = async (item: Announcement) => {
    if (!window.confirm(`Hapus permanen pengumuman “${item.title}”?`)) return;
    try { const result = await api.permanentlyDeleteAnnouncement(item.id); setFeedback({ type: 'success', message: result.message }); await loadAnnouncements(); }
    catch { setFeedback({ type: 'error', message: 'Gagal menghapus pengumuman secara permanen.' }); }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => { void loadAnnouncements(); }, [trashView]);

  const debouncedSearch = useDebounce((q: string) => {
    loadAnnouncements(q, filterStatus);
  }, 400);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    debouncedSearch(e.target.value);
  };

  const handleStatusFilter = (status: string) => {
    setFilterStatus(status);
    loadAnnouncements(searchQuery, status);
  };

  const openCreateModal = () => {
    const today = todayISO();
    setEditingItem(null);
    setTitle('');
    setContent('');
    setCategory('kampanye');
    setPriority('normal');
    setPartnerName('');
    setStartDate(today);
    setReleaseAt('');
    setEndDate(addDaysISO(today, 7));
    setIsActive(true);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (item: Announcement) => {
    setEditingItem(item);
    setTitle(item.title);
    setContent(item.content);
    setCategory(item.category || 'umum');
    setPriority(item.priority || 'normal');
    setPartnerName(item.partner_name || '');
    setStartDate(item.start_date);
    setReleaseAt(item.release_at ? new Date(item.release_at).toISOString().slice(0, 16) : '');
    setEndDate(item.end_date);
    setIsActive(item.is_active);
    setFormError(null);
    setFormOpen(true);
  };

  const openExtendModal = (item: Announcement) => {
    setExtendTarget(item);
    setExtendEndDate(addDaysISO(item.end_date, 7));
    setExtendActivate(true);
    setExtendError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (endDate < startDate) {
      setFormError('Tanggal berakhir harus sama atau setelah tanggal mulai.');
      return;
    }

    setSubmitting(true);
    const payload: AnnouncementPayload = {
      title: title.trim(),
      content: content.trim(),
      category,
      priority,
      partner_name: partnerName.trim() || null,
      start_date: startDate,
      release_at: releaseAt ? new Date(releaseAt).toISOString() : null,
      end_date: endDate,
      is_active: isActive,
    };

    try {
      if (editingItem) {
        const res = await api.updateAnnouncement(editingItem.id, payload);
        setFeedback({ type: 'success', message: res.message || 'Pengumuman berhasil diperbarui.' });
      } else {
        const res = await api.createAnnouncement(payload);
        setFeedback({ type: 'success', message: res.message || 'Pengumuman berhasil dibuat.' });
      }
      setFormOpen(false);
      await loadAnnouncements();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string; errors?: Record<string, string[]> } };
      const firstFieldError = apiErr?.data?.errors
        ? Object.values(apiErr.data.errors).flat()[0]
        : null;
      setFormError(firstFieldError || apiErr?.data?.message || 'Gagal menyimpan pengumuman.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExtendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendTarget) return;
    setExtendError(null);

    if (extendEndDate < extendTarget.start_date) {
      setExtendError('Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.');
      return;
    }

    setExtending(true);
    try {
      await api.updateAnnouncement(extendTarget.id, {
        end_date: extendEndDate,
        is_active: extendActivate,
      });
      setFeedback({
        type: 'success',
        message: `Masa tayang "${extendTarget.title}" berhasil diperpanjang hingga ${formatDateID(extendEndDate)}.`,
      });
      setExtendTarget(null);
      await loadAnnouncements();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string; errors?: Record<string, string[]> } };
      const firstFieldError = apiErr?.data?.errors
        ? Object.values(apiErr.data.errors).flat()[0]
        : null;
      setExtendError(firstFieldError || apiErr?.data?.message || 'Gagal memperpanjang pengumuman.');
    } finally {
      setExtending(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteAnnouncement(deleteTarget.id);
      setFeedback({
        type: 'success',
        message: res.message || 'Pengumuman berhasil dihapus.',
      });
      setDeleteTarget(null);
      await loadAnnouncements();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setFeedback({
        type: 'error',
        message: apiErr?.data?.message || 'Gagal menghapus pengumuman.',
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: AnnouncementStatus) => {
    switch (status) {
      case 'active':
        return <span className="badge badge-ditanggapi">Aktif</span>;
      case 'scheduled':
        return <span className="badge badge-investigating">Terjadwal</span>;
      case 'inactive':
        return <span className="badge badge-pending">Nonaktif</span>;
      case 'expired':
      default:
        return <span className="badge badge-neutral">Kedaluwarsa</span>;
    }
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

      {/* Filter, Search & Create Toolbar */}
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
        {!trashView && <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'Semua' },
            { id: 'active', label: 'Aktif' },
            { id: 'scheduled', label: 'Terjadwal' },
            { id: 'expired', label: 'Kedaluwarsa' },
            { id: 'inactive', label: 'Nonaktif' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleStatusFilter(item.id)}
              className={`btn ${filterStatus === item.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
            >
              {item.label}
            </button>
          ))}
        </div>}

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ minWidth: '240px' }}>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Cari judul, isi, atau mitra..."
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

          <button type="button" className="btn btn-secondary" aria-pressed={trashView} onClick={() => setTrashView((value) => !value)}>
            {trashView ? 'Kembali ke Pengumuman' : 'Sampah'}
          </button>
          {!trashView && <button
            id="announcement-create"
            type="button"
            onClick={openCreateModal}
            className="btn btn-primary"
            style={{ padding: '0.62rem 1.1rem', fontSize: '0.85rem' }}
          >
            <PlusIcon size={16} />
            Buat Pengumuman
          </button>}
        </div>
      </div>

      {/* Announcements Table Card */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Memuat daftar pengumuman...
          </div>
        ) : announcements.length === 0 ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <MegaphoneIcon size={32} style={{ color: 'var(--text-dim)', marginBottom: '0.75rem' }} />
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>
              Belum ada pengumuman
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem', marginBottom: '1rem' }}>
              Buat pengumuman kampanye atau informasi mitra sekolah agar tampil di banner beranda.
            </div>
            <button type="button" onClick={openCreateModal} className="btn btn-primary" style={{ fontSize: '0.825rem' }}>
              <PlusIcon size={15} />
              Buat Pengumuman Pertama
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Pengumuman
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Kategori
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Periode Tayang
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
                {announcements.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem 1.25rem', maxWidth: '380px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: '0.2rem' }}>
                        {item.title}
                      </div>
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-muted)',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.45,
                        }}
                      >
                        {item.content}
                      </div>
                      {item.partner_name && (
                        <div
                          style={{
                            marginTop: '0.4rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.725rem',
                            fontWeight: 600,
                            color: 'var(--primary)',
                            background: 'var(--primary-subtle)',
                            border: '1px solid var(--primary-border)',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '9999px',
                          }}
                        >
                          <BuildingIcon size={11} />
                          {item.partner_name}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <span className="tech-badge tech-badge-navy" style={{ fontSize: '0.675rem', padding: '0.22rem 0.6rem' }}>
                        {CATEGORY_BADGE_LABELS[item.category] || 'Umum'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <CalendarIcon size={14} style={{ color: 'var(--primary)' }} />
                        <span>
                          {formatDateID(item.start_date)} – {formatDateID(item.end_date)}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.25rem' }}>{getStatusBadge(item.status)}</td>
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                        {trashView ? <>
                          <button type="button" className="btn btn-secondary" onClick={() => void restoreAnnouncement(item)}>Pulihkan</button>
                          <button type="button" className="btn btn-danger" onClick={() => void permanentlyDeleteAnnouncement(item)}>Hapus permanen</button>
                        </> : <><button
                          type="button"
                          onClick={() => openExtendModal(item)}
                          className="btn btn-secondary"
                          title="Perpanjang masa tayang"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          <ClockIcon size={13} />
                          Perpanjang
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="btn btn-secondary"
                          title="Edit pengumuman"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          <EditIcon size={13} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="btn btn-secondary"
                          title="Hapus pengumuman"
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
                        </>}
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
      {mounted && formOpen && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.52)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            zIndex: 2000,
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
                  {editingItem ? 'Perbarui Pengumuman' : 'Pengumuman Baru'}
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                  {editingItem ? 'Edit Pengumuman Publik & Mitra' : 'Buat Pengumuman Publik & Mitra'}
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
                <label className="form-label">Judul Pengumuman</label>
                <input
                  id="announcement-title"
                  type="text"
                  className="form-input"
                  placeholder="Contoh: Pekan Anti-Perundungan & Konseling Terbuka"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  minLength={3}
                  maxLength={255}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Kategori</label>
                  <select
                    className="form-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="announcement-priority">Urgensi</label>
                  <select id="announcement-priority" className="form-select" value={priority} onChange={(event) => setPriority(event.target.value as typeof priority)}>
                    <option value="normal">Normal</option>
                    <option value="important">Penting</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Sekolah / Institusi Mitra <span className="form-label-optional">(Opsional)</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: SMAN 1 / KPAI"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    maxLength={255}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Isi Pengumuman</label>
                <textarea
                  id="announcement-content"
                  className="form-textarea"
                  rows={4}
                  placeholder="Tuliskan informasi kampanye, jadwal layanan, atau pengumuman khusus untuk siswa dan mitra..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  minLength={5}
                  maxLength={3000}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="announcement-release-at">Waktu Tayang</label>
                  <input id="announcement-release-at" type="datetime-local" className="form-input" value={releaseAt} onChange={(e) => setReleaseAt(e.target.value)} />
                  <small style={{ color: 'var(--text-dim)' }}>Kosongkan untuk tayang mengikuti tanggal mulai.</small>
                </div>
                <div className="form-group">
                  <label className="form-label">Tanggal Mulai</label>
                  <input
                    id="announcement-start-date"
                    type="date"
                    className="form-input"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tanggal Berakhir</label>
                  <input
                    id="announcement-end-date"
                    type="date"
                    className="form-input"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: 'var(--text)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
                  />
                  Tampilkan banner di beranda selama rentang tanggal aktif
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="btn btn-secondary"
                >
                  Batal
                </button>
                <button id="announcement-submit" type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Publikasikan Pengumuman'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Extend Duration Modal */}
      {mounted && extendTarget && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.52)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
          onClick={() => setExtendTarget(null)}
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
                paddingBottom: '0.9rem',
                marginBottom: '1.15rem',
              }}
            >
              <div>
                <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Perpanjang Masa Tayang
                </span>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>{extendTarget.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setExtendTarget(null)}
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
              >
                ✕
              </button>
            </div>

            {extendError && (
              <div
                style={{
                  background: 'var(--danger-subtle)',
                  border: '1px solid #fecdd3',
                  color: 'var(--danger)',
                  padding: '0.7rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '1rem',
                  fontSize: '0.825rem',
                }}
              >
                {extendError}
              </div>
            )}

            <div
              style={{
                background: 'var(--bg-elevated)',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.825rem',
                marginBottom: '1.15rem',
                color: 'var(--text-muted)',
              }}
            >
              Periode saat ini:{' '}
              <strong style={{ color: 'var(--text)' }}>
                {formatDateID(extendTarget.start_date)} – {formatDateID(extendTarget.end_date)}
              </strong>
            </div>

            <form onSubmit={handleExtendSubmit}>
              <div className="form-group">
                <label className="form-label">Tambah Durasi Cepat</label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {[3, 7, 14, 30].map((days) => {
                    const preset = addDaysISO(extendTarget.end_date, days);
                    return (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setExtendEndDate(preset)}
                        className={`btn ${extendEndDate === preset ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ padding: '0.4rem 0.75rem', fontSize: '0.775rem' }}
                      >
                        +{days} Hari
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Tanggal Berakhir Baru</label>
                <input
                  type="date"
                  className="form-input"
                  value={extendEndDate}
                  min={extendTarget.start_date}
                  onChange={(e) => setExtendEndDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.35rem' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={extendActivate}
                    onChange={(e) => setExtendActivate(e.target.checked)}
                    style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
                  />
                  Aktifkan kembali pengumuman di beranda
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" onClick={() => setExtendTarget(null)} className="btn btn-secondary">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={extending}>
                  {extending ? 'Menyimpan...' : 'Simpan Perpanjangan'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {mounted && deleteTarget && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.52)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            zIndex: 2000,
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
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Hapus Pengumuman?</h3>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              Pengumuman <strong>&ldquo;{deleteTarget.title}&rdquo;</strong> akan dipindahkan ke sampah dan dapat dipulihkan nanti.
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
                id="announcement-delete-confirm"
                type="button"
                onClick={handleDeleteConfirm}
                className="btn btn-danger"
                disabled={deleting}
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
