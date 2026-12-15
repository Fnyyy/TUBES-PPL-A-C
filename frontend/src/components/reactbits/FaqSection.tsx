"use client";

import { useEffect, useState } from "react";
import { api, Faq } from "@/lib/api";
import ScrollReveal from "@/components/reactbits/ScrollReveal";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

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
        {!loading && !error && faqs.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "1.25rem",
              textAlign: "left",
            }}
          >
            {faqs.map((faq, index) => {
              const isOpen = openId === faq.id;

              return (
                <ScrollReveal
                  key={faq.id}
                  delay={Math.min(index, 5) * 60}
                  distance={20}
                >
                  <SpotlightCard
                    spotlightColor="rgba(2, 132, 199, 0.12)"
                    style={{
                      height: "100%",
                      padding: "1.5rem",
                      borderRadius: "20px",
                      border: isOpen
                        ? "1px solid rgba(2, 132, 199, 0.4)"
                        : "1px solid rgba(226, 232, 240, 0.9)",
                      background: "#ffffff",
                      boxShadow: isOpen
                        ? "0 16px 36px -12px rgba(2, 132, 199, 0.18)"
                        : "0 8px 24px -10px rgba(15, 23, 42, 0.08)",
                      transition: "all 0.25s ease",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(faq.id)}
                      aria-expanded={isOpen}
                      style={{
                        width: "100%",
                        padding: 0,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "0.55rem",
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      {/* ICON */}
                      <div
                        style={{
                          width: "2.5rem",
                          height: "2.5rem",
                          borderRadius: "12px",
                          display: "grid",
                          placeItems: "center",
                          background: "rgba(2, 132, 199, 0.1)",
                          color: "var(--primary)",
                          fontSize: "1.1rem",
                          fontWeight: 800,
                        }}
                      >
                        ?
                      </div>

                      {/* CATEGORY */}
                      {faq.category && (
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            color: "var(--primary)",
                            textTransform: "uppercase",
                            letterSpacing: "0.05em",
                          }}
                        >
                          {faq.category}
                        </span>
                      )}

                      {/* QUESTION */}
                      <span
                        style={{
                          fontSize: "1rem",
                          fontWeight: 700,
                          color: "var(--text)",
                          lineHeight: 1.5,
                        }}
                      >
                        {faq.question}
                      </span>

                      {/* TOGGLE */}
                      <span
                        style={{
                          marginTop: "0.25rem",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          color: "var(--primary)",
                        }}
                      >
                        {isOpen ? "Tutup jawaban −" : "Lihat jawaban +"}
                      </span>
                    </button>

                    {/* ANSWER */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateRows: isOpen ? "1fr" : "0fr",
                        transition: "grid-template-rows 0.3s ease",
                      }}
                    >
                      <div style={{ overflow: "hidden" }}>
                        <p
                          style={{
                            margin: 0,
                            paddingTop: isOpen ? "1rem" : 0,
                            fontSize: "0.9rem",
                            color: "var(--text-muted)",
                            lineHeight: 1.7,
                            whiteSpace: "pre-line",
                            opacity: isOpen ? 1 : 0,
                            transition: "opacity 0.25s ease",
                          }}
                        >
                          {faq.answer}
                        </p>
                      </div>
                    </div>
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
