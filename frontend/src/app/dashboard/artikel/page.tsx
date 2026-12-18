"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { FileTextIcon, SearchIcon } from "@/components/Icons";

interface Tag {
  id: number;
  name: string;
  slug: string;
}
interface Article {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  image_path: string | null;
  image_url: string | null;
  tags?: Tag[];
  created_at: string;
  updated_at: string;
}

interface ArticleForm {
  title: string;
  excerpt: string;
  content: string;
  image_url: string;
  tag_ids: number[];
}

const initialForm: ArticleForm = {
  title: "",
  excerpt: "",
  content: "",
  image_url: "",
  tag_ids: [],
};

export default function ArticlePage() {
  const router = useRouter();

  // Daftar semua tag yang bisa dipilih
  const [allTags, setAllTags] = useState<Tag[]>([]);

  // Data artikel
  const [articles, setArticles] = useState<Article[]>([]);

  // Loading dan error
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search
  const [articleSearch, setArticleSearch] = useState("");

  // Modal tambah/edit
  const [showModal, setShowModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  // Form artikel
  const [articleForm, setArticleForm] = useState<ArticleForm>(initialForm);

  // Memastikan pengguna sudah login
  useEffect(() => {
    const token = localStorage.getItem("youtheal_token");

    if (!token) {
      router.push("/login");
      return;
    }

    fetchArticles();
    fetchTags();
  }, [router]);

  // READ: Mengambil daftar artikel dari backend
  const fetchArticles = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.getArticles();

      setArticles(response.data);
    } catch (err) {
      console.error("Gagal mengambil artikel:", err);
      setError("Gagal memuat artikel. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // READ: Mengambil daftar tag untuk pilihan di form
  const fetchTags = async () => {
    try {
      const response = await api.getAdminTags();

      setAllTags(response.data);
    } catch (err) {
      console.error("Gagal mengambil tag:", err);
    }
  };

  // Membuka modal untuk menambahkan artikel
  const handleAddArticle = () => {
    setEditingArticle(null);
    setArticleForm(initialForm);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Membuka modal untuk mengedit artikel
  const handleEditArticle = (article: Article) => {
    setEditingArticle(article);

    setArticleForm({
      title: article.title,
      excerpt: article.excerpt,
      content: article.content,
      image_url: article.image_url || "",
      tag_ids: article.tags?.map((tag) => tag.id) ?? [],
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Menutup modal
  const handleCloseModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingArticle(null);
    setArticleForm(initialForm);
    setError("");
  };

  // Mengubah isi form
  const handleFormChange = (field: keyof ArticleForm, value: string) => {
    setArticleForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Memilih atau membatalkan pilihan tag
  const handleToggleTag = (tagId: number) => {
    setArticleForm((prev) => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter((id) => id !== tagId)
        : [...prev.tag_ids, tagId],
    }));
  };

  // CREATE dan UPDATE: Menyimpan artikel ke backend
  const handleSaveArticle = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      title: articleForm.title.trim(),
      excerpt: articleForm.excerpt.trim(),
      content: articleForm.content.trim(),
      image_url: articleForm.image_url.trim() || null,
      tags: articleForm.tag_ids,
    };

    try {
      if (editingArticle) {
        // UPDATE
        await api.updateArticle(editingArticle.id, payload);

        setSuccess("Artikel berhasil diperbarui!");
      } else {
        // CREATE
        await api.createArticle(payload);

        setSuccess("Artikel berhasil ditambahkan!");
      }

      setShowModal(false);
      setEditingArticle(null);
      setArticleForm(initialForm);

      await fetchArticles();
    } catch (err: any) {
      console.error("Gagal menyimpan artikel:", err);

      const validationErrors = err.data?.errors;

      if (validationErrors) {
        const firstError = Object.values(validationErrors)
          .flat()
          .find((message) => typeof message === "string");

        setError(
          typeof firstError === "string"
            ? firstError
            : "Data artikel tidak valid.",
        );
      } else {
        setError(
          err.data?.message || "Gagal menyimpan artikel. Silakan coba lagi.",
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // DELETE: Menghapus artikel dari backend
  const handleDeleteArticle = async (id: number) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus artikel ini?",
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.deleteArticle(id);

      setSuccess("Artikel berhasil dihapus!");

      await fetchArticles();
    } catch (err: any) {
      console.error("Gagal menghapus artikel:", err);

      setError(
        err.data?.message || "Gagal menghapus artikel. Silakan coba lagi.",
      );
    }
  };

  // Filter artikel berdasarkan judul
  const filteredArticles = useMemo(() => {
    return articles.filter((article) =>
      article.title.toLowerCase().includes(articleSearch.toLowerCase()),
    );
  }, [articles, articleSearch]);

  // Format tanggal
  const formatDate = (date: string) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="container" style={{ padding: "7rem 1.5rem 5rem" }}>
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "1.25rem",
          marginBottom: "2rem",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "1.75rem",
              fontWeight: 800,
              margin: 0,
            }}
          >
            Manajemen Artikel
          </h1>

          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              marginTop: "0.4rem",
            }}
          >
            Kelola artikel edukasi mengenai bullying dan kesehatan mental.
          </p>
        </div>

        <button className="btn btn-primary" onClick={handleAddArticle}>
          + Tambah Artikel
        </button>
      </div>

      {/* NOTIFIKASI */}
      {success && (
        <div
          style={{
            padding: "0.85rem 1rem",
            marginBottom: "1rem",
            borderRadius: "var(--radius-sm)",
            background: "var(--success-subtle)",
            color: "var(--success)",
          }}
        >
          {success}
        </div>
      )}

      {error && !showModal && (
        <div
          style={{
            padding: "0.85rem 1rem",
            marginBottom: "1rem",
            borderRadius: "var(--radius-sm)",
            background: "#fee2e2",
            color: "#b91c1c",
          }}
        >
          {error}
        </div>
      )}

      {/* STATISTIK */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div className="card" style={{ padding: "1.25rem" }}>
          <div
            style={{
              color: "var(--text-muted)",
              fontSize: "0.8rem",
            }}
          >
            Total Artikel
          </div>

          <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>
            {articles.length}
          </div>
        </div>
      </div>

      {/* SEARCH */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          flexWrap: "wrap",
          marginBottom: "1rem",
        }}
      >
        <div style={{ position: "relative", maxWidth: "400px", width: "100%" }}>
          <input
            type="text"
            className="form-input"
            placeholder="Cari judul artikel..."
            value={articleSearch}
            onChange={(e) => setArticleSearch(e.target.value)}
            style={{
              paddingLeft: "2.5rem",
              fontSize: "0.85rem",
            }}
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

        <button
          className="btn btn-secondary"
          onClick={fetchArticles}
          disabled={loading}
        >
          {loading ? "Memuat..." : "Refresh"}
        </button>
      </div>

      {/* ARTICLE TABLE */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div
            style={{
              padding: "3rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            Memuat daftar artikel...
          </div>
        ) : filteredArticles.length === 0 ? (
          <div
            style={{
              padding: "3rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            <FileTextIcon size={32} style={{ marginBottom: "0.75rem" }} />

            <p style={{ fontWeight: 600 }}>Belum ada artikel yang ditemukan.</p>

            <p style={{ fontSize: "0.85rem" }}>
              Coba gunakan kata kunci lain atau tambahkan artikel baru.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: "0.875rem",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "var(--bg-elevated)",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  {[
                    "Judul Artikel",
                    "Tag",
                    "Tanggal Dibuat",
                    "Terakhir Diperbarui",
                    "Aksi",
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: "0.85rem 1rem",
                        fontSize: "0.75rem",
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredArticles.map((article) => (
                  <tr
                    key={article.id}
                    style={{
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    {/* Kolom Judul */}
                    <td
                      style={{
                        padding: "1rem",
                        minWidth: "220px",
                      }}
                    >
                      <strong>{article.title}</strong>

                      <div
                        style={{
                          color: "var(--text-dim)",
                          fontSize: "0.75rem",
                          marginTop: "0.3rem",
                        }}
                      >
                        {article.excerpt}
                      </div>
                    </td>

                    {/* Kolom Tag */}
                    <td style={{ padding: "1rem", minWidth: "160px" }}>
                      {article.tags?.length ? (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "0.35rem",
                          }}
                        >
                          {article.tags.map((tag) => (
                            <span
                              key={tag.id}
                              style={{
                                fontSize: "0.7rem",
                                padding: "0.2rem 0.55rem",
                                borderRadius: "999px",
                                background: "var(--bg-elevated)",
                                color: "var(--text-muted)",
                                border: "1px solid var(--border)",
                              }}
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span style={{ color: "var(--text-dim)" }}>-</span>
                      )}
                    </td>

                    {/* Kolom Tanggal Dibuat */}
                    <td
                      style={{
                        padding: "1rem",
                        whiteSpace: "nowrap",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formatDate(article.created_at)}
                    </td>

                    {/* Kolom Terakhir Diperbarui */}
                    <td
                      style={{
                        padding: "1rem",
                        whiteSpace: "nowrap",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formatDate(article.updated_at)}
                    </td>

                    {/* Kolom Aksi */}
                    <td
                      style={{
                        padding: "1rem",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleEditArticle(article)}
                        style={{
                          fontSize: "0.75rem",
                          padding: "0.4rem 0.65rem",
                        }}
                      >
                        Edit
                      </button>

                      <button
                        className="btn btn-secondary"
                        onClick={() => handleDeleteArticle(article.id)}
                        style={{
                          fontSize: "0.75rem",
                          padding: "0.4rem 0.65rem",
                          marginLeft: "0.4rem",
                          color: "#dc2626",
                        }}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL FORM ARTIKEL */}
      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(4px)",
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={handleCloseModal}
        >
          <div
            className="card"
            style={{
              maxWidth: "650px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "2rem",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.5rem",
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: "1.25rem",
                  fontWeight: 800,
                }}
              >
                {editingArticle ? "Edit Artikel" : "Tambah Artikel"}
              </h2>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCloseModal}
                disabled={saving}
              >
                ✕
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={handleSaveArticle}>
              {error && (
                <div
                  style={{
                    padding: "0.75rem",
                    marginBottom: "1rem",
                    background: "#fee2e2",
                    color: "#b91c1c",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "0.85rem",
                  }}
                >
                  {error}
                </div>
              )}

              <label className="form-label">Judul Artikel</label>

              <input
                type="text"
                className="form-input"
                placeholder="Masukkan judul artikel"
                value={articleForm.title}
                onChange={(e) => handleFormChange("title", e.target.value)}
                required
                style={{ marginBottom: "1rem" }}
              />

              <label className="form-label">URL Gambar (Opsional)</label>

              <input
                type="url"
                className="form-input"
                placeholder="https://example.com/image.jpg"
                value={articleForm.image_url}
                onChange={(e) => handleFormChange("image_url", e.target.value)}
                style={{ marginBottom: "1rem" }}
              />

              <label className="form-label">Ringkasan Artikel</label>

              <textarea
                className="form-textarea"
                rows={3}
                placeholder="Tuliskan ringkasan singkat artikel..."
                value={articleForm.excerpt}
                onChange={(e) => handleFormChange("excerpt", e.target.value)}
                required
                style={{ marginBottom: "1rem" }}
              />

              <label className="form-label">Isi Artikel</label>

              <textarea
                className="form-textarea"
                rows={8}
                placeholder="Tuliskan isi artikel edukasi..."
                value={articleForm.content}
                onChange={(e) => handleFormChange("content", e.target.value)}
                required
                style={{ marginBottom: "1.5rem" }}
              />

              <label className="form-label">Tag Kategori (Opsional)</label>

              {allTags.length === 0 ? (
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--text-dim)",
                    marginBottom: "1.5rem",
                  }}
                >
                  Belum ada tag. Tambahkan dulu di halaman Manajemen Tag.
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                    marginBottom: "1.5rem",
                  }}
                >
                  {allTags.map((tag) => {
                    const selected = articleForm.tag_ids.includes(tag.id);

                    return (
                      <button
                        key={tag.id}
                        type="button"
                        className={`btn ${selected ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => handleToggleTag(tag.id)}
                        disabled={saving}
                        aria-pressed={selected}
                        style={{
                          fontSize: "0.75rem",
                          padding: "0.35rem 0.75rem",
                        }}
                      >
                        {selected ? "✓ " : ""}
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* FORM ACTIONS */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "0.75rem",
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCloseModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Menyimpan..."
                    : editingArticle
                      ? "Simpan Perubahan"
                      : "Simpan Artikel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
