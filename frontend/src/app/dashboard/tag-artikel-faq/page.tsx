"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { SearchIcon } from "@/components/Icons";

interface Tag {
  id: number;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

interface TagForm {
  name: string;
}

const initialForm: TagForm = {
  name: "",
};

// Meniru Str::slug() di Laravel untuk pratinjau slug di form
const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function TagPage() {
  const router = useRouter();

  // Data tag
  const [tags, setTags] = useState<Tag[]>([]);

  // Loading dan error
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search
  const [tagSearch, setTagSearch] = useState("");

  // Modal tambah/edit
  const [showModal, setShowModal] = useState(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);

  // Form tag
  const [tagForm, setTagForm] = useState<TagForm>(initialForm);

  // Memastikan pengguna sudah login
  useEffect(() => {
    const token = localStorage.getItem("youtheal_token");

    if (!token) {
      router.push("/login");
      return;
    }

    fetchTags();
  }, [router]);

  // READ: Mengambil daftar tag dari backend
  const fetchTags = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.getAdminTags();

      setTags(response.data);
    } catch (err) {
      console.error("Gagal mengambil tag:", err);
      setError("Gagal memuat tag. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // Membuka modal untuk menambahkan tag
  const handleAddTag = () => {
    setEditingTag(null);
    setTagForm(initialForm);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Membuka modal untuk mengedit tag
  const handleEditTag = (tag: Tag) => {
    setEditingTag(tag);
    setTagForm({ name: tag.name });
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Menutup modal
  const handleCloseModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingTag(null);
    setTagForm(initialForm);
    setError("");
  };

  // CREATE dan UPDATE: Menyimpan tag ke backend
  const handleSaveTag = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name: tagForm.name.trim(),
    };

    try {
      if (editingTag) {
        // UPDATE
        await api.updateTag(editingTag.id, payload);

        setSuccess("Tag berhasil diperbarui!");
      } else {
        // CREATE
        await api.createTag(payload);

        setSuccess("Tag berhasil ditambahkan!");
      }

      setShowModal(false);
      setEditingTag(null);
      setTagForm(initialForm);

      await fetchTags();
    } catch (err: any) {
      console.error("Gagal menyimpan tag:", err);

      const validationErrors = err.data?.errors;

      if (validationErrors) {
        const firstError = Object.values(validationErrors)
          .flat()
          .find((message) => typeof message === "string");

        setError(
          typeof firstError === "string" ? firstError : "Data tag tidak valid.",
        );
      } else {
        setError(
          err.data?.message || "Gagal menyimpan tag. Silakan coba lagi.",
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // DELETE: Menghapus tag dari backend
  const handleDeleteTag = async (tag: Tag) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus tag "${tag.name}"?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.deleteTag(tag.id);

      setSuccess("Tag berhasil dihapus!");

      await fetchTags();
    } catch (err: any) {
      console.error("Gagal menghapus tag:", err);

      setError(err.data?.message || "Gagal menghapus tag. Silakan coba lagi.");
    }
  };

  // Filter tag berdasarkan nama atau slug
  const filteredTags = useMemo(() => {
    const keyword = tagSearch.toLowerCase();

    return tags.filter(
      (tag) =>
        tag.name.toLowerCase().includes(keyword) ||
        tag.slug.toLowerCase().includes(keyword),
    );
  }, [tags, tagSearch]);

  // Pratinjau slug dari nama yang sedang diketik
  const slugPreview = slugify(tagForm.name);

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
          <h1 style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
            Manajemen Tag
          </h1>

          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              marginTop: "0.4rem",
            }}
          >
            Kelola tag kategori untuk artikel dan FAQ.
          </p>
        </div>

        <button className="btn btn-primary" onClick={handleAddTag}>
          + Tambah Tag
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
          <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
            Total Tag
          </div>

          <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>
            {tags.length}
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
            placeholder="Cari nama atau slug tag..."
            value={tagSearch}
            onChange={(e) => setTagSearch(e.target.value)}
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

        <button
          className="btn btn-secondary"
          onClick={fetchTags}
          disabled={loading}
        >
          {loading ? "Memuat..." : "Refresh"}
        </button>
      </div>

      {/* TAG TABLE */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div
            style={{
              padding: "3rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            Memuat daftar tag...
          </div>
        ) : filteredTags.length === 0 ? (
          <div
            style={{
              padding: "3rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            <div
              style={{
                fontSize: "2rem",
                fontWeight: 800,
                color: "var(--text-dim)",
                marginBottom: "0.5rem",
              }}
            >
              #
            </div>

            <p style={{ fontWeight: 600 }}>Belum ada tag yang ditemukan.</p>

            <p style={{ fontSize: "0.85rem" }}>
              Coba gunakan kata kunci lain atau tambahkan tag baru.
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
                    "Nama Tag",
                    "Slug",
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
                {filteredTags.map((tag) => (
                  <tr
                    key={tag.id}
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <td style={{ padding: "1rem", minWidth: "180px" }}>
                      <strong>{tag.name}</strong>
                    </td>

                    <td style={{ padding: "1rem", whiteSpace: "nowrap" }}>
                      <code
                        style={{
                          fontSize: "0.8rem",
                          padding: "0.2rem 0.5rem",
                          borderRadius: "var(--radius-sm)",
                          background: "var(--bg-elevated)",
                          color: "var(--text-muted)",
                        }}
                      >
                        {tag.slug}
                      </code>
                    </td>

                    <td
                      style={{
                        padding: "1rem",
                        whiteSpace: "nowrap",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formatDate(tag.created_at)}
                    </td>

                    <td
                      style={{
                        padding: "1rem",
                        whiteSpace: "nowrap",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formatDate(tag.updated_at)}
                    </td>

                    <td style={{ padding: "1rem", whiteSpace: "nowrap" }}>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleEditTag(tag)}
                        style={{
                          fontSize: "0.75rem",
                          padding: "0.4rem 0.65rem",
                        }}
                      >
                        Edit
                      </button>

                      <button
                        className="btn btn-secondary"
                        onClick={() => handleDeleteTag(tag)}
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

      {/* MODAL FORM TAG */}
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
              maxWidth: "480px",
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
              <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800 }}>
                {editingTag ? "Edit Tag" : "Tambah Tag"}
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
            <form onSubmit={handleSaveTag}>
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

              <label className="form-label">Nama Tag</label>

              <input
                type="text"
                className="form-input"
                placeholder="Contoh: Kesehatan Mental"
                value={tagForm.name}
                onChange={(e) => setTagForm({ name: e.target.value })}
                maxLength={100}
                required
                autoFocus
              />

              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-dim)",
                  margin: "0.5rem 0 1.5rem",
                }}
              >
                Slug: <code>{slugPreview || "-"}</code> (dibuat otomatis dari
                nama tag)
              </p>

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
                  disabled={saving || !slugPreview}
                >
                  {saving
                    ? "Menyimpan..."
                    : editingTag
                      ? "Simpan Perubahan"
                      : "Simpan Tag"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
