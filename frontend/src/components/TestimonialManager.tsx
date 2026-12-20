'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, extractApiError, type Testimonial, type TestimonialPayload } from '@/lib/api';
import { formValuesForTestimonial, localDateTimeNow, type TestimonialFormValues } from '@/lib/testimonials';
import { AlertTriangleIcon, CheckIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/Icons';
import TestimonialDeleteDialog from '@/components/testimonials/TestimonialDeleteDialog';
import TestimonialFormModal from '@/components/testimonials/TestimonialFormModal';
import TestimonialList from '@/components/testimonials/TestimonialList';
import TestimonialPermanentDeleteDialog from '@/components/testimonials/TestimonialPermanentDeleteDialog';

type Feedback = { type: 'success' | 'error'; message: string };

const emptyForm = (): TestimonialFormValues => ({
  author_alias: '',
  content: '',
  publish_at: localDateTimeNow(),
  featured: false,
});

export default function TestimonialManager() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [trashView, setTrashView] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'scheduled' | 'draft'>('all');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Testimonial | null>(null);
  const [form, setForm] = useState<TestimonialFormValues>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState<Testimonial | null>(null);
  const [emptyTrashConfirm, setEmptyTrashConfirm] = useState(false);
  const [permanentlyDeletingId, setPermanentlyDeletingId] = useState<number | null>(null);
  const [emptyingTrash, setEmptyingTrash] = useState(false);
  const requestSequence = useRef(0);

  const loadTestimonials = useCallback(async (query: string, trash: boolean, status = statusFilter) => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setListError(null);
    try {
      const response = await api.getStaffTestimonials({
        ...(query.trim() ? { search: query.trim() } : {}),
        ...(trash ? { trash: 1 } : {}),
        ...(!trash && status !== 'all' ? { status } : {}),
      });
      if (!Array.isArray(response.data)) throw new Error('Respons daftar testimoni tidak valid.');
      if (requestId === requestSequence.current) setTestimonials(response.data);
    } catch (error: unknown) {
      if (requestId === requestSequence.current) setListError(extractApiError(error));
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const delay = searchQuery.trim() ? 350 : 0;
    const timer = setTimeout(() => void loadTestimonials(searchQuery, trashView, statusFilter), delay);
    return () => clearTimeout(timer);
  }, [searchQuery, trashView, statusFilter, loadTestimonials]);

  const openCreate = () => {
    setEditingItem(null);
    setForm(emptyForm());
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: Testimonial) => {
    setEditingItem(item);
    setForm(formValuesForTestimonial(item));
    setFormError(null);
    setFormOpen(true);
  };

  const updateForm = (updates: Partial<TestimonialFormValues>) => {
    setForm((current) => ({ ...current, ...updates }));
  };

  const saveTestimonial = async (saveAsDraft: boolean) => {
    const publicationDate = new Date(form.publish_at);
    if (Number.isNaN(publicationDate.getTime())) {
      setFormError('Tanggal dan waktu publikasi tidak valid.');
      return;
    }

    const payload: TestimonialPayload = {
      author_alias: form.author_alias.trim(),
      content: form.content.trim(),
      published_at: form.publish_at.slice(0, 10),
      publish_at: publicationDate.toISOString(),
      featured: form.featured,
      is_draft: saveAsDraft,
    };

    setFormError(null);
    setSaving(true);
    try {
      const response = editingItem
        ? await api.updateTestimonial(editingItem.id, payload)
        : await api.createTestimonial(payload);
      setFeedback({ type: 'success', message: response.message || (saveAsDraft ? 'Draf testimoni berhasil disimpan.' : 'Testimoni berhasil disimpan.') });
      setFormOpen(false);
      await loadTestimonials(searchQuery, trashView);
    } catch (error: unknown) {
      setFormError(extractApiError(error));
    } finally {
      setSaving(false);
    }
  };

  const moveToTrash = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await api.deleteTestimonial(deleteTarget.id);
      setFeedback({ type: 'success', message: response.message || 'Testimoni dipindahkan ke sampah.' });
      setDeleteTarget(null);
      await loadTestimonials(searchQuery, trashView);
    } catch (error: unknown) {
      setFeedback({ type: 'error', message: extractApiError(error) });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const restore = async (item: Testimonial) => {
    setRestoringId(item.id);
    try {
      const response = await api.restoreTestimonial(item.id);
      setFeedback({ type: 'success', message: response.message || 'Testimoni berhasil dipulihkan.' });
      await loadTestimonials(searchQuery, trashView);
    } catch (error: unknown) {
      setFeedback({ type: 'error', message: extractApiError(error) });
    } finally {
      setRestoringId(null);
    }
  };

  const permanentlyDelete = async () => {
    if (!permanentDeleteTarget) return;
    setPermanentlyDeletingId(permanentDeleteTarget.id);
    try {
      const response = await api.permanentlyDeleteTestimonial(permanentDeleteTarget.id);
      setFeedback({ type: 'success', message: response.message || 'Testimoni dihapus permanen.' });
      setPermanentDeleteTarget(null);
      await loadTestimonials(searchQuery, true);
    } catch (error: unknown) {
      setFeedback({ type: 'error', message: extractApiError(error) });
      setPermanentDeleteTarget(null);
    } finally {
      setPermanentlyDeletingId(null);
    }
  };

  const emptyTrash = async () => {
    setEmptyingTrash(true);
    try {
      const response = await api.emptyTestimonialTrash();
      setFeedback({ type: 'success', message: response.message || 'Sampah testimoni berhasil dikosongkan.' });
      setEmptyTrashConfirm(false);
      await loadTestimonials(searchQuery, true);
    } catch (error: unknown) {
      setFeedback({ type: 'error', message: extractApiError(error) });
      setEmptyTrashConfirm(false);
    } finally {
      setEmptyingTrash(false);
    }
  };

  return (
    <section aria-labelledby="testimonial-manager-title">
      <h2 id="testimonial-manager-title" style={visuallyHidden}>Kelola Testimoni</h2>

      {feedback && (
        <div role={feedback.type === 'error' ? 'alert' : 'status'} aria-live={feedback.type === 'error' ? 'assertive' : 'polite'} style={{ ...feedbackStyle, ...(feedback.type === 'error' ? errorFeedbackStyle : successFeedbackStyle) }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            {feedback.type === 'success' ? <CheckIcon size={16} aria-hidden="true" /> : <AlertTriangleIcon size={16} aria-hidden="true" />}
            {feedback.message}
          </span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Tutup notifikasi" style={dismissButtonStyle}>×</button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ minWidth: '260px', flex: '1 1 260px', maxWidth: '420px' }}>
          <label htmlFor="testimonial-search" style={visuallyHidden}>Cari identitas samaran atau isi cerita</label>
          <div style={{ position: 'relative' }}>
            <input id="testimonial-search" type="search" className="form-input" placeholder="Cari identitas samaran atau isi cerita…" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} style={{ paddingLeft: '2.25rem', fontSize: '0.85rem' }} />
            <SearchIcon size={15} aria-hidden="true" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {!trashView && <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status
            <select className="form-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} aria-label="Filter status testimoni">
              <option value="all">Semua</option><option value="published">Terbit</option><option value="scheduled">Terjadwal</option><option value="draft">Draf</option>
            </select>
          </label>}
          {trashView && <button type="button" onClick={() => setEmptyTrashConfirm(true)} className="btn btn-secondary" disabled={loading || emptyingTrash || permanentlyDeletingId !== null} style={{ color: 'var(--danger)', borderColor: '#fecdd3' }}><TrashIcon size={15} aria-hidden="true" /> Kosongkan Sampah</button>}
          <button type="button" onClick={() => setTrashView((value) => !value)} className="btn btn-secondary" aria-pressed={trashView}>
            {trashView ? 'Kembali ke Testimoni' : 'Sampah'}
          </button>
          {!trashView && <button id="testimonial-create" type="button" onClick={openCreate} className="btn btn-primary"><PlusIcon size={16} aria-hidden="true" /> Tambah Testimoni</button>}
        </div>
      </div>

      <TestimonialList
        testimonials={testimonials}
        loading={loading}
        error={listError}
        trashView={trashView}
        restoringId={restoringId}
        permanentlyDeletingId={permanentlyDeletingId}
        onRetry={() => void loadTestimonials(searchQuery, trashView)}
        onCreate={openCreate}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
        onRestore={restore}
        onPermanentDelete={setPermanentDeleteTarget}
      />

      {restoringId !== null && <span role="status" aria-live="polite" style={visuallyHidden}>Memulihkan testimoni…</span>}

      <TestimonialFormModal
        open={formOpen}
        editingItem={editingItem}
        values={form}
        error={formError}
        saving={saving}
        onChange={updateForm}
        onSave={saveTestimonial}
        onClose={() => { if (!saving) setFormOpen(false); }}
      />
      <TestimonialDeleteDialog testimonial={deleteTarget} deleting={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void moveToTrash()} />
      <TestimonialPermanentDeleteDialog
        testimonial={permanentDeleteTarget}
        deleteAll={emptyTrashConfirm}
        deleting={emptyingTrash || permanentlyDeletingId !== null}
        onCancel={() => { if (!emptyingTrash && permanentlyDeletingId === null) { setPermanentDeleteTarget(null); setEmptyTrashConfirm(false); } }}
        onConfirm={() => void (emptyTrashConfirm ? emptyTrash() : permanentlyDelete())}
      />
    </section>
  );
}

const visuallyHidden: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

const feedbackStyle: React.CSSProperties = {
  padding: '0.85rem 1.15rem',
  borderRadius: 'var(--radius-sm)',
  marginBottom: '1.25rem',
  fontSize: '0.85rem',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '0.75rem',
};

const successFeedbackStyle: React.CSSProperties = { background: 'var(--success-subtle)', border: '1px solid #a7f3d0', color: 'var(--success)' };
const errorFeedbackStyle: React.CSSProperties = { background: 'var(--danger-subtle)', border: '1px solid #fecdd3', color: 'var(--danger)' };
const dismissButtonStyle: React.CSSProperties = { background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.1rem', fontWeight: 700 };
