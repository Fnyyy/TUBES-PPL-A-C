'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, StaticPageSummary } from '@/lib/api';
import ScrollReveal from '@/components/reactbits/ScrollReveal';
import SpotlightCard from '@/components/reactbits/SpotlightCard';

export default function StaticPagesSection() {
  const [pages, setPages] = useState<StaticPageSummary[]>([]);

  useEffect(() => {
    let active = true;
    api.getPublicStaticPages()
      .then((res) => {
        if (active && Array.isArray(res.data)) setPages(res.data);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  if (pages.length === 0) return null;

  return (
    <section
      aria-labelledby="static-pages-heading"
      style={{
        padding: '5rem 0',
        background: 'linear-gradient(180deg, #f0f7ff 0%, #ffffff 100%)',
        textAlign: 'center',
      }}
    >
      <div className="container">
        <ScrollReveal delay={0} distance={20}>
          <div className="tech-badge tech-badge-cyan" style={{ marginBottom: '0.85rem' }}>
            INFORMASI // YOUTHHEAL
          </div>
          <h2 id="static-pages-heading" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text)' }}>
            Informasi YouthHeal
          </h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '520px', margin: '0.5rem auto 2.5rem' }}>
            Baca informasi tentang layanan, kebijakan privasi, dan panduan penggunaan.
          </p>
        </ScrollReveal>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1.25rem' }}>
          {pages.map((page, index) => (
            <div key={page.id} style={{ width: '100%', maxWidth: '300px' }}>
              <ScrollReveal delay={(index % 3) * 100} distance={20}>
                <SpotlightCard
                  spotlightColor="rgba(2, 132, 199, 0.12)"
                  style={{
                    minHeight: '120px',
                    padding: '1.5rem',
                    borderRadius: '22px',
                    border: '1px solid rgba(226, 232, 240, 0.9)',
                    background: '#ffffff',
                    boxShadow: '0 12px 32px -8px rgba(15, 23, 42, 0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '0.6rem',
                  }}
                >
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)' }}>
                    {page.title}
                  </h3>
                  <Link href={`/pages/${page.slug}`} style={{ color: 'var(--primary)', fontSize: '0.875rem', fontWeight: 700 }}>
                    Baca halaman <span aria-hidden="true">→</span>
                  </Link>
                </SpotlightCard>
              </ScrollReveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
