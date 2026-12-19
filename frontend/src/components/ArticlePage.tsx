"use client";

import { useEffect, useState } from "react";
import { api, Article, Tag } from "@/lib/api";
import { SearchIcon } from "@/components/Icons";
import ArticleCard from "@/components/ArticleCard";

export default function ArtikelPage() {
  // Data
  const [articles, setArticles] = useState<Article[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  // Filter dan paginasi
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeTag, setActiveTag] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Status
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Ambil daftar tag untuk filter (sekali saat halaman dibuka)
  useEffect(() => {
    api
      .getTags()
      .then((res) => setTags(res.data))
      .catch((err) => console.error("Gagal mengambil tag:", err));
  }, []);

  // Tunda pencarian 400ms agar tidak memanggil API di setiap ketikan
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Ambil artikel setiap pencarian, tag, atau halaman berubah
  useEffect(() => {
    let cancelled = false;

    const fetchArticles = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await api.getArticles({
          page,
          search: debouncedSearch || undefined,
          tag: activeTag || undefined,
        });

        if (cancelled) return;

        setArticles(res.data);
        setLastPage(res.last_page);
        setTotal(res.total);
      } catch (err) {
        if (cancelled) return;

        console.error("Gagal mengambil artikel:", err);
        setError("Gagal memuat artikel. Silakan coba lagi.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchArticles();

    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, activeTag]);

  // Pilih tag; klik tag yang sama sekali lagi untuk membatalkan filter
  const handleSelectTag = (slug: string) => {
    setActiveTag((prev) => (prev === slug ? "" : slug));
    setPage(1);
  };

  const handleResetFilter = () => {
    setSearch("");
    setDebouncedSearch("");
    setActiveTag("");
    setPage(1);
  };

  const hasFilter = Boolean(debouncedSearch || activeTag);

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
          Artikel Edukasi
        </h1>

        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.9rem",
            marginTop: "0.4rem",
          }}
        >
          Kenali bullying dan jaga kesehatan mentalmu lewat bacaan singkat.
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
          placeholder="Cari judul atau ringkasan artikel..."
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
            onClick={() => {
              setActiveTag("");
              setPage(1);
            }}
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
          {error}
        </div>
      ) : loading ? (
        <p
          style={{
            textAlign: "center",
            color: "var(--text-muted)",
            padding: "3rem 0",
          }}
        >
          Memuat artikel...
        </p>
      ) : articles.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            color: "var(--text-muted)",
            padding: "3rem 0",
          }}
        >
          <p style={{ fontWeight: 600 }}>Artikel tidak ditemukan.</p>

          <p style={{ fontSize: "0.85rem" }}>
            Coba gunakan kata kunci atau kategori lain.
          </p>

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
            Menampilkan {articles.length} dari {total} artikel
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: "1.5rem",
              alignItems: "start",
            }}
          >
            {articles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                activeTag={activeTag}
                onTagClick={handleSelectTag}
              />
            ))}
          </div>

          {/* PAGINASI */}
          {lastPage > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "1rem",
                marginTop: "2.5rem",
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Sebelumnya
              </button>

              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Halaman {page} dari {lastPage}
              </span>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                disabled={page >= lastPage}
              >
                Berikutnya
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
