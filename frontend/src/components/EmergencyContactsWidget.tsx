'use client';

import { useEffect, useState } from 'react';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import ScrollReveal from '@/components/reactbits/ScrollReveal';
import ScrollTextReveal from '@/components/reactbits/ScrollTextReveal';
import { PhoneIcon, SearchIcon } from '@/components/Icons';

export interface EmergencyContactItem {
  id: number;
  institution_name: string;
  phone_number: string;
  description?: string | null;
  operational_hours?: string | null;
  sort_order?: number;
  is_active?: boolean;
  tel_link?: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';

const FALLBACK_CONTACTS: EmergencyContactItem[] = [
  {
    id: 1,
    institution_name: 'SAPA 129 (KemenPPPA)',
    phone_number: '129',
    operational_hours: '24 Jam',
    description:
      'Layanan pengaduan dan pendampingan psikologis/hukum bagi anak dan perempuan korban kekerasan atau perundungan.',
    is_active: true,
  },
  {
    id: 2,
    institution_name: 'SEJIWA (Kemenkes)',
    phone_number: '119',
    operational_hours: '24 Jam',
    description:
      'Layanan konsultasi dan dukungan kesehatan mental darurat untuk membantu mengatasi kecemasan atau tekanan emosional.',
    is_active: true,
  },
  {
    id: 3,
    institution_name: 'KPAI (Komisi Perlindungan Anak Indonesia)',
    phone_number: '+628111900129',
    operational_hours: 'Senin - Jumat (08.00 - 16.00)',
    description:
      'Pengaduan dan perlindungan hak anak terkait kasus perundungan, kekerasan di sekolah, maupun eksploitasi.',
    is_active: true,
  },
];

export default function EmergencyContactsWidget() {
  const [contacts, setContacts] = useState<EmergencyContactItem[]>(FALLBACK_CONTACTS);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadContacts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) {
          params.set('search', search.trim());
        }

        const qs = params.toString();
        const url = `${API_BASE}/emergency-contacts${qs ? `?${qs}` : ''}`;

        const res = await fetch(url, {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const json = await res.json();
        const rawList: EmergencyContactItem[] = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
          ? json
          : [];

        const onlyActive = rawList.filter((item) => item.is_active !== false);

        if (active) {
          if (onlyActive.length > 0) {
            setContacts(onlyActive);
          } else if (search.trim()) {
            setContacts([]);
          } else {
            setContacts(FALLBACK_CONTACTS);
          }
        }
      } catch {
        if (active) {
          const q = search.trim().toLowerCase();
          if (!q) {
            setContacts(FALLBACK_CONTACTS);
          } else {
            setContacts(
              FALLBACK_CONTACTS.filter(
                (item) =>
                  item.institution_name.toLowerCase().includes(q) ||
                  item.phone_number.toLowerCase().includes(q) ||
                  (item.description || '').toLowerCase().includes(q)
              )
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadContacts();

    return () => {
      active = false;
    };
  }, [search]);

  return (
    <section
      id="kontak-darurat"
      style={{
        position: 'relative',
        padding: '5rem 0',
        background: '#f8fafc',
        borderTop: '1px solid rgba(226, 232, 240, 0.8)',
      }}
    >
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <ScrollReveal delay={0} distance={12}>
            <div className="tech-badge tech-badge-navy" style={{ marginBottom: '0.85rem' }}>
              BANTUAN &amp; LAYANAN DARURAT // 24/7
            </div>
          </ScrollReveal>

          <ScrollReveal delay={80} distance={16}>
            <h2
              style={{
                fontSize: '2rem',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'var(--text)',
              }}
            >
              <ScrollTextReveal
                text="Kontak Darurat & Pendampingan"
                delay={90}
                wordDelay={35}
              />
            </h2>
          </ScrollReveal>

          <ScrollReveal delay={180} distance={14}>
            <p
              style={{
                color: 'var(--text-muted)',
                fontSize: '0.975rem',
                maxWidth: '580px',
                margin: '0.5rem auto 1.75rem',
              }}
            >
              Hubungi layanan bantuan resmi jika kamu atau orang di sekitarmu
              membutuhkan dukungan segera.
            </p>
          </ScrollReveal>

          <div
            style={{
              maxWidth: '420px',
              margin: '0 auto',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: '1rem',
                color: 'var(--text-muted)',
                display: 'flex',
                pointerEvents: 'none',
              }}
            >
              <SearchIcon size={16} />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari instansi atau nomor..."
              style={{
                width: '100%',
                padding: '0.7rem 1rem 0.7rem 2.5rem',
                borderRadius: '9999px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: 'var(--text)',
                fontSize: '0.875rem',
                boxShadow: '0 6px 18px -6px rgba(15, 23, 42, 0.08)',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {loading && (
          <div
            style={{
              textAlign: 'center',
              padding: '2rem',
              color: 'var(--text-muted)',
              fontSize: '0.9rem',
            }}
          >
            Memuat daftar kontak darurat...
          </div>
        )}

        {!loading && contacts.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              padding: '2.5rem 1.5rem',
              borderRadius: '24px',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              color: 'var(--text-muted)',
              fontSize: '0.9rem',
            }}
          >
            Tidak ada kontak darurat yang cocok dengan pencarian tersebut.
          </div>
        )}

        {!loading && contacts.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {contacts.map((contact, idx) => {
              const cleaned = contact.phone_number.replace(/[^0-9+]/g, '');
              const telHref = contact.tel_link || `tel:${cleaned}`;

              return (
                <ScrollReveal key={contact.id} delay={120 + idx * 60} distance={20}>
                  <SpotlightCard
                    spotlightColor="rgba(2, 132, 199, 0.15)"
                    style={{
                      padding: '1.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%',
                      borderRadius: '26px',
                      border: '1px solid rgba(226, 232, 240, 0.9)',
                      background: 'rgba(255, 255, 255, 0.95)',
                      boxShadow: '0 12px 32px -8px rgba(15, 23, 42, 0.08)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        marginBottom: '0.9rem',
                      }}
                    >
                      <h3
                        style={{
                          fontSize: '1.1rem',
                          fontWeight: 800,
                          margin: 0,
                          color: 'var(--text)',
                        }}
                      >
                        {contact.institution_name}
                      </h3>
                      {contact.operational_hours && (
                        <span
                          className="tech-badge tech-badge-navy"
                          style={{ flexShrink: 0 }}
                        >
                          {contact.operational_hours}
                        </span>
                      )}
                    </div>

                    <div
                      className="tech-font"
                      style={{
                        fontSize: '1rem',
                        fontWeight: 700,
                        color: 'var(--primary)',
                        marginBottom: '0.75rem',
                      }}
                    >
                      {contact.phone_number}
                    </div>

                    {contact.description && (
                      <p
                        style={{
                          fontSize: '0.875rem',
                          color: 'var(--text-muted)',
                          lineHeight: 1.6,
                          margin: '0 0 1.35rem',
                          flex: 1,
                        }}
                      >
                        {contact.description}
                      </p>
                    )}

                    <a
                      href={telHref}
                      className="btn-pill-primary"
                      style={{
                        width: '100%',
                        justifyContent: 'center',
                        padding: '0.65rem 1rem',
                        fontSize: '0.85rem',
                        marginTop: 'auto',
                      }}
                    >
                      <PhoneIcon size={16} />
                      Hubungi Sekarang
                    </a>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}