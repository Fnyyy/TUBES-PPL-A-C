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

interface Faq {
  id: number;
  question: string;
  answer: string;
  tags?: Tag[];
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface FaqForm {
  question: string;
  answer: string;
  tag_ids: number[];
  sort_order: string;
  is_active: boolean;
}

type StatusFilter = "all" | "active" | "inactive";

const initialForm: FaqForm = {
  question: "",
  answer: "",
  tag_ids: [],
  sort_order: "0",
  is_active: true,
};

export default function FaqPage() {
  const router = useRouter();

  // Daftar semua tag yang bisa dipilih
  const [allTags, setAllTags] = useState<Tag[]>([]);

  // Data FAQ
  const [faqs, setFaqs] = useState<Faq[]>([]);

  // Loading dan error
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search dan filter
  const [faqSearch, setFaqSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Modal tambah/edit
  const [showModal, setShowModal] = useState(false);
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);

  // Form FAQ
  const [faqForm, setFaqForm] = useState<FaqForm>(initialForm);

  // Memastikan pengguna sudah login
  useEffect(() => {
    const token = localStorage.getItem("youtheal_token");

    if (!token) {
      router.push("/login");
      return;
    }

    fetchFaqs();
    fetchTags();
  }, [router]);

  // READ: Mengambil daftar FAQ dari backend
  const fetchFaqs = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.getAdminFaqs();

      // Endpoint admin memakai paginate(), jadi list ada di response.data.data
      const list = Array.isArray(response.data)
        ? response.data
        : (response.data?.data ?? []);

      setFaqs(list);
    } catch (err: any) {
      setError(getErrorMessage(err, "Gagal memuat FAQ. Silakan coba lagi."));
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

  // Membuka modal untuk menambahkan FAQ
  const handleAddFaq = () => {
    setEditingFaq(null);
    setFaqForm({
      ...initialForm,
      // Default urutan: setelah FAQ terakhir
      sort_order: String(
        faqs.length ? Math.max(...faqs.map((f) => f.sort_order)) + 1 : 0,
      ),
    });
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Membuka modal untuk mengedit FAQ
  const handleEditFaq = (faq: Faq) => {
    setEditingFaq(faq);

    setFaqForm({
      question: faq.question,
      answer: faq.answer,
      tag_ids: faq.tags?.map((tag) => tag.id) ?? [],
      sort_order: String(faq.sort_order),
      is_active: faq.is_active,
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Menutup modal
  const handleCloseModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingFaq(null);
    setFaqForm(initialForm);
    setError("");
  };

  // Mengubah isi form
  const handleFormChange = <K extends keyof FaqForm>(
    field: K,
    value: FaqForm[K],
  ) => {
    setFaqForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Memilih atau membatalkan pilihan tag
  const handleToggleTag = (tagId: number) => {
    setFaqForm((prev) => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter((id) => id !== tagId)
        : [...prev.tag_ids, tagId],
    }));
  };

  // Ambil pesan error pertama dari respons validasi Laravel
  const getErrorMessage = (err: any, fallback: string) => {
    const validationErrors = err.data?.errors;

    if (validationErrors) {
      const firstError = Object.values(validationErrors)
        .flat()
        .find((message) => typeof message === "string");

      return typeof firstError === "string"
        ? firstError
        : "Data FAQ tidak valid.";
    }

    return err.data?.message || fallback;
  };

  // CREATE dan UPDATE: Menyimpan FAQ ke backend
  const handleSaveFaq = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      question: faqForm.question.trim(),
      answer: faqForm.answer.trim(),
      tags: faqForm.tag_ids,
      sort_order: Number(faqForm.sort_order) || 0,
      is_active: faqForm.is_active,
    };

    try {
      if (editingFaq) {
        // UPDATE
        await api.updateFaq(editingFaq.id, payload);
        setSuccess("FAQ berhasil diperbarui!");
      } else {
        // CREATE
        await api.createFaq(payload);
        setSuccess("FAQ berhasil ditambahkan!");
      }

      setShowModal(false);
      setEditingFaq(null);
      setFaqForm(initialForm);

      await fetchFaqs();
    } catch (err: any) {
      setError(getErrorMessage(err, "Gagal menyimpan FAQ. Silakan coba lagi."));
    } finally {
      setSaving(false);
    }
  };

  // UPDATE cepat: aktifkan / nonaktifkan FAQ dari tabel
  const handleToggleStatus = async (faq: Faq) => {
    setTogglingId(faq.id);
    setError("");
    setSuccess("");

    try {
      await api.updateFaq(faq.id, { is_active: !faq.is_active });

      setFaqs((prev) =>
        prev.map((item) =>
          item.id === faq.id ? { ...item, is_active: !item.is_active } : item,
        ),
      );

      setSuccess(
        faq.is_active
          ? "FAQ berhasil dinonaktifkan."
          : "FAQ berhasil diaktifkan.",
      );
    } catch (err: any) {
      setError(getErrorMessage(err, "Gagal mengubah status FAQ."));
    } finally {
      setTogglingId(null);
    }
  };

  // DELETE: Menghapus FAQ dari backend
  const handleDeleteFaq = async (id: number) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus FAQ ini?",
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.deleteFaq(id);
      setSuccess("FAQ berhasil dihapus!");
      await fetchFaqs();
    } catch (err: any) {
      setError(getErrorMessage(err, "Gagal menghapus FAQ. Silakan coba lagi."));
    }
  };

  // Statistik
  const activeCount = useMemo(
    () => faqs.filter((faq) => faq.is_active).length,
    [faqs],
  );

  // Filter FAQ berdasarkan pertanyaan/jawaban/tag dan status
  const filteredFaqs = useMemo(() => {
    const keyword = faqSearch.toLowerCase();

    return faqs
      .filter((faq) => {
        if (statusFilter === "active") return faq.is_active;
        if (statusFilter === "inactive") return !faq.is_active;
        return true;
      })
      .filter(
        (faq) =>
          faq.question.toLowerCase().includes(keyword) ||
          faq.answer.toLowerCase().includes(keyword) ||
          (faq.tags ?? []).some((tag) =>
            tag.name.toLowerCase().includes(keyword),
          ),
      )
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }, [faqs, faqSearch, statusFilter]);

  // Format tanggal
  const formatDate = (date: string) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // Label tombol status di tabel
  const getStatusLabel = (faq: Faq) => {
    if (togglingId === faq.id) return "...";

    return faq.is_active ? "Aktif" : "Nonaktif";
  };

  // Label tombol simpan di modal
  const getSubmitLabel = () => {
    if (saving) return "Menyimpan...";

    return editingFaq ? "Simpan Perubahan" : "Simpan FAQ";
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
            Manajemen FAQ
          </h1>

          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.85rem",
              marginTop: "0.4rem",
            }}
          >
            Kelola pertanyaan yang sering diajukan seputar layanan dan
            pelaporan.
          </p>
        </div>

        <button className="btn btn-primary" onClick={handleAddFaq}>
          + Tambah FAQ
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
        {[
          { label: "Total FAQ", value: faqs.length },
          { label: "Aktif", value: activeCount },
          { label: "Nonaktif", value: faqs.length - activeCount },
        ].map((stat) => (
          <div key={stat.label} className="card" style={{ padding: "1.25rem" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
              {stat.label}
            </div>

            <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* SEARCH & FILTER */}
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
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            flexWrap: "wrap",
            flex: 1,
          }}
        >
          <div
            style={{ position: "relative", maxWidth: "400px", width: "100%" }}
          >
            <input
              type="text"
              className="form-input"
              placeholder="Cari pertanyaan, jawaban, atau tag..."
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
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

          <select
            className="form-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            style={{ width: "auto", fontSize: "0.85rem" }}
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        <button
          className="btn btn-secondary"
          onClick={fetchFaqs}
          disabled={loading}
        >
          {loading ? "Memuat..." : "Refresh"}
        </button>
      </div>

      {/* FAQ TABLE */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div
            style={{
              padding: "3rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            Memuat daftar FAQ...
          </div>
        ) : filteredFaqs.length === 0 ? (
          <div
            style={{
              padding: "3rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            <FileTextIcon size={32} style={{ marginBottom: "0.75rem" }} />

            <p style={{ fontWeight: 600 }}>Belum ada FAQ yang ditemukan.</p>

            <p style={{ fontSize: "0.85rem" }}>
              Coba gunakan kata kunci lain atau tambahkan FAQ baru.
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
                    "Urutan",
                    "Pertanyaan",
                    "Tag",
                    "Status",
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
                {filteredFaqs.map((faq) => (
                  <tr
                    key={faq.id}
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <td
                      style={{
                        padding: "1rem",
                        color: "var(--text-muted)",
                        fontWeight: 700,
                        width: "70px",
                      }}
                    >
                      #{faq.sort_order}
                    </td>

                    <td style={{ padding: "1rem", minWidth: "280px" }}>
                      <strong>{faq.question}</strong>

                      <div
                        style={{
                          color: "var(--text-dim)",
                          fontSize: "0.75rem",
                          marginTop: "0.3rem",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {faq.answer}
                      </div>
                    </td>

                    {/* Kolom Tag */}
                    <td style={{ padding: "1rem", minWidth: "160px" }}>
                      {faq.tags?.length ? (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "0.35rem",
                          }}
                        >
                          {faq.tags.map((tag) => (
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

                    <td style={{ padding: "1rem", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(faq)}
                        disabled={togglingId === faq.id}
                        title="Klik untuk mengubah status"
                        style={{
                          border: "none",
                          cursor: "pointer",
                          padding: "0.3rem 0.7rem",
                          borderRadius: "999px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          background: faq.is_active
                            ? "var(--success-subtle)"
                            : "var(--bg-elevated)",
                          color: faq.is_active
                            ? "var(--success)"
                            : "var(--text-muted)",
                          opacity: togglingId === faq.id ? 0.6 : 1,
                        }}
                      >
                        {getStatusLabel(faq)}
                      </button>
                    </td>

                    <td
                      style={{
                        padding: "1rem",
                        whiteSpace: "nowrap",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formatDate(faq.updated_at)}
                    </td>

                    <td style={{ padding: "1rem", whiteSpace: "nowrap" }}>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleEditFaq(faq)}
                        style={{
                          fontSize: "0.75rem",
                          padding: "0.4rem 0.65rem",
                        }}
                      >
                        Edit
                      </button>

                      <button
                        className="btn btn-secondary"
                        onClick={() => handleDeleteFaq(faq.id)}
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

      {/* MODAL FORM FAQ */}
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
              <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800 }}>
                {editingFaq ? "Edit FAQ" : "Tambah FAQ"}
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
            <form onSubmit={handleSaveFaq}>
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

              <label className="form-label">Pertanyaan</label>

              <input
                type="text"
                className="form-input"
                placeholder="Contoh: Apakah identitas pelapor dirahasiakan?"
                value={faqForm.question}
                onChange={(e) => handleFormChange("question", e.target.value)}
                maxLength={255}
                required
                style={{ marginBottom: "1rem" }}
              />

              <label className="form-label">Jawaban</label>

              <textarea
                className="form-textarea"
                rows={6}
                placeholder="Tuliskan jawaban yang jelas dan mudah dipahami..."
                value={faqForm.answer}
                onChange={(e) => handleFormChange("answer", e.target.value)}
                required
                style={{ marginBottom: "1rem" }}
              />

              <label className="form-label">Urutan</label>

              <input
                type="number"
                className="form-input"
                min={0}
                value={faqForm.sort_order}
                onChange={(e) => handleFormChange("sort_order", e.target.value)}
                style={{ marginBottom: "1rem", maxWidth: "160px" }}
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
                    const selected = faqForm.tag_ids.includes(tag.id);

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

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  fontSize: "0.875rem",
                  marginBottom: "1.5rem",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={faqForm.is_active}
                  onChange={(e) =>
                    handleFormChange("is_active", e.target.checked)
                  }
                />
                Tampilkan FAQ ini ke pengguna (aktif)
              </label>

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
                  {getSubmitLabel()}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
