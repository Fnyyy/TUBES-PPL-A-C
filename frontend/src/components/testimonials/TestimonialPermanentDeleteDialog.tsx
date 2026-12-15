'use client';

import { TrashIcon } from '@/components/Icons';
import type { Testimonial } from '@/lib/api';
import { useDialogAccessibility } from '@/lib/useDialogAccessibility';

type Props = {
  testimonial: Testimonial | null;
  deleteAll: boolean;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function TestimonialPermanentDeleteDialog({ testimonial, deleteAll, deleting, onCancel, onConfirm }: Props) {
  const open = testimonial !== null || deleteAll;
  const dialogRef = useDialogAccessibility<HTMLElement>(open, () => { if (!deleting) onCancel(); });
  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15, 23, 42, 0.48)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <section ref={dialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="testimonial-permanent-delete-title" aria-describedby="testimonial-permanent-delete-description" className="card" style={{ maxWidth: '460px', width: '100%', padding: 'clamp(1.25rem, 4vw, 1.85rem)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '0.75rem' }}>
          <span style={{ color: 'var(--danger)' }}><TrashIcon size={20} aria-hidden="true" /></span>
          <h2 id="testimonial-permanent-delete-title" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Hapus Permanen?</h2>
        </div>
        <p id="testimonial-permanent-delete-description" style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
          {deleteAll
            ? 'Semua testimoni di Sampah akan dihapus permanen dan tidak dapat dipulihkan.'
            : <>Testimoni dari <strong>&ldquo;{testimonial?.author_alias}&rdquo;</strong> akan dihapus permanen dan tidak dapat dipulihkan.</>}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={deleting}>Batal</button>
          <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={deleting} style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}>{deleting ? 'Menghapus…' : 'Hapus Permanen'}</button>
        </div>
      </section>
    </div>
  );
}
