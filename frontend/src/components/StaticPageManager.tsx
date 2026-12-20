'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { api, extractApiError, StaticPage, StaticPagePayload } from '@/lib/api';
import RichTextEditor from '@/components/RichTextEditor';
import StaticPageRevisionHistory from '@/components/StaticPageRevisionHistory';
import { useDebounce } from '@/lib/debounce';
import { useDialogAccessibility } from '@/lib/useDialogAccessibility';
import {
  SearchIcon,
  FileTextIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  LockIcon,
  AlertTriangleIcon,
  CheckIcon,
} from '@/components/Icons';

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatDateID(dateStr?: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function plainText(content: string): string {
  return content.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

function getSaveValidationError(slug: string, content: string): string | null {
  if (!slug) return 'Slug URL harus mengandung huruf atau angka yang valid.';
  if (plainText(content).length < 10) return 'Konten halaman minimal 10 karakter.';
  return null;
}

export default function StaticPageManager() {
  const [mounted, setMounted] = useState(false);
  const [pages, setPages] = useState<StaticPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [trashView, setTrashView] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create / Edit Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StaticPage | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [content, setContent] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<StaticPage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<StaticPage | null>(null);

  const formDialogRef = useDialogAccessibility<HTMLElement>(formOpen, () => {
    if (!submitting) setFormOpen(false);
  });
  const deleteDialogRef = useDialogAccessibility<HTMLElement>(deleteTarget !== null, () => {
    if (!deleting) setDeleteTarget(null);
  });

  const loadPages = async (query = searchQuery) => {
    setLoading(true);
    setListError(null);
    try {
      const params: { search?: string; trash?: number } = {};
      if (trashView) params.trash = 1;
      if (query.trim()) params.search = query.trim();
      const res = await api.getAdminStaticPages(params);
      setPages(res.data || []);
    } catch (err: unknown) {
      setListError(extractApiError(err));
      setPages([]);
    } finally {
      setLoading(false);
    }
  };

  const restorePage = async (item: StaticPage) => {
    try { const result = await api.restoreStaticPage(item.id); setFeedback({ type: 'success', message: result.message }); await loadPages(); }
    catch (error: unknown) { setFeedback({ type: 'error', message: extractApiError(error) }); }
  };

  const permanentlyDeletePage = async (item: StaticPage) => {
    if (!window.confirm(`Hapus permanen halaman “${item.title}” beserta riwayat revisinya?`)) return;
    try { const result = await api.permanentlyDeleteStaticPage(item.id); setFeedback({ type: 'success', message: result.message }); await loadPages(); }
    catch (error: unknown) { setFeedback({ type: 'error', message: extractApiError(error) }); }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => { void loadPages(); }, [trashView]);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview(null);
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  const debouncedSearch = useDebounce((q: string) => {
    void loadPages(q);
  }, 400);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    debouncedSearch(e.target.value);
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setContent('');
    setSelectedImage(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (item: StaticPage) => {
    const source = item.draft_revision ?? item;
    setEditingItem(item);
    setTitle(source.title);
    setSlug(source.slug);
    setSlugTouched(true);
    setContent(source.content);
    setSelectedImage(null);
    setFormError(null);
    setFormOpen(true);
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!editingItem && !slugTouched) {
      setSlug(slugify(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    setSlug(value);
  };

  const handleSave = async (status: 'draft' | 'published') => {
    setFormError(null);

    const normalizedSlug = editingItem?.is_mandatory ? editingItem.slug : slugify(slug);
    const validationError = getSaveValidationError(normalizedSlug, content);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    const payload: StaticPagePayload = {
      title: title.trim(),
      slug: normalizedSlug,
      content: content.trim(),
      image: selectedImage,
      status,
    };

    try {
      if (editingItem) {
        const res = await api.updateStaticPage(editingItem.id, payload);
        setFeedback({ type: 'success', message: res.message || (status === 'draft' ? 'Draf berhasil disimpan.' : 'Halaman berhasil dipublikasikan.') });
      } else {
        const res = await api.createStaticPage(payload);
        setFeedback({ type: 'success', message: res.message || (status === 'draft' ? 'Draf berhasil disimpan.' : 'Halaman berhasil dipublikasikan.') });
      }
      setFormOpen(false);
      setSelectedImage(null);
      await loadPages();
    } catch (err: unknown) {
      setFormError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void handleSave('published');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteStaticPage(deleteTarget.id);
      setFeedback({
        type: 'success',
        message: res.message || 'Halaman statis berhasil dihapus.',
      });
      setDeleteTarget(null);
      await loadPages();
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

  return (
    <div>
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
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
            aria-label="Tutup notifikasi"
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
              placeholder="Cari judul, slug URL, atau isi halaman..."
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
          {trashView ? 'Kembali ke Halaman' : 'Sampah'}
        </button>
        {!trashView && <button
          id="static-page-create"
          type="button"
          onClick={openCreateModal}
          className="btn btn-primary"
          style={{ padding: '0.62rem 1.1rem', fontSize: '0.85rem' }}
        >
          <PlusIcon size={16} />
          Tambah Halaman
        </button>}
      </div>

      {/* Static Pages Table Card */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Memuat daftar halaman statis...
          </div>
        ) : listError ? (
          <div role="alert" style={{ padding: '2rem', textAlign: 'center' }}>
            <p style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.875rem' }}>{listError}</p>
            <button type="button" onClick={() => void loadPages()} className="btn btn-secondary">
              Coba Lagi
            </button>
          </div>
        ) : pages.length === 0 ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <FileTextIcon size={32} style={{ color: 'var(--text-dim)', marginBottom: '0.75rem' }} />
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>
              Belum ada halaman statis
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem', marginBottom: '1rem' }}>
              Tambahkan halaman informasi publik seperti Tentang Kami, Kebijakan Privasi, atau Panduan.
            </div>
            <button type="button" onClick={openCreateModal} className="btn btn-primary" style={{ fontSize: '0.825rem' }}>
              <PlusIcon size={15} />
              Tambah Halaman Pertama
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Halaman
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    URL Publik
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Jenis
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Status
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Diperbarui
                  </th>
                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {pages.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem 1.25rem', maxWidth: '380px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: '0.2rem' }}>
                        {item.draft_revision?.title ?? item.title}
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
                        {plainText(item.draft_revision?.content ?? item.content)}
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.25rem', whiteSpace: 'nowrap' }}>
                      {item.is_published ? (
                        <Link
                          href={`/pages/${item.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tech-font"
                          style={{
                            fontSize: '0.775rem',
                            color: 'var(--primary)',
                            background: 'var(--primary-subtle)',
                            border: '1px solid var(--primary-border)',
                            padding: '0.22rem 0.6rem',
                            borderRadius: '9999px',
                            display: 'inline-block',
                          }}
                        >
                          /pages/{item.slug}
                        </Link>
                      ) : <span style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>Belum dipublikasikan</span>}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', whiteSpace: 'nowrap' }}>
                      {item.is_mandatory ? (
                        <span className="badge badge-investigating">
                          <LockIcon size={11} />
                          Halaman Wajib
                        </span>
                      ) : (
                        <span className="badge badge-neutral">Tambahan</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', whiteSpace: 'nowrap' }}>
                      {item.is_published ? (
                        <span className="badge badge-investigating">Dipublikasikan</span>
                      ) : (
                        <span className="badge badge-neutral">Draf</span>
                      )}
                      {item.draft_revision && item.is_published && (
                        <div style={{ marginTop: '0.35rem' }}><span className="badge badge-neutral">Draf baru</span></div>
                      )}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      {formatDateID(item.draft_revision?.created_at ?? item.updated_at)}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                        {!trashView && item.is_published && (
                          <Link
                            href={`/pages/${item.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary"
                            title="Buka halaman publik"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          >
                            Lihat
                          </Link>
                        )}
                        {trashView ? <>
                          <button type="button" className="btn btn-secondary" onClick={() => void restorePage(item)}>Pulihkan</button>
                          <button type="button" className="btn btn-danger" onClick={() => void permanentlyDeletePage(item)}>Hapus permanen</button>
                        </> : <><button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="btn btn-secondary"
                          title="Edit halaman statis"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          <EditIcon size={13} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setHistoryTarget(item)}
                          className="btn btn-secondary"
                          title="Lihat riwayat revisi"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          Riwayat
                        </button>
                        {item.is_mandatory ? (
                          <button
                            type="button"
                            disabled
                            className="btn btn-secondary"
                            title="Halaman wajib tidak dapat dihapus"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', opacity: 0.45 }}
                          >
                            <LockIcon size={13} />
                            Dilindungi
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="btn btn-secondary"
                            title="Hapus halaman statis"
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
                        )}</>}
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
          onClick={() => { if (!submitting) setFormOpen(false); }}
        >
          <section
            ref={formDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="static-page-form-title"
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
                <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                  {editingItem ? (editingItem.is_mandatory ? 'Edit Halaman Wajib' : 'Edit Halaman Statis') : 'Halaman Statis Baru'}
                </span>
                <h3 id="static-page-form-title" style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                  {editingItem ? `Edit ${editingItem.title}` : 'Tambah Halaman Statis'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => { if (!submitting) setFormOpen(false); }}
                className="btn btn-secondary"
                disabled={submitting}
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
              >
                ✕ Tutup
              </button>
            </div>

            {formError && (
              <div
                role="alert"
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
                <label className="form-label" htmlFor="static-page-title">Judul Halaman</label>
                <input
                  id="static-page-title"
                  type="text"
                  className="form-input"
                  placeholder="Contoh: Program Duta Anti-Bullying"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  minLength={2}
                  maxLength={255}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="static-page-slug">Slug URL</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    className="tech-font"
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.75rem 0.85rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    /pages/
                  </span>
                  <input
                    id="static-page-slug"
                    type="text"
                    className="form-input tech-font"
                    placeholder="program-duta-anti-bullying"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    disabled={Boolean(editingItem?.is_mandatory)}
                    minLength={2}
                    maxLength={255}
                    required
                  />
                </div>
                <small style={{ display: 'block', color: 'var(--text-dim)', marginTop: '0.35rem', fontSize: '0.75rem' }}>
                  {editingItem?.is_mandatory
                    ? 'Slug halaman wajib dikunci agar tautan sistem tetap valid.'
                    : `URL publik: /pages/${slugify(slug) || '...'}`}
                </small>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="static-page-image">Gambar Halaman (Opsional)</label>
                <input
                  id="static-page-image"
                  type="file"
                  className="form-input"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setSelectedImage(e.target.files?.[0] ?? null)}
                />
                <small style={{ display: 'block', color: 'var(--text-dim)', marginTop: '0.35rem', fontSize: '0.75rem' }}>
                  PNG, JPG, atau WebP. Ukuran maksimal 2 MB.
                </small>
                {(imagePreview || (!editingItem?.draft_revision && editingItem?.image_url)) && (
                  <img
                    src={imagePreview || (!editingItem?.draft_revision ? editingItem?.image_url : null) || ''}
                    alt="Pratinjau gambar halaman"
                    style={{
                      display: 'block',
                      width: '100%',
                      maxHeight: '220px',
                      objectFit: 'cover',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                      marginTop: '0.75rem',
                    }}
                  />
                )}
                {editingItem?.draft_revision?.has_image && !imagePreview && (
                  <small style={{ display: 'block', color: 'var(--text-dim)', marginTop: '0.5rem', fontSize: '0.75rem' }}>
                    Draf ini menyimpan gambar yang akan digunakan saat dipublikasikan.
                  </small>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label" htmlFor="static-page-content">Konten Halaman</label>
                <RichTextEditor
                  labelledBy="static-page-content"
                  value={content}
                  onChange={setContent}
                />
                <span id="static-page-content" style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}>
                  Konten Halaman
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => { if (!submitting) setFormOpen(false); }}
                  className="btn btn-secondary"
                  disabled={submitting}
                >
                  Batal
                </button>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" disabled={submitting} onClick={() => void handleSave('draft')}>
                    {submitting ? 'Menyimpan...' : 'Simpan Draf'}
                  </button>
                  <button id="static-page-submit" type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Menyimpan...' : 'Publikasikan'}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}

      <StaticPageRevisionHistory
        page={historyTarget}
        onClose={() => setHistoryTarget(null)}
        onRestore={async (revision) => {
          if (!historyTarget || !window.confirm(`Pulihkan versi ${revision.version} dan tampilkan ke publik?`)) return;
          try {
            const response = await api.restoreStaticPageRevision(historyTarget.id, revision.id);
            setFeedback({ type: 'success', message: response.message });
            setHistoryTarget(null);
            await loadPages();
          } catch (error: unknown) {
            setFeedback({ type: 'error', message: extractApiError(error) });
          }
        }}
      />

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
          onClick={() => { if (!deleting) setDeleteTarget(null); }}
        >
          <section
            ref={deleteDialogRef}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="static-page-delete-title"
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
              <h3 id="static-page-delete-title" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                Hapus Halaman Statis?
              </h3>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              Halaman <strong>&ldquo;{deleteTarget.title}&rdquo;</strong> (<span className="tech-font">/pages/{deleteTarget.slug}</span>) akan dipindahkan ke sampah dan dapat dipulihkan nanti.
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
                id="static-page-delete-confirm"
                type="button"
                onClick={handleDeleteConfirm}
                className="btn btn-danger"
                disabled={deleting}
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}
