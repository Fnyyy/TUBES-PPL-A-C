"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  createEmergencyContact,
  deleteEmergencyContact,
  EmergencyContactItem,
  EmergencyContactPayload,
  getEmergencyContacts,
  updateEmergencyContact,
} from "@/lib/emergencyContactsApi";

interface EmergencyContactManagerProps {
  onContactsChange?: (contacts: EmergencyContactItem[]) => void;
}

const INITIAL_FORM: EmergencyContactPayload = {
  name: "",
  phone_number: "",
  service_type: "Hotline Nasional",
  operating_hours: "24 Jam",
  description: "",
  is_active: true,
};

export default function EmergencyContactManager({
  onContactsChange,
}: EmergencyContactManagerProps) {
  const [items, setItems] = useState<EmergencyContactItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [search, setSearch] = useState<string>("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<EmergencyContactPayload>(INITIAL_FORM);

  const syncItems = (next: EmergencyContactItem[]) => {
    setItems(next);
    onContactsChange?.(next);
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEmergencyContacts();
      syncItems(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat memuat kontak darurat"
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
      (c: EmergencyContactItem) =>
        c.name.toLowerCase().includes(q) ||
        c.phone_number.toLowerCase().includes(q) ||
        (c.service_type ?? "").toLowerCase().includes(q)
    );
  }, [items, search]);

  const resetForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleEditClick = (contact: EmergencyContactItem) => {
    setEditingId(contact.id);
    setFeedback(null);
    setError(null);
    setForm({
      name: contact.name,
      phone_number: contact.phone_number,
      service_type: contact.service_type ?? "Hotline Nasional",
      operating_hours: contact.operating_hours ?? "24 Jam",
      description: contact.description ?? "",
      is_active: Boolean(contact.is_active),
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const trimmedPhone = form.phone_number.trim();

    if (!trimmedName || !trimmedPhone) {
      setError("Nama layanan dan nomor kontak darurat wajib diisi.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setFeedback(null);

    const payload: EmergencyContactPayload = {
      name: trimmedName,
      phone_number: trimmedPhone,
      service_type: form.service_type?.trim() || "Hotline Nasional",
      operating_hours: form.operating_hours?.trim() || "24 Jam",
      description: form.description?.trim() || "",
      is_active: Boolean(form.is_active),
    };

    try {
      if (editingId !== null) {
        const updated = await updateEmergencyContact(editingId, payload);
        syncItems(
          items.map((item: EmergencyContactItem) => (item.id === editingId ? updated : item))
        );
        setFeedback(`Kontak darurat "${updated.name}" berhasil diperbarui.`);
      } else {
        const created = await createEmergencyContact(payload);
        syncItems([created, ...items]);
        setFeedback(`Kontak darurat "${created.name}" berhasil ditambahkan.`);
      }
      resetForm();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan kontak darurat"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (contact: EmergencyContactItem) => {
    setError(null);
    setFeedback(null);
    try {
      await deleteEmergencyContact(contact.id);
      syncItems(items.filter((item: EmergencyContactItem) => item.id !== contact.id));
      if (editingId === contact.id) resetForm();
      setFeedback(`Kontak darurat "${contact.name}" berhasil dihapus.`);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus kontak darurat"
      );
    }
  };

  return (
    <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            PBI-06 · Kontak Darurat Nasional & Layanan Bantuan
          </h2>
          <p className="text-sm text-slate-500">
            Kelola nomor layanan darurat (seperti 119 / SAPA 129), jam operasional, dan akses cepat.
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
            Nama Layanan *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Contoh: SAPA 129"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Nomor Telepon / Hotline *
          </label>
          <input
            type="text"
            value={form.phone_number}
            onChange={(e) => setForm((prev) => ({ ...prev, phone_number: e.target.value }))}
            placeholder="Contoh: 129 atau 08111129129"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Jam Operasional
          </label>
          <input
            type="text"
            value={form.operating_hours ?? ""}
            onChange={(e) => setForm((prev) => ({ ...prev, operating_hours: e.target.value }))}
            placeholder="Contoh: 24 Jam / Senin-Jumat"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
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
            Keterangan Layanan
          </label>
          <input
            type="text"
            value={form.description ?? ""}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Catatan singkat layanan bantuan"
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
          placeholder="Cari kontak darurat..."
          className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
        />
        <span className="text-xs text-slate-500">Total: {filteredItems.length} kontak</span>
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">Memuat kontak darurat...</p>
      ) : filteredItems.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Belum ada data kontak darurat.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Layanan</th>
                <th className="py-2.5 pr-4">Nomor</th>
                <th className="py-2.5 pr-4">Jam Layanan</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((contact: EmergencyContactItem) => (
                <tr key={contact.id}>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">{contact.name}</div>
                    {contact.description && (
                      <div className="text-xs text-slate-500">{contact.description}</div>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-slate-800">
                    <a
                      href={`tel:${contact.phone_number.replace(/[^+\d]/g, "")}`}
                      className="underline hover:text-slate-600"
                    >
                      {contact.phone_number}
                    </a>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {contact.operating_hours || "-"}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        contact.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {contact.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="space-x-2 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleEditClick(contact)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(contact)}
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