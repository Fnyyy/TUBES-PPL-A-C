'use client';

import { useState } from 'react';
import type { Testimonial, TestimonialStatus } from '@/lib/api';
import type { TestimonialFormValues } from '@/lib/testimonials';
import { formatDateTimeID, isFuturePublication } from '@/lib/testimonials';
import { useDialogAccessibility } from '@/lib/useDialogAccessibility';
import { AlertTriangleIcon } from '@/components/Icons';

type Props = {
  open: boolean;
  editingItem: Testimonial | null;
  values: TestimonialFormValues;
  error: string | null;
  saving: boolean;
  onChange: (updates: Partial<TestimonialFormValues>) => void;
  onSave: (saveAsDraft: boolean) => Promise<void>;
  onClose: () => void;
};

function statusLabel(status?: TestimonialStatus): string {
  if (status === 'draft') return 'Draf';
  if (status === 'scheduled') return 'Terjadwal';
  return 'Tayang';
}

export default function TestimonialFormModal({ open, editingItem, values, error, saving, onChange, onSave, onClose }: Props) {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const formDialogRef = useDialogAccessibility<HTMLElement>(open && !privacyOpen, () => { if (!saving) onClose(); });
  const privacyDialogRef = useDialogAccessibility<HTMLElement>(privacyOpen, () => { if (!saving) setPrivacyOpen(false); });

  if (!open) return null;

  const submitForReview = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPrivacyOpen(true);
  };

  const saveDraft = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.currentTarget.form?.reportValidity()) void onSave(true);
  };

  return (
    <>
      <div
        onMouseDown={(event) => { if (event.target === event.currentTarget && !privacyOpen && !saving) onClose(); }}
        style={overlayStyle}
      >
        <section ref={formDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="testimonial-form-title" className="card" style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: 'clamp(1.25rem, 4vw, 2rem)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                {editingItem ? `Edit · ${statusLabel(editingItem.status)}` : 'Testimoni Baru'}
              </span>
              <h2 id="testimonial-form-title" style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
                {editingItem ? 'Edit Testimoni' : 'Tambah Testimoni'}
              </h2>
            </div>
            <button type="button" onClick={onClose} className="btn btn-secondary" disabled={saving}>Tutup</button>
          </div>

          {error && <div role="alert" style={errorStyle}><AlertTriangleIcon size={16} aria-hidden="true" /><span>{error}</span></div>}

          <form onSubmit={submitForReview}>
            <div className="form-group">
              <label className="form-label" htmlFor="testimonial-alias">Identitas Samaran (Anonim)</label>
              <input
                id="testimonial-alias"
                name="author_alias"
                type="text"
                className="form-input"
                placeholder="Contoh: Siswa Anonim · Kelas XI / Alumni Sekolah Mitra"
                value={values.author_alias}
                onChange={(event) => onChange({ author_alias: event.target.value })}
                minLength={2}
                maxLength={100}
                autoComplete="off"
                aria-describedby="testimonial-alias-help"
                required
              />
              <small id="testimonial-alias-help" style={helpStyle}>Gunakan nama samaran, bukan nama asli atau kontak pribadi.</small>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="testimonial-publish-at">Tanggal &amp; Waktu Publikasi</label>
              <input
                id="testimonial-publish-at"
                name="publish_at"
                type="datetime-local"
                className="form-input"
                value={values.publish_at}
                onChange={(event) => onChange({ publish_at: event.target.value })}
                required
              />
              <small style={helpStyle}>Waktu mengikuti zona waktu perangkat ini.</small>
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" htmlFor="testimonial-content">Teks Testimoni / Cerita Keberhasilan</label>
              <textarea
                id="testimonial-content"
                name="content"
                className="form-textarea"
                rows={5}
                placeholder="Tuliskan cerita pemulihan tanpa mencantumkan nama asli atau identitas pribadi..."
                value={values.content}
                onChange={(event) => onChange({ content: event.target.value })}
                minLength={10}
                maxLength={2000}
                aria-describedby="testimonial-content-count"
                required
              />
              <small id="testimonial-content-count" style={helpStyle} aria-live="polite">{values.content.length}/2000 karakter</small>
            </div>

            <label htmlFor="testimonial-featured" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', marginBottom: '1.5rem', color: 'var(--text)', fontSize: '0.85rem', lineHeight: 1.5 }}>
              <input id="testimonial-featured" name="featured" type="checkbox" checked={values.featured} onChange={(event) => onChange({ featured: event.target.checked })} style={{ marginTop: '0.2rem' }} />
              <span><strong>Tampilkan sebagai cerita pilihan</strong><br />Cerita ini akan ditonjolkan di bagian testimoni beranda.</span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={onClose} className="btn btn-secondary" disabled={saving}>Batal</button>
              <button type="button" className="btn btn-secondary" onClick={saveDraft} disabled={saving}>Simpan Draf</button>
              <button id="testimonial-submit" type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Menyimpan…' : isFuturePublication(values.publish_at) ? 'Jadwalkan Publikasi' : editingItem?.status === 'draft' ? 'Periksa & Publikasikan' : editingItem ? 'Simpan Perubahan' : 'Publikasikan Testimoni'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {privacyOpen && (
        <div style={{ ...overlayStyle, zIndex: 1200 }}>
          <section ref={privacyDialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="testimonial-privacy-title" aria-describedby="testimonial-privacy-description" className="card" style={{ maxWidth: '520px', width: '100%', padding: 'clamp(1.25rem, 4vw, 1.85rem)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <AlertTriangleIcon size={22} aria-hidden="true" style={{ color: 'var(--danger)', flexShrink: 0 }} />
              <h2 id="testimonial-privacy-title" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Periksa Informasi Pribadi</h2>
            </div>
            <p id="testimonial-privacy-description" style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1rem' }}>
              Pastikan cerita dan identitas samarannya tidak memuat nama lengkap, nama sekolah, alamat, nomor telepon, atau akun media sosial. Isi tidak diperiksa secara otomatis.{' '}
              {isFuturePublication(values.publish_at) ? <>Cerita ini akan tampil pada <strong>{formatDateTimeID(values.publish_at)}</strong>.</> : 'Cerita akan tampil setelah disimpan.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setPrivacyOpen(false)} disabled={saving}>Periksa Lagi</button>
              <button id="testimonial-publish-confirm" type="button" className="btn btn-primary" onClick={() => { setPrivacyOpen(false); void onSave(false); }} disabled={saving}>
                {saving ? 'Menyimpan…' : isFuturePublication(values.publish_at) ? 'Jadwalkan Publikasi' : 'Saya Sudah Memeriksa'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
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

const errorStyle: React.CSSProperties = {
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
};

const helpStyle: React.CSSProperties = { display: 'block', color: 'var(--text-dim)', marginTop: '0.35rem', fontSize: '0.75rem' };
