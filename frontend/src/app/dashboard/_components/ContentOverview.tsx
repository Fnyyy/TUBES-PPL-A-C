'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Article, Faq } from '@/lib/api';
import { FileTextIcon } from '@/components/Icons';

const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' } as const;

const getPlaceholderText = (loading: boolean, error: boolean, texts: { loading: string; error: string; empty: string }) => {
  if (loading) return texts.loading;
  if (error) return texts.error;
  return texts.empty;
};

type SectionProps = {
  title: string;
  subtitle: ReactNode | null;
  manageHref: string;
  manageLabel: string;
  placeholder: string | null;
  children: ReactNode;
};

function OverviewSection({ title, subtitle, manageHref, manageLabel, placeholder, children }: Readonly<SectionProps>) {
  return (
    <div style={{ marginTop: '2.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{title}</h2>
          {subtitle && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>{subtitle}</p>}
        </div>
        <Link href={manageHref} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
          {manageLabel} &rarr;
        </Link>
      </div>

      {placeholder ? (
        <div className="card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          {placeholder}
        </div>
      ) : (
        <div style={gridStyle}>{children}</div>
      )}
    </div>
  );
}

type ArticlesProps = { articles: Article[]; total: number; loading: boolean; error: boolean };

// Overview Artikel Edukasi
export function ArticlesOverview({ articles, total, loading, error }: Readonly<ArticlesProps>) {
  const ready = !loading && !error;
  const placeholder =
    ready && articles.length > 0
      ? null
      : getPlaceholderText(loading, error, {
          loading: 'Memuat artikel...',
          error: 'Gagal memuat artikel.',
          empty: 'Belum ada artikel edukasi.',
        });

  return (
    <OverviewSection
      title="Artikel Edukasi"
      subtitle={ready ? `Total ${total} artikel` : null}
      manageHref="/dashboard/artikel"
      manageLabel="Kelola Artikel"
      placeholder={placeholder}
    >
      {articles.map((article) => (
        <div key={article.id} className="card" style={{ padding: '1.25rem' }}>
          <FileTextIcon size={20} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0.5rem 0' }}>{article.title}</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{article.excerpt}</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{new Date(article.created_at).toLocaleDateString('id-ID')}</span>
        </div>
      ))}
    </OverviewSection>
  );
}

const getTagLabel = (faq: Faq) => (faq.tags && faq.tags.length > 0 ? faq.tags.map((tag) => tag.name).join(', ') : 'Tanpa tag');

function FaqCard({ faq }: Readonly<{ faq: Faq }>) {
  return (
    <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <FileTextIcon size={20} style={{ color: 'var(--primary)' }} />
        <span
          style={{
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            fontSize: '0.7rem',
            fontWeight: 600,
            background: faq.is_active ? 'var(--success-subtle)' : 'var(--bg-elevated)',
            color: faq.is_active ? 'var(--success)' : 'var(--text-muted)',
          }}
        >
          {faq.is_active ? 'Aktif' : 'Nonaktif'}
        </span>
      </div>

      <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0 }}>{faq.question}</h3>

      <p
        style={{
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
          margin: 0,
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {faq.answer}
      </p>

      <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 'auto' }}>
        {getTagLabel(faq)} &middot; #{faq.sort_order}
      </span>
    </div>
  );
}

type FaqProps = { faqs: Faq[]; total: number; active: number; loading: boolean; error: boolean };

// Overview FAQ
export function FaqOverview({ faqs, total, active, loading, error }: Readonly<FaqProps>) {
  const ready = !loading && !error;
  const placeholder =
    ready && faqs.length > 0
      ? null
      : getPlaceholderText(loading, error, { loading: 'Memuat FAQ...', error: 'Gagal memuat FAQ.', empty: 'Belum ada FAQ.' });

  const subtitle = ready ? (
    <>
      Total {total} FAQ &middot; {active} aktif &middot; {Math.max(0, total - active)} nonaktif
    </>
  ) : null;

  return (
    <OverviewSection title="FAQ" subtitle={subtitle} manageHref="/dashboard/faq" manageLabel="Kelola FAQ" placeholder={placeholder}>
      {faqs.map((faq) => (
        <FaqCard key={faq.id} faq={faq} />
      ))}
    </OverviewSection>
  );
}
