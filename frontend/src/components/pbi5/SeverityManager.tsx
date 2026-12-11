"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  createSeverityLevel,
  deleteSeverityLevel,
  getSeverityLevels,
  SeverityLevelItem,
  SeverityLevelPayload,
  updateSeverityLevel,
} from "@/lib/severityLevelsApi";

interface SeverityManagerProps {
  onLevelsChange?: (levels: SeverityLevelItem[]) => void;
}

const INITIAL_FORM: SeverityLevelPayload = {
  name: "",
  level_order: 1,
  badge_color: "#f59e0b",
  description: "",
  is_active: true,
};

export default function SeverityManager({ onLevelsChange }: SeverityManagerProps) {
  const [items, setItems] = useState<SeverityLevelItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [search, setSearch] = useState<string>("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<SeverityLevelPayload>(INITIAL_FORM);

  const syncItems = (next: SeverityLevelItem[]) => {
    const sorted = [...next].sort((a, b) => a.level_order - b.level_order);
    setItems(sorted);
    onLevelsChange?.(sorted);
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSeverityLevels();
      syncItems(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat memuat tingkat keparahan"
      );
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
      (lvl: SeverityLevelItem) =>
        lvl.name.toLowerCase().includes(q) ||
        (lvl.description ?? "").toLowerCase().includes(q)
    );
  }, [items, search]);

  const resetForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleEditClick = (lvl: SeverityLevelItem) => {
    setEditingId(lvl.id);
    setFeedback(null);
    setError(null);
    setForm({
      name: lvl.name,
      level_order: lvl.level_order,
      badge_color: lvl.badge_color ?? "#f59e0b",
      description: lvl.description ?? "",
      is_active: Boolean(lvl.is_active),
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError("Nama tingkat keparahan wajib diisi.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setFeedback(null);

    const payload: SeverityLevelPayload = {
      name: trimmedName,
      level_order: Number(form.level_order) || 1,
      badge_color: form.badge_color || "#f59e0b",
      description: form.description?.trim() || "",
      is_active: Boolean(form.is_active),
    };

    try {
      if (editingId !== null) {
        const updated = await updateSeverityLevel(editingId, payload);
        syncItems(
          items.map((item: SeverityLevelItem) => (item.id === editingId ? updated : item))
        );
        setFeedback(`Tingkat keparahan "${updated.name}" berhasil diperbarui.`);
      } else {
        const created = await createSeverityLevel(payload);
        syncItems([...items, created]);
        setFeedback(`Tingkat keparahan "${created.name}" berhasil ditambahkan.`);
      }
      resetForm();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan tingkat keparahan"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (lvl: SeverityLevelItem) => {
    setError(null);
    setFeedback(null);
    try {
      await deleteSeverityLevel(lvl.id);
      syncItems(items.filter((item: SeverityLevelItem) => item.id !== lvl.id));
      if (editingId === lvl.id) resetForm();
      setFeedback(`Tingkat keparahan "${lvl.name}" berhasil dihapus.`);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus tingkat keparahan"
      );
    }
  };

  return (
    <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            PBI-05 · Manajemen Tingkat Keparahan / Skala Prioritas
          </h2>
          <p className="text-sm text-slate-500">
            Atur urutan prioritas, warna indikator, dan deskripsi tingkat keparahan laporan.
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

      <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4 md:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Nama Level *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Contoh: Kritis / Tinggi"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Urutan Prioritas
          </label>
          <input
            type="number"
            min={1}
            value={form.level_order}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, level_order: Number(e.target.value) || 1 }))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Warna Badge
          </label>
          <input
            type="color"
            value={form.badge_color ?? "#f59e0b"}
            onChange={(e) => setForm((prev) => ({ ...prev, badge_color: e.target.value }))}
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 p-1"
          />
        </div>

        <div className="flex items-end gap-2">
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

        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Deskripsi
          </label>
          <input
            type="text"
            value={form.description ?? ""}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Keterangan penanganan prioritas"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.is_active)}
              onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
            />
            Aktif
          </label>
        </div>
      </form>

      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari tingkat keparahan..."
          className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
        />
        <span className="text-xs text-slate-500">Total: {filteredItems.length} level</span>
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">Memuat tingkat keparahan...</p>
      ) : filteredItems.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Belum ada data tingkat keparahan.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Urutan</th>
                <th className="py-2.5 pr-4">Level</th>
                <th className="py-2.5 pr-4">Deskripsi</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((lvl: SeverityLevelItem) => (
                <tr key={lvl.id}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-700">#{lvl.level_order}</td>
                  <td className="py-2.5 pr-4">
                    <span
                      className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: lvl.badge_color || "#64748b" }}
                    >
                      {lvl.name}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">{lvl.description || "-"}</td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        lvl.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {lvl.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="space-x-2 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleEditClick(lvl)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(lvl)}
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