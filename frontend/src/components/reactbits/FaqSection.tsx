"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Faq } from "@/lib/api";
import ScrollReveal from "@/components/reactbits/ScrollReveal";
import FaqCard from "@/components/FaqCard";

// Jumlah FAQ yang ditampilkan di beranda
const PREVIEW_COUNT = 6;

export default function FaqSection() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    api
      .getFaqs()
      .then((res) => {
        setFaqs(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id: number) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const previewFaqs = faqs.slice(0, PREVIEW_COUNT);

  return (
    <section
      id="faq"
      style={{
        padding: "5rem 0",
        background: "linear-gradient(180deg, #f0f7ff 0%, #ffffff 100%)",
        textAlign: "center",
      }}
    >
      <div className="container" style={{ maxWidth: "1000px" }}>
        {/* HEADER */}
        <ScrollReveal delay={0} distance={20}>
          <div
            className="tech-badge tech-badge-cyan"
            style={{ marginBottom: "0.85rem" }}
          >
            BANTUAN // FAQ
          </div>

          <h2
            style={{
              fontSize: "2rem",
              fontWeight: 800,
              color: "var(--text)",
            }}
          >
            Pertanyaan yang Sering Diajukan
          </h2>

          <p
            style={{
              color: "var(--text-muted)",
              maxWidth: "520px",
              margin: "0.5rem auto 2.5rem",
            }}
          >
            Temukan jawaban seputar cara melapor, kerahasiaan identitas, dan
            layanan pendampingan.
          </p>
        </ScrollReveal>

        {/* STATUS */}
        {loading && <p style={{ color: "var(--text-muted)" }}>Memuat FAQ...</p>}

        {error && (
          <p style={{ color: "var(--text-muted)" }}>Gagal memuat FAQ.</p>
        )}

        {!loading && !error && faqs.length === 0 && (
          <p style={{ color: "var(--text-muted)" }}>Belum ada FAQ.</p>
        )}

        {/* FAQ CARDS */}
        {!loading && !error && previewFaqs.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "1.25rem",
              textAlign: "left",
            }}
          >
            {previewFaqs.map((faq, index) => (
              <ScrollReveal
                key={faq.id}
                delay={Math.min(index, 5) * 60}
                distance={20}
              >
                <FaqCard
                  faq={faq}
                  isOpen={openId === faq.id}
                  onToggle={() => toggle(faq.id)}
                />
              </ScrollReveal>
            ))}
          </div>
        )}

        {/* TOMBOL KE HALAMAN SEMUA FAQ */}
        {!loading && !error && faqs.length > 0 && (
          <div style={{ marginTop: "2.5rem" }}>
            <Link href="/faq" className="btn btn-primary">
              Tampilkan lebih banyak
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
