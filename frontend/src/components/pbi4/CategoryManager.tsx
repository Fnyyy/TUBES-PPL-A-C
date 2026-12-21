"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CategoryItem,
  CategoryPayload,
  createCategory,
  deleteCategory,
  getCategories,
  toggleCategoryStatus,
  updateCategory,
} from "@/lib/categoriesApi";

interface CategoryManagerProps {
  onCategoriesChange?: (categories: CategoryItem[]) => void;
}

const INITIAL_FORM: CategoryPayload = {
  name: "",
  description: "",
  is_active: true,
};

export default function CategoryManager({ onCategoriesChange }: CategoryManagerProps) {
  const [items, setItems] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [search, setSearch] = useState<string>("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CategoryPayload>(INITIAL_FORM);

  const syncItems = (next: CategoryItem[]) => {
    setItems(next);
    onCategoriesChange?.(next);
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCategories();
      syncItems(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat memuat kategori");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (cat: CategoryItem) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.description ?? "").toLowerCase().includes(q)
    );
  }, [items, search]);

  const resetForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleEditClick = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setFeedback(null);
    setError(null);
    setForm({
      name: cat.name,
      description: cat.description ?? "",
      is_active: Boolean(cat.is_active),
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = (form.name ?? "").trim();
    if (!trimmedName) {
      setError("Nama kategori wajib diisi.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setFeedback(null);

    const payload: CategoryPayload = {
      name: trimmedName,
      description: form.description?.trim() || "",
      is_active: Boolean(form.is_active),
    };

    try {
      if (editingId !== null) {
        const updated = await updateCategory(editingId, payload);
        syncItems(items.map((item: CategoryItem) => (item.id === editingId ? updated : item)));
        setFeedback(`Kategori "${updated.name}" berhasil diperbarui.`);
      } else {
        const created = await createCategory(payload);
        syncItems([created, ...items]);
        setFeedback(`Kategori "${created.name}" berhasil ditambahkan.`);
      }
      resetForm();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan data kategori");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (cat: CategoryItem) => {
    setError(null);
    setFeedback(null);
    try {
      const updated = await toggleCategoryStatus(cat.id, !cat.is_active);
      syncItems(items.map((item: CategoryItem) => (item.id === cat.id ? updated : item)));
      setFeedback(
        `Status "${updated.name}" diubah menjadi ${updated.is_active ? "Aktif" : "Nonaktif"}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status kategori");
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    setError(null);
    setFeedback(null);
    try {
      await deleteCategory(cat.id);
      syncItems(items.filter((item: CategoryItem) => item.id !== cat.id));
      if (editingId === cat.id) resetForm();
      setFeedback(`Kategori "${cat.name}" berhasil dihapus.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal menghapus kategori");
    }
  };

  return (
    <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            PBI-04 · Manajemen Kategori Perundungan
          </h2>
          <p className="text-sm text-slate-500">
            Kelola kategori jenis perundungan, deskripsi, dan status keaktifannya.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Muat Ulang
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {feedback}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Nama Kategori *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Contoh: Cyberbullying"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Deskripsi Singkat
          </label>
          <input
            type="text"
            value={form.description ?? ""}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Penjelasan kategori perundungan"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.is_active)}
              onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
            />
            Aktif
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting ? "Menyimpan..." : editingId !== null ? "Update" : "Tambah"}
          </button>

          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
          )}
        </div>
      </form>

      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kategori..."
          className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
        />
        <span className="text-xs text-slate-500">Total: {filteredItems.length} kategori</span>
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">Memuat data kategori...</p>
      ) : filteredItems.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">Belum ada data kategori.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Nama</th>
                <th className="py-2.5 pr-4">Deskripsi</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((cat: CategoryItem) => (
                <tr key={cat.id}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{cat.name}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{cat.description || "-"}</td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        cat.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {cat.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="space-x-2 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleEditClick(cat)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(cat)}
                      className="rounded border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50"
                    >
                      {cat.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(cat)}
                      className="rounded border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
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
    </section>
  );
}