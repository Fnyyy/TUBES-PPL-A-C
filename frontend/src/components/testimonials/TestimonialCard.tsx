'use client';

import type { Testimonial } from '@/lib/api';
import { CalendarIcon, ShieldCheckIcon } from '@/components/Icons';

type Props = { testimonial: Testimonial };

export default function TestimonialCard({ testimonial }: Props) {
  return (
    <article
      aria-label={testimonial.featured ? `Cerita pilihan: ${testimonial.author_alias}` : `Cerita dari ${testimonial.author_alias}`}
      style={{
        padding: '2rem',
        borderRadius: '26px',
        border: testimonial.featured ? '2px solid #fbbf24' : '1px solid rgba(226, 232, 240, 0.9)',
        background: testimonial.featured ? 'linear-gradient(145deg, #fffbeb 0%, #ffffff 72%)' : '#ffffff',
        boxShadow: testimonial.featured ? '0 18px 40px -10px rgba(180, 83, 9, 0.2)' : '0 12px 32px -8px rgba(15, 23, 42, 0.08)',
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span className="tech-badge tech-badge-cyan" style={{ fontSize: '0.675rem', padding: '0.25rem 0.65rem' }}>
            <ShieldCheckIcon size={12} aria-hidden="true" /> IDENTITAS DISAMARKAN
          </span>
          {testimonial.featured && <span className="tech-badge" style={{ fontSize: '0.675rem', padding: '0.25rem 0.65rem', background: '#fef3c7', color: '#92400e' }}>★ CERITA PILIHAN</span>}
        </div>
        <p style={{ fontSize: '0.925rem', color: 'var(--text)', lineHeight: 1.7, marginBottom: '1.25rem', whiteSpace: 'pre-line' }}>
          &ldquo;{testimonial.content}&rdquo;
        </p>
      </div>
      <footer style={{ paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
        <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--primary)' }}>{testimonial.author_alias}</div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
          <CalendarIcon size={12} aria-hidden="true" />
          <span>Dipublikasikan {formatPublishedDate(testimonial)}</span>
        </div>
      </footer>
    </article>
  );
}

function formatPublishedDate(testimonial: Testimonial): string {
  const date = testimonial.publish_at
    ? new Date(testimonial.publish_at)
    : new Date(`${testimonial.published_at}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  return testimonial.publish_at
    ? date.toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}
