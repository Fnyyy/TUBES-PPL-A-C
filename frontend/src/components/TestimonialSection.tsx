'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, extractApiError, type Testimonial } from '@/lib/api';
import ScrollReveal from '@/components/reactbits/ScrollReveal';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import TestimonialCard from '@/components/testimonials/TestimonialCard';

export default function TestimonialSection() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const loadTestimonials = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getTestimonials();
      if (!Array.isArray(response.data)) throw new Error('Respons cerita keberhasilan tidak valid.');
      if (mounted.current) setTestimonials(response.data);
    } catch (requestError) {
      if (mounted.current) setError(apiErrorMessage(requestError));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void loadTestimonials();
    return () => { mounted.current = false; };
  }, [loadTestimonials]);

  return (
    <section id="testimoni" style={{ padding: '5rem 0', background: '#ffffff', textAlign: 'center' }}>
      <div className="container">
        <ScrollReveal delay={0} distance={20}>
          <div className="tech-badge tech-badge-navy" style={{ marginBottom: '0.85rem' }}>CERITA KEBERHASILAN // PEMULIHAN</div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text)' }}>Cerita Keberhasilan</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '540px', margin: '0.5rem auto 2.5rem' }}>
            Kisah nyata dengan identitas yang disamarkan dari mereka yang berani bersuara dan bangkit bersama YouthHeal.
          </p>
        </ScrollReveal>

        {loading && <p role="status" aria-live="polite" style={{ color: 'var(--text-muted)' }}>Memuat cerita keberhasilan…</p>}
        {error && (
          <div role="alert" style={{ color: 'var(--danger)', margin: '0 auto 1.5rem' }}>
            <p>{error}</p>
            <button type="button" onClick={() => void loadTestimonials()} className="btn btn-secondary">Coba lagi</button>
          </div>
        )}
        {!loading && !error && testimonials.length === 0 && (
          <p style={{ color: 'var(--text-muted)' }}>Belum ada cerita keberhasilan yang dipublikasikan.</p>
        )}

        {!loading && !error && testimonials.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'stretch', gap: '1.5rem' }}>
            {testimonials.map((item, index) => (
              <div key={item.id} style={{ width: '100%', maxWidth: '340px', display: 'flex' }}>
                <ScrollReveal delay={(index % 3) * 120} distance={30} style={{ width: '100%', display: 'flex' }}>
                  <SpotlightCard spotlightColor="rgba(2, 132, 199, 0.15)" style={{ padding: 0, border: 'none', background: 'transparent', boxShadow: 'none', width: '100%' }}>
                    <TestimonialCard testimonial={item} />
                  </SpotlightCard>
                </ScrollReveal>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function apiErrorMessage(error: unknown): string {
  return extractApiError(error);
}
