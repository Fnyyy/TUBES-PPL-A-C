'use client';

// [PBI-18] Section CTA Layanan Booking Konseling di Beranda (sesuai PRD Modul 6)

import Link from 'next/link';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import ScrollReveal from '@/components/reactbits/ScrollReveal';
import {
  BuildingIcon,
  CalendarIcon,
  ClockIcon,
  HeartHandshakeIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
} from '@/components/Icons';

const HIGHLIGHT_SLOTS = ['08:00 WIB', '10:00 WIB', '13:00 WIB', '15:00 WIB', '19:30 WIB'];

export default function CounselingCtaBanner() {
  return (
    <section
      aria-labelledby="counseling-cta-heading"
      style={{
        position: 'relative',
        padding: '4.5rem 0',
        background: '#f8fafc',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div className="container">
        <ScrollReveal delay={0} distance={22}>
          <SpotlightCard
            spotlightColor="rgba(2, 132, 199, 0.14)"
            style={{
              padding: '2.5rem',
              borderRadius: '28px',
              border: '1px solid rgba(191, 219, 254, 0.9)',
              background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)',
              boxShadow: '0 18px 42px -12px rgba(30, 58, 138, 0.12)',
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '2rem',
                alignItems: 'center',
              }}
            >
              {/* Kolom Kiri: Copy & CTA */}
              <div>
                <div
                  className="tech-badge tech-badge-navy"
                  style={{ marginBottom: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <HeartHandshakeIcon size={14} aria-hidden="true" />
                  <span>MODUL KONSELING // RESERVASI PRIVAT</span>
                </div>

                <h2
                  id="counseling-cta-heading"
                  style={{
                    fontSize: 'clamp(1.5rem, 2.8vw, 2rem)',
                    fontWeight: 800,
                    color: 'var(--text)',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.25,
                    marginBottom: '0.75rem',
                  }}
                >
                  Butuh Teman Bicara? Jadwalkan Sesi Konseling Privat
                </h2>

                <p
                  style={{
                    fontSize: '0.925rem',
                    color: 'var(--text-muted)',
                    lineHeight: 1.7,
                    marginBottom: '1.5rem',
                    maxWidth: '520px',
                  }}
                >
                  Pilih sesi daring anonim untuk pengguna umum atau tatap muka di Ruang BK sekolah mitra. Atur tanggal serta slot waktu yang nyaman, lalu pantau konfirmasi jadwal dengan kode booking unik.
                </p>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Link
                    href="/konseling"
                    className="btn-pill-primary"
                    style={{
                      padding: '0.8rem 1.65rem',
                      fontSize: '0.9rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    <CalendarIcon size={17} aria-hidden="true" />
                    Jadwalkan Konseling Sekarang
                  </Link>
                  <Link
                    href="/konseling#my-bookings-heading"
                    className="btn-pill-ghost"
                    style={{
                      padding: '0.8rem 1.4rem',
                      fontSize: '0.875rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    <ShieldCheckIcon size={16} aria-hidden="true" />
                    Cek Status Booking
                  </Link>
                </div>
              </div>

              {/* Kolom Kanan: Ringkasan Mode Sesi & Slot Waktu (PRD Section 4.2) */}
              <div style={{ display: 'grid', gap: '0.9rem' }}>
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border)',
                    borderRadius: '18px',
                    padding: '1.1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.85rem',
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '10px',
                      background: 'var(--primary-subtle)',
                      color: 'var(--primary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <MessageSquareIcon size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '0.925rem', fontWeight: 800, margin: '0 0 0.2rem', color: 'var(--text)' }}>
                      Sesi Daring Anonim (Chat / Audio)
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.55 }}>
                      Terbuka bagi remaja dan pengguna umum tanpa harus menampilkan identitas asli.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border)',
                    borderRadius: '18px',
                    padding: '1.1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.85rem',
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '10px',
                      background: '#f0f9ff',
                      color: 'var(--accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <BuildingIcon size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '0.925rem', fontWeight: 800, margin: '0 0 0.2rem', color: 'var(--text)' }}>
                      Tatap Muka di Ruang BK
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.55 }}>
                      Khusus siswa sekolah/kampus mitra bersama Guru BK pilihanmu secara terjadwal.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border)',
                    borderRadius: '18px',
                    padding: '0.95rem 1.25rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      marginBottom: '0.55rem',
                    }}
                  >
                    <ClockIcon size={14} aria-hidden="true" />
                    <span>Slot Waktu Fleksibel Tersedia</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {HIGHLIGHT_SLOTS.map((slot) => (
                      <span
                        key={slot}
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.725rem',
                          fontWeight: 700,
                          padding: '0.25rem 0.65rem',
                          borderRadius: '9999px',
                          background: 'var(--primary-subtle)',
                          color: 'var(--primary)',
                          border: '1px solid var(--primary-border)',
                        }}
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>
      </div>
    </section>
  );
}
