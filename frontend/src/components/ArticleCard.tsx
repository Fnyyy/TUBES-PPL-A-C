"use client";

import { Article } from "@/lib/api";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

interface ArticleCardProps {
  article: Article;
  // Jika diisi, tag bisa diklik (dipakai di halaman daftar artikel untuk filter)
  onTagClick?: (slug: string) => void;
  // Slug tag yang sedang aktif difilter (untuk menandai chip)
  activeTag?: string;
}

export default function ArticleCard({
  article,
  onTagClick,
  activeTag,
}: ArticleCardProps) {
  return (
    <SpotlightCard
      spotlightColor="rgba(2, 132, 199, 0.15)"
      style={{
        padding: "2rem",
        borderRadius: "26px",
        border: "1px solid rgba(226, 232, 240, 0.9)",
        background: "#ffffff",
        boxShadow: "0 12px 32px -8px rgba(15, 23, 42, 0.08)",
        textAlign: "left",
      }}
    >
      <span style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>
        {new Date(article.created_at).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </span>

      {/* TAG */}
      {article.tags && article.tags.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.35rem",
            marginTop: "0.6rem",
          }}
        >
          {article.tags.map((tag) => {
            const isActive = activeTag === tag.slug;
            const chipStyle = {
              fontSize: "0.7rem",
              fontWeight: 600,
              padding: "0.2rem 0.6rem",
              borderRadius: "999px",
              border: "1px solid rgba(2, 132, 199, 0.25)",
              background: isActive
                ? "var(--primary)"
                : "rgba(2, 132, 199, 0.08)",
              color: isActive ? "#ffffff" : "var(--primary)",
            } as const;

            return onTagClick ? (
              <button
                key={tag.id}
                type="button"
                onClick={() => onTagClick(tag.slug)}
                style={{ ...chipStyle, cursor: "pointer" }}
              >
                {tag.name}
              </button>
            ) : (
              <span key={tag.id} style={chipStyle}>
                {tag.name}
              </span>
            );
          })}
        </div>
      )}

      <h3
        style={{
          fontSize: "1.15rem",
          fontWeight: 800,
          margin: "0.6rem 0 0.5rem",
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
  );
}
