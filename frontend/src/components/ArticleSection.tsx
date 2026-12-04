"use client";

import { useEffect, useState } from "react";
import { api, Article } from "@/lib/api";
import ScrollReveal from "@/components/reactbits/ScrollReveal";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

export default function ArticleSection() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [message, setMessage] = useState("Memuat artikel...");

  useEffect(() => {
    api
      .getArticles()
      .then((res) => {
        setArticles(res.data);
        setMessage(res.data.length ? "" : "Belum ada artikel.");
      })
      .catch(() => setMessage("Gagal memuat artikel."));
  }, []);

  return (
    <section
      id="artikel"
      style={{
        padding: "5rem 0",
        background: "linear-gradient(180deg, #ffffff 0%, #f0f7ff 100%)",
        textAlign: "center",
      }}
    >
      <div className="container">
        <ScrollReveal delay={0} distance={20}>
          <div
            className="tech-badge tech-badge-cyan"
            style={{ marginBottom: "0.85rem" }}
          >
            BERITA // EDUKASI
          </div>
          <h2
            style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text)" }}
          >
            Artikel Edukasi
          </h2>
          <p
            style={{
              color: "var(--text-muted)",
              maxWidth: "520px",
              margin: "0.5rem auto 2.5rem",
            }}
          >
            Kenali bullying dan jaga kesehatan mentalmu lewat bacaan singkat.
          </p>
        </ScrollReveal>

        {message && <p style={{ color: "var(--text-muted)" }}>{message}</p>}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "flex-start",
            gap: "1.5rem",
          }}
        >
          {articles.map((article, index) => (
            <div key={article.id} style={{ width: "100%", maxWidth: "340px" }}>
              <ScrollReveal delay={(index % 3) * 120} distance={30}>
                <SpotlightCard
                  spotlightColor="rgba(2, 132, 199, 0.15)"
                  style={{
                    padding: "2rem",
                    borderRadius: "26px",
                    border: "1px solid rgba(226, 232, 240, 0.9)",
                    background: "#ffffff",
                    boxShadow: "0 12px 32px -8px rgba(15, 23, 42, 0.08)",
                  }}
                >
                  <span
                    style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}
                  >
                    {new Date(article.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: 800,
                      margin: "0.5rem 0",
                    }}
                  >
                    {article.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--text-muted)",
                      lineHeight: 1.6,
                      marginBottom: "1rem",
                    }}
                  >
                    {article.excerpt}
                  </p>
                  <details style={{ fontSize: "0.875rem" }}>
                    <summary
                      style={{
                        cursor: "pointer",
                        color: "var(--primary)",
                        fontWeight: 700,
                      }}
                    >
                      Baca selengkapnya
                    </summary>
                    <p
                      style={{
                        whiteSpace: "pre-line",
                        lineHeight: 1.7,
                        marginTop: "0.75rem",
                      }}
                    >
                      {article.content}
                    </p>
                  </details>
                </SpotlightCard>
              </ScrollReveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
