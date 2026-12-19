"use client";

import { useEffect, useMemo, useState } from "react";
import { api, Faq, Tag } from "@/lib/api";
import { SearchIcon } from "@/components/Icons";
import FaqCard from "@/components/FaqCard";

export default function FaqPage() {
  // Data
  const [faqs, setFaqs] = useState<Faq[]>([]);

  // Filter
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  // Status
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // FAQ biasanya sedikit, jadi diambil sekali lalu dicari/difilter di browser
  useEffect(() => {
    api
      .getFaqs()
      .then((res) => {
        setFaqs(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  // Daftar tag diambil dari FAQ yang ada, sehingga tag milik artikel
  // yang tidak dipakai FAQ tidak muncul sebagai filter kosong
  const tags = useMemo(() => {
    const map = new Map<number, Tag>();

    faqs.forEach((faq) => {
      faq.tags?.forEach((tag) => map.set(tag.id, tag));
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name, "id"),
    );
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return faqs.filter((faq) => {
      const matchesTag =
        !activeTag || faq.tags?.some((tag) => tag.slug === activeTag);

      const matchesSearch =
        !keyword ||
        faq.question.toLowerCase().includes(keyword) ||
        faq.answer.toLowerCase().includes(keyword);

      return matchesTag && matchesSearch;
    });
  }, [faqs, search, activeTag]);

  const toggle = (id: number) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  // Pilih tag; klik tag yang sama sekali lagi untuk membatalkan filter
  const handleSelectTag = (slug: string) => {
    setActiveTag((prev) => (prev === slug ? "" : slug));
  };

  const handleResetFilter = () => {
    setSearch("");
    setActiveTag("");
  };

  const hasFilter = Boolean(search.trim() || activeTag);

  return (
    <div className="container" style={{ padding: "7rem 1.5rem 5rem" }}>
      {/* HEADER */}
      <div
        style={{
          borderBottom: "1px solid var(--border)",
          paddingBottom: "1.25rem",
          marginBottom: "2rem",
        }}
      >
        <h1 style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
          Pertanyaan yang Sering Diajukan
        </h1>

        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.9rem",
            marginTop: "0.4rem",
          }}
        >
          Temukan jawaban seputar cara melapor, kerahasiaan identitas, dan
          layanan pendampingan.
        </p>
      </div>

      {/* SEARCH */}
      <div
        style={{
          position: "relative",
          maxWidth: "460px",
          width: "100%",
          marginBottom: "1rem",
        }}
      >
        <input
          type="text"
          className="form-input"
          placeholder="Cari pertanyaan atau jawaban..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ paddingLeft: "2.5rem", fontSize: "0.85rem" }}
        />

        <SearchIcon
          size={16}
          style={{
            position: "absolute",
            left: "0.85rem",
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-dim)",
          }}
        />
      </div>

      {/* FILTER KATEGORI */}
      {tags.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            marginBottom: "1.5rem",
          }}
        >
          <button
            type="button"
            className={`btn ${activeTag === "" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTag("")}
            style={{ fontSize: "0.75rem", padding: "0.35rem 0.85rem" }}
          >
            Semua
          </button>

          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className={`btn ${activeTag === tag.slug ? "btn-primary" : "btn-secondary"}`}
              onClick={() => handleSelectTag(tag.slug)}
              aria-pressed={activeTag === tag.slug}
              style={{ fontSize: "0.75rem", padding: "0.35rem 0.85rem" }}
            >
              {tag.name}
            </button>
          ))}
        </div>
      )}

      {/* HASIL */}
      {error ? (
        <div
          style={{
            padding: "0.85rem 1rem",
            borderRadius: "var(--radius-sm)",
            background: "#fee2e2",
            color: "#b91c1c",
          }}
        >
          Gagal memuat FAQ. Silakan coba lagi.
        </div>
      ) : loading ? (
        <p
          style={{
            textAlign: "center",
            color: "var(--text-muted)",
            padding: "3rem 0",
          }}
        >
          Memuat FAQ...
        </p>
      ) : filteredFaqs.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            color: "var(--text-muted)",
            padding: "3rem 0",
          }}
        >
          <p style={{ fontWeight: 600 }}>
            {faqs.length === 0 ? "Belum ada FAQ." : "FAQ tidak ditemukan."}
          </p>

          {faqs.length > 0 && (
            <p style={{ fontSize: "0.85rem" }}>
              Coba gunakan kata kunci atau kategori lain.
            </p>
          )}

          {hasFilter && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetFilter}
              style={{ marginTop: "0.75rem" }}
            >
              Reset filter
            </button>
          )}
        </div>
      ) : (
        <>
          <p
            style={{
              color: "var(--text-dim)",
              fontSize: "0.8rem",
              marginBottom: "1rem",
            }}
          >
            Menampilkan {filteredFaqs.length} dari {faqs.length} FAQ
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: "1.25rem",
              alignItems: "start",
            }}
          >
            {filteredFaqs.map((faq) => (
              <FaqCard
                key={faq.id}
                faq={faq}
                isOpen={openId === faq.id}
                onToggle={() => toggle(faq.id)}
                activeTag={activeTag}
                onTagClick={handleSelectTag}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
