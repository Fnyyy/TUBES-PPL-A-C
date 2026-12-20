'use client';

import type { Testimonial } from '@/lib/api';
import { TrashIcon } from '@/components/Icons';
import { useDialogAccessibility } from '@/lib/useDialogAccessibility';

type Props = {
  testimonial: Testimonial | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function TestimonialDeleteDialog({ testimonial, deleting, onCancel, onConfirm }: Props) {
  const dialogRef = useDialogAccessibility<HTMLElement>(testimonial !== null, () => { if (!deleting) onCancel(); });
  if (!testimonial) return null;

  return (
    <div style={overlayStyle} onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) onCancel(); }}>
      <section ref={dialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="testimonial-delete-title" aria-describedby="testimonial-delete-description" className="card" style={{ maxWidth: '440px', width: '100%', padding: '1.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--danger-subtle)', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <TrashIcon size={18} aria-hidden="true" />
          </div>
          <h2 id="testimonial-delete-title" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Pindahkan ke Sampah?</h2>
        </div>
        <p id="testimonial-delete-description" style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
          Testimoni dari <strong>&ldquo;{testimonial.author_alias}&rdquo;</strong> tidak lagi tampil di beranda. Kamu dapat memulihkannya dari Sampah.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={onCancel} className="btn btn-secondary" disabled={deleting}>Batal</button>
          <button id="testimonial-delete-confirm" type="button" onClick={onConfirm} className="btn btn-danger" disabled={deleting}>
            {deleting ? 'Memindahkan…' : 'Pindahkan ke Sampah'}
          </button>
        </div>
      </section>
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0, 0, 0, 0.48)',
  backdropFilter: 'blur(4px)',
  zIndex: 1100,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '1rem',
};
