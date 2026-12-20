'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, extractApiError, StaticPage, StaticPageRevision } from '@/lib/api';
import { useDialogAccessibility } from '@/lib/useDialogAccessibility';

type Props = {
  page: StaticPage | null;
  onClose: () => void;
  onRestore: (revision: StaticPageRevision) => Promise<void>;
};

function formatDate(date?: string | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function excerpt(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|li|h2|h3|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function StaticPageRevisionHistory({ page, onClose, onRestore }: Props) {
  const [revisions, setRevisions] = useState<StaticPageRevision[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useDialogAccessibility<HTMLElement>(page !== null, onClose);

  useEffect(() => {
    if (!page) return;
    let active = true;
    setLoading(true);
    setError(null);
    api.getStaticPageRevisions(page.id)
      .then((res) => { if (active) setRevisions(res.data || []); })
      .catch((err: unknown) => { if (active) setError(extractApiError(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);

  if (!page || typeof document === 'undefined') return null;

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 2100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.25rem', background: 'rgba(15, 23, 42, 0.52)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="static-page-history-title"
        className="card"
        style={{ width: '100%', maxWidth: '720px', maxHeight: '85vh', overflowY: 'auto', padding: '1.75rem' }}
        onClick={(event) => event.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
          <div>
            <div style={{ color: 'var(--text-dim)', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Riwayat revisi</div>
            <h2 id="static-page-history-title" style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text)' }}>{page.title}</h2>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Tutup</button>
        </div>

        {loading ? (
          <p role="status" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>Memuat riwayat revisi...</p>
        ) : error ? (
          <p role="alert" style={{ textAlign: 'center', color: 'var(--danger)', padding: '1.5rem 0' }}>{error}</p>
        ) : revisions.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem 0' }}>Belum ada riwayat revisi.</p>
        ) : (
          <ol style={{ display: 'grid', gap: '0.85rem', listStyle: 'none', padding: 0, margin: 0 }}>
            {revisions.map((revision) => (
              <li key={revision.id} style={{ padding: '1rem 1.1rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                  <strong style={{ color: 'var(--text)' }}>Versi {revision.version}: {revision.title}</strong>
                  <span className={`badge ${revision.status === 'published' ? 'badge-investigating' : 'badge-neutral'}`}>
                    {revision.status === 'published' ? 'Dipublikasikan' : revision.status === 'draft' ? 'Draf' : 'Draf lama'}
                  </span>
                </div>
                <div className="tech-font" style={{ color: 'var(--text-dim)', fontSize: '0.75rem', marginBottom: '0.45rem' }}>/pages/{revision.slug}</div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', lineHeight: 1.55, margin: '0 0 0.65rem' }}>
                  {excerpt(revision.content) || 'Konten kosong'}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', color: 'var(--text-dim)', fontSize: '0.75rem' }}>
                  <span>{formatDate(revision.created_at)}</span>
                  {revision.author && <span>oleh {revision.author}</span>}
                  {revision.has_image && <span>Memiliki gambar</span>}
                </div>
                <button type="button" className="btn btn-secondary" style={{ marginTop: '0.75rem' }} onClick={() => void onRestore(revision)}>
                  Pulihkan versi ini
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>,
    document.body,
  );
}
