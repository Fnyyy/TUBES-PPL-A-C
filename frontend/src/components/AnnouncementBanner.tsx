'use client';

import { useState, useEffect } from 'react';
import { api, Announcement, AnnouncementCategory } from '@/lib/api';
import {
  MegaphoneIcon,
  CalendarIcon,
  BuildingIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@/components/Icons';

const CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  kampanye: 'KAMPANYE',
  sekolah: 'INFO SEKOLAH',
  mitra: 'MITRA RESMI',
  umum: 'PENGUMUMAN',
};

function formatDateRange(startDate: string, endDate: string): string {
  const opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
  const start = new Date(`${startDate}T00:00:00`).toLocaleDateString('id-ID', opts);
  const end = new Date(`${endDate}T00:00:00`).toLocaleDateString('id-ID', opts);
  return start === end ? start : `${start} – ${end}`;
}

export default function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let mounted = true;
    api
      .getActiveAnnouncements()
      .then((res) => {
        if (mounted && Array.isArray(res.data)) {
          setAnnouncements(res.data);
        }
      })
      .catch(() => {
        // Silent fallback if backend unavailable or no active announcements
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (announcements.length <= 1 || paused || dismissed) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % announcements.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [announcements.length, paused, dismissed]);

  if (dismissed || announcements.length === 0) {
    return null;
  }

  const current = announcements[activeIndex] ?? announcements[0];
  const categoryLabel = CATEGORY_LABELS[current.category] || 'PENGUMUMAN';
  const urgency = current.priority ?? 'normal';
  const urgencyStyle = urgency === 'urgent'
    ? { border: '1px solid rgba(248, 113, 113, 0.7)', background: 'linear-gradient(135deg, rgba(127, 29, 29, 0.96), rgba(185, 28, 28, 0.84))', shadow: '0 16px 40px -10px rgba(220, 38, 38, 0.42)', accent: '#fecaca', label: 'URGENT' }
    : urgency === 'important'
      ? { border: '1px solid rgba(250, 204, 21, 0.68)', background: 'linear-gradient(135deg, rgba(113, 63, 18, 0.96), rgba(161, 98, 7, 0.84))', shadow: '0 16px 40px -10px rgba(202, 138, 4, 0.35)', accent: '#fef08a', label: 'PENTING' }
      : { border: '1px solid rgba(56, 189, 248, 0.32)', background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.84) 0%, rgba(30, 58, 138, 0.48) 100%)', shadow: '0 16px 40px -10px rgba(2, 132, 199, 0.25)', accent: '#7dd3fc', label: 'NORMAL' };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + announcements.length) % announcements.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % announcements.length);
  };

  return (
    <div
      className="container"
      style={{ position: 'relative', zIndex: 3, marginBottom: '2rem' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        role="region"
        aria-label="Pengumuman Aktif"
        style={{
          position: 'relative',
          padding: '1.1rem 1.35rem',
          borderRadius: '22px',
          border: urgencyStyle.border,
          background: urgencyStyle.background,
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: urgencyStyle.shadow,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.95rem', flex: 1, minWidth: '260px' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background:
                'linear-gradient(135deg, rgba(30, 58, 138, 0.85) 0%, rgba(2, 132, 199, 0.55) 100%)',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              color: '#7dd3fc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 0 16px rgba(56, 189, 248, 0.25)',
            }}
          >
            <MegaphoneIcon size={18} />
          </div>

          <div style={{ flex: 1 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                flexWrap: 'wrap',
                marginBottom: '0.4rem',
              }}
            >
              <span className="tech-badge tech-badge-glow" style={{ padding: '0.2rem 0.6rem', fontSize: '0.675rem' }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: '#38bdf8',
                    boxShadow: '0 0 6px #38bdf8',
                  }}
                />
                {categoryLabel}
              </span>
              <span style={{ color: urgencyStyle.accent, fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.06em' }}>{urgencyStyle.label}</span>

              {current.partner_name && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '9999px',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    color: '#e0f2fe',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                  }}
                >
                  <BuildingIcon size={11} />
                  {current.partner_name}
                </span>
              )}

              <span
                className="tech-font"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.7rem',
                  color: '#94a3b8',
                }}
              >
                <CalendarIcon size={11} />
                {formatDateRange(current.start_date, current.end_date)}
              </span>
            </div>

            <div
              style={{
                fontSize: '0.975rem',
                fontWeight: 700,
                color: '#ffffff',
                lineHeight: 1.35,
                marginBottom: '0.25rem',
              }}
            >
              {current.title}
            </div>

            <p
              style={{
                fontSize: '0.84rem',
                color: '#cbd5e1',
                lineHeight: 1.55,
                margin: 0,
              }}
            >
              {current.content}
            </p>
          </div>
        </div>

        {/* Carousel & Dismiss Controls */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            alignSelf: 'center',
          }}
        >
          {announcements.length > 1 && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.2rem 0.4rem',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Pengumuman sebelumnya"
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  border: 'none',
                  background: 'transparent',
                  color: '#cbd5e1',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <ChevronLeftIcon size={14} />
              </button>
              <span className="tech-font" style={{ fontSize: '0.7rem', color: '#7dd3fc', minWidth: '28px', textAlign: 'center' }}>
                {activeIndex + 1}/{announcements.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Pengumuman berikutnya"
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  border: 'none',
                  background: 'transparent',
                  color: '#cbd5e1',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <ChevronRightIcon size={14} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Tutup banner pengumuman"
            title="Tutup sementara"
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              background: 'rgba(255, 255, 255, 0.06)',
              color: '#94a3b8',
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
