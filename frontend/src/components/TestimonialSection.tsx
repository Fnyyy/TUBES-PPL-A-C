'use client';

import { useEffect, useState } from 'react';
import { api, Testimonial } from '@/lib/api';
import ScrollReveal from '@/components/reactbits/ScrollReveal';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import { CalendarIcon, ShieldCheckIcon } from '@/components/Icons';

function formatPublishedDate(dateStr: string, publishAt?: string | null): string {
  if (publishAt) {
    return new Date(publishAt).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function TestimonialSection() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [message, setMessage] = useState('Memuat cerita keberhasilan...');

  useEffect(() => {
    let active = true;

    api
      .getTestimonials()
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setTestimonials(list);
        setMessage(list.length ? '' : 'Belum ada cerita keberhasilan yang dipublikasikan.');
      })
      .catch(() => {
        if (!active) return;
        setMessage('Gagal memuat cerita keberhasilan.');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="testimoni"
      style={{
        padding: '5rem 0',
        background: '#ffffff',
        textAlign: 'center',
      }}
    >
      <div className="container">
        <ScrollReveal delay={0} distance={20}>
          <div className="tech-badge tech-badge-navy" style={{ marginBottom: '0.85rem' }}>
            CERITA KEBERHASILAN // PEMULIHAN
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text)' }}>
            Cerita Keberhasilan
          </h2>
          <p
            style={{
              color: 'var(--text-muted)',
              maxWidth: '540px',
              margin: '0.5rem auto 2.5rem',
            }}
          >
            Kisah nyata dengan identitas yang disamarkan dari mereka yang berani bersuara dan bangkit bersama YouthHeal.
          </p>
        </ScrollReveal>

        {message && <p style={{ color: 'var(--text-muted)' }}>{message}</p>}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'stretch',
            gap: '1.5rem',
          }}
        >
          {testimonials.map((item, index) => (
            <div key={item.id} style={{ width: '100%', maxWidth: '340px', display: 'flex' }}>
              <ScrollReveal delay={(index % 3) * 120} distance={30} style={{ width: '100%', display: 'flex' }}>
                <SpotlightCard
                  spotlightColor="rgba(2, 132, 199, 0.15)"
                  style={{
                    padding: '2rem',
                    borderRadius: '26px',
                    border: item.featured ? '2px solid #fbbf24' : '1px solid rgba(226, 232, 240, 0.9)',
                    background: item.featured ? 'linear-gradient(145deg, #fffbeb 0%, #ffffff 72%)' : '#ffffff',
                    boxShadow: item.featured ? '0 18px 40px -10px rgba(180, 83, 9, 0.2)' : '0 12px 32px -8px rgba(15, 23, 42, 0.08)',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    width: '100%',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                        marginBottom: '1rem',
                      }}
                    >
                      <span className="tech-badge tech-badge-cyan" style={{ fontSize: '0.675rem', padding: '0.25rem 0.65rem' }}>
                        <ShieldCheckIcon size={12} />
                        IDENTITAS DISAMARKAN
                      </span>
                      {item.featured && <span className="tech-badge" style={{ fontSize: '0.675rem', padding: '0.25rem 0.65rem', background: '#fef3c7', color: '#92400e' }}>★ CERITA PILIHAN</span>}
                    </div>

                    <p
                      style={{
                        fontSize: '0.925rem',
                        color: 'var(--text)',
                        lineHeight: 1.7,
                        marginBottom: '1.25rem',
                        whiteSpace: 'pre-line',
                      }}
                    >
                      &ldquo;{item.content}&rdquo;
                    </p>
                  </div>

                  <div
                    style={{
                      paddingTop: '1rem',
                      borderTop: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.3rem',
                    }}
                  >
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--primary)' }}>
                      {item.author_alias}
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontSize: '0.75rem',
                        color: 'var(--text-dim)',
                      }}
                    >
                      <CalendarIcon size={12} />
                      <span>Dipublikasikan {formatPublishedDate(item.published_at, item.publish_at)}</span>
                    </div>
                  </div>
                </SpotlightCard>
              </ScrollReveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
