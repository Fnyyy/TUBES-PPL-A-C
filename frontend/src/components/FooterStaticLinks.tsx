'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, StaticPageSummary } from '@/lib/api';

export default function FooterStaticLinks() {
  const [pages, setPages] = useState<StaticPageSummary[]>([]);

  useEffect(() => {
    let active = true;
    api
      .getPublicStaticPages()
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setPages(res.data);
        }
      })
      .catch(() => {
        // Abaikan jika endpoint belum dapat diakses
      });
    return () => {
      active = false;
    };
  }, []);

  if (pages.length === 0) return null;

  return (
    <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.825rem', flexWrap: 'wrap', justifyContent: 'center' }}>
      {pages.map((page) => (
        <Link key={page.id} href={`/pages/${page.slug}`} style={{ color: 'var(--text-muted)' }}>
          {page.title}
        </Link>
      ))}
    </div>
  );
}
