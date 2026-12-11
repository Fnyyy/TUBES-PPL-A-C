'use client';

import type { Testimonial, TestimonialStatus } from '@/lib/api';
import { CalendarIcon, EditIcon, HeartHandshakeIcon, PlusIcon, TrashIcon } from '@/components/Icons';
import { formatDateTimeID } from '@/lib/testimonials';

type Props = {
  testimonials: Testimonial[];
  loading: boolean;
  error: string | null;
  trashView: boolean;
  restoringId: number | null;
  permanentlyDeletingId: number | null;
  onRetry: () => void;
  onCreate: () => void;
  onEdit: (item: Testimonial) => void;
  onDelete: (item: Testimonial) => void;
  onRestore: (item: Testimonial) => void;
  onPermanentDelete: (item: Testimonial) => void;
};

function StatusBadge({ status }: { status?: TestimonialStatus }) {
  if (status === 'draft') return <span className="badge badge-investigating">Draf</span>;
  if (status === 'scheduled') return <span className="badge badge-investigating">Terjadwal</span>;
  return <span className="badge badge-ditanggapi">Tayang</span>;
}

export default function TestimonialList(props: Props) {
  const { testimonials, loading, error, trashView, restoringId, permanentlyDeletingId, onRetry, onCreate, onEdit, onDelete, onRestore, onPermanentDelete } = props;

  if (loading) {
    return <div className="card" role="status" aria-live="polite" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat daftar testimoni…</div>;
  }

  if (error) {
    return (
      <div className="card" role="alert" style={{ padding: '2rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</p>
        <button type="button" onClick={onRetry} className="btn btn-secondary">Coba lagi</button>
      </div>
    );
  }

  if (!testimonials.length) {
    return (
      <div className="card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <HeartHandshakeIcon size={32} aria-hidden="true" style={{ color: 'var(--text-dim)', marginBottom: '0.75rem' }} />
        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>{trashView ? 'Sampah kosong' : 'Belum ada testimoni'}</div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', margin: '0.35rem auto 1rem', maxWidth: '420px' }}>
          {trashView ? 'Testimoni yang dipindahkan ke sampah akan muncul di sini.' : 'Tambahkan cerita pemulihan dengan identitas yang disamarkan.'}
        </p>
        {!trashView && <button type="button" onClick={onCreate} className="btn btn-primary"><PlusIcon size={15} aria-hidden="true" /> Tambah Testimoni Pertama</button>}
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div role="region" aria-label="Daftar testimoni" tabIndex={0} style={{ overflowX: 'auto' }}>
        <table aria-label={trashView ? 'Testimoni di sampah' : 'Testimoni'} style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
              <th scope="col" style={headerCell}>Cerita Anonim</th>
              <th scope="col" style={headerCell}>Jadwal Publikasi</th>
              <th scope="col" style={headerCell}>Status</th>
              <th scope="col" style={{ ...headerCell, textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {testimonials.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '1rem 1.25rem', maxWidth: '460px' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: '0.25rem' }}>
                    {item.author_alias}
                    {item.featured && !trashView && <span style={{ marginLeft: '0.5rem', color: '#b45309', fontSize: '0.7rem' }}>★ Pilihan</span>}
                  </div>
                  <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5 }}>
                    {item.content}
                  </div>
                </td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <CalendarIcon size={14} aria-hidden="true" style={{ color: 'var(--primary)' }} />
                    {formatDateTimeID(item.publish_at, item.published_at)}
                  </span>
                </td>
                <td style={{ padding: '1rem 1.25rem' }}>{trashView ? <span className="badge badge-investigating">Di Sampah</span> : <StatusBadge status={item.status} />}</td>
                <td style={{ padding: '1rem 1.25rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    {trashView ? (
                      <>
                        <button type="button" onClick={() => onRestore(item)} className="btn btn-secondary" aria-label={`Pulihkan ${item.author_alias}`} disabled={restoringId === item.id || permanentlyDeletingId !== null} style={actionButtonStyle}>{restoringId === item.id ? 'Memulihkan…' : 'Pulihkan'}</button>
                        <button type="button" onClick={() => onPermanentDelete(item)} className="btn btn-secondary" aria-label={`Hapus permanen ${item.author_alias}`} disabled={permanentlyDeletingId === item.id || restoringId !== null} style={{ ...actionButtonStyle, color: 'var(--danger)', borderColor: '#fecdd3' }}><TrashIcon size={13} aria-hidden="true" /> {permanentlyDeletingId === item.id ? 'Menghapus…' : 'Hapus Permanen'}</button>
                      </>
                    ) : <>
                      <button type="button" onClick={() => onEdit(item)} className="btn btn-secondary" aria-label={`Edit ${item.author_alias}`} style={actionButtonStyle}><EditIcon size={13} aria-hidden="true" /> Edit</button>
                      <button type="button" onClick={() => onDelete(item)} className="btn btn-secondary" aria-label={`Pindahkan ${item.author_alias} ke sampah`} style={{ ...actionButtonStyle, color: 'var(--danger)', borderColor: '#fecdd3' }}><TrashIcon size={13} aria-hidden="true" /> Hapus</button>
                    </>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const headerCell: React.CSSProperties = {
  padding: '0.85rem 1.25rem',
  fontWeight: 700,
  fontSize: '0.75rem',
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
};

const actionButtonStyle: React.CSSProperties = { padding: '0.35rem 0.65rem', fontSize: '0.75rem' };
