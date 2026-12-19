"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Article } from "@/lib/api";
import ScrollReveal from "@/components/reactbits/ScrollReveal";
import ArticleCard from "./ArticleCard";

// Jumlah artikel yang ditampilkan di beranda
const PREVIEW_COUNT = 3;

export default function ArticleSection() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [message, setMessage] = useState("Memuat artikel...");

  useEffect(() => {
    api
      .getArticles({ per_page: PREVIEW_COUNT })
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
                <ArticleCard article={article} />
              </ScrollReveal>
            </div>
          ))}
        </div>

        {articles.length > 0 && (
          <div style={{ marginTop: "2.5rem" }}>
            <Link href="/artikel" className="btn btn-primary">
              Tampilkan lebih banyak
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
