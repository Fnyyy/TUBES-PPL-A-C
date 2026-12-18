'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, extractApiError, StaticPage } from '@/lib/api';
import { ChevronLeftIcon, FileTextIcon } from '@/components/Icons';
import YouthHealLogo from '@/components/YouthHealLogo';

function formatDateID(dateStr?: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function PublicStaticPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === 'string' ? params.slug : '';

  const [page, setPage] = useState<StaticPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasRichContent = /<\/?(p|div|br|strong|b|em|i|u|h2|h3|ul|ol|li|blockquote|a)\b/i.test(page?.content ?? '');

  useEffect(() => {
    if (!slug) return;
    let active = true;

    setLoading(true);
    setNotFound(false);
    setError(null);

    api
      .getStaticPageBySlug(slug)
      .then((res) => {
        if (active) setPage(res.data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const apiErr = err as { status?: number };
        if (apiErr?.status === 404) {
          setNotFound(true);
        } else {
          setError(extractApiError(err));
        }
        setPage(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="container" style={{ padding: '7.5rem 1.5rem 5rem', maxWidth: '820px' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--text-muted)',
          }}
        >
          <ChevronLeftIcon size={16} />
          Kembali ke Beranda
        </Link>
      </div>

      {loading ? (
        <div
          className="card"
          role="status"
          aria-live="polite"
          style={{
            padding: '3rem 2rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
            borderRadius: '26px',
          }}
        >
          Memuat halaman...
        </div>
      ) : notFound ? (
        <div
          className="card"
          style={{
            padding: '3.5rem 2rem',
            textAlign: 'center',
            borderRadius: '26px',
            border: '1px solid rgba(226, 232, 240, 0.95)',
            boxShadow: '0 12px 32px -8px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: 'var(--primary-subtle)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <FileTextIcon size={24} />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem', color: 'var(--text)' }}>
            Halaman Tidak Ditemukan
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', maxWidth: '460px', margin: '0 auto 1.5rem' }}>
            Halaman yang kamu cari belum tersedia atau telah dihapus oleh administrator.
          </p>
          <Link href="/" className="btn btn-primary">
            Kembali ke Beranda
          </Link>
        </div>
      ) : error ? (
        <div
          className="card"
          role="alert"
          style={{
            padding: '2.5rem 2rem',
            textAlign: 'center',
            borderRadius: '26px',
          }}
        >
          <p style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</p>
          <Link href="/" className="btn btn-secondary">
            Kembali ke Beranda
          </Link>
        </div>
      ) : page ? (
        <>
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.9rem', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <YouthHealLogo size={18} color="#ffffff" accentColor="#93c5fd" />
              </div>
              <span className="tech-badge tech-badge-navy">
                INFORMASI PUBLIK // /{page.slug}
              </span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(1.75rem, 3vw, 2.35rem)',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'var(--text)',
                marginBottom: '0.5rem',
              }}
            >
              {page.title}
            </h1>

            <p style={{ fontSize: '0.825rem', color: 'var(--text-dim)', margin: 0 }}>
              Terakhir diperbarui: {formatDateID(page.updated_at)}
            </p>
          </div>

          <article
            className="card"
            style={{
              padding: 'clamp(1.5rem, 4vw, 2.5rem)',
              borderRadius: '26px',
              border: '1px solid rgba(226, 232, 240, 0.95)',
              boxShadow: '0 12px 32px -8px rgba(15, 23, 42, 0.06)',
            }}
          >
            {page.image_url && (
              <img
                src={page.image_url}
                alt={`Gambar ${page.title}`}
                style={{
                  display: 'block',
                  width: '100%',
                  maxHeight: '420px',
                  objectFit: 'cover',
                  borderRadius: '18px',
                  marginBottom: '1.5rem',
                }}
              />
            )}
            <div
              style={{
                whiteSpace: hasRichContent ? 'normal' : 'pre-line',
                lineHeight: 1.85,
                fontSize: '0.975rem',
                color: 'var(--text)',
              }}
            >
              {hasRichContent ? (
                <div dangerouslySetInnerHTML={{ __html: page.content }} />
              ) : page.content}
            </div>
          </article>
        </>
      ) : null}
    </div>
  );
}
