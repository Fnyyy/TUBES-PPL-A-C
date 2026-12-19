"use client";

import { Faq } from "@/lib/api";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

interface FaqCardProps {
  faq: Faq;
  isOpen: boolean;
  onToggle: () => void;
  // Jika diisi, tag bisa diklik (dipakai di halaman semua FAQ untuk filter)
  onTagClick?: (slug: string) => void;
  // Slug tag yang sedang aktif difilter (untuk menandai chip)
  activeTag?: string;
}

export default function FaqCard({
  faq,
  isOpen,
  onToggle,
  onTagClick,
  activeTag,
}: FaqCardProps) {
  return (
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
        textAlign: "left",
      }}
    >
      {/* TAG (di luar tombol toggle agar tidak ada button di dalam button) */}
      {faq.tags && faq.tags.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.35rem",
            marginBottom: "0.85rem",
          }}
        >
          {faq.tags.map((tag) => {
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

      <button
        type="button"
        onClick={onToggle}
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
  );
}
