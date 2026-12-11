"use client";

import React, { useMemo, useState } from "react";

export type AuditModule = "PBI-04" | "PBI-05" | "PBI-06";
export type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "VIEW" | "EXPORT";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  module: AuditModule;
  issueKey: "KAN-21" | "KAN-22" | "KAN-23";
  action: AuditAction;
  targetName: string;
  detail?: string;
}

interface ActivityAuditPanelProps {
  logs?: AuditLogEntry[];
  onClearLogs?: () => void;
}

const DEFAULT_SAMPLE_LOGS: AuditLogEntry[] = [
  {
    id: "log-init-1",
    timestamp: new Date().toISOString(),
    module: "PBI-04",
    issueKey: "KAN-21",
    action: "VIEW",
    targetName: "Master Kategori Perundungan",
    detail: "Memuat daftar kategori aktif dan nonaktif",
  },
  {
    id: "log-init-2",
    timestamp: new Date().toISOString(),
    module: "PBI-05",
    issueKey: "KAN-22",
    action: "VIEW",
    targetName: "Master Tingkat Keparahan",
    detail: "Sinkronisasi urutan prioritas level keparahan",
  },
  {
    id: "log-init-3",
    timestamp: new Date().toISOString(),
    module: "PBI-06",
    issueKey: "KAN-23",
    action: "VIEW",
    targetName: "Master Kontak Darurat Nasional",
    detail: "Verifikasi layanan hotline dan jam operasional",
  },
];

function getActionBadgeStyle(action: AuditAction): string {
  switch (action) {
    case "CREATE":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "UPDATE":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "DELETE":
      return "bg-rose-100 text-rose-800 border-rose-200";
    case "EXPORT":
      return "bg-indigo-100 text-indigo-800 border-indigo-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export default function ActivityAuditPanel({
  logs = DEFAULT_SAMPLE_LOGS,
  onClearLogs,
}: ActivityAuditPanelProps) {
  const [selectedModule, setSelectedModule] = useState<"ALL" | AuditModule>("ALL");
  const [selectedAction, setSelectedAction] = useState<"ALL" | AuditAction>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      const matchModule =
        selectedModule === "ALL" || entry.module === selectedModule;
      const matchAction =
        selectedAction === "ALL" || entry.action === selectedAction;
      const matchSearch =
        !q ||
        entry.targetName.toLowerCase().includes(q) ||
        entry.issueKey.toLowerCase().includes(q) ||
        (entry.detail ?? "").toLowerCase().includes(q);
      return matchModule && matchAction && matchSearch;
    });
  }, [logs, selectedModule, selectedAction, searchQuery]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pbi-456-audit-log-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Log Aktivitas & Jejak Perubahan (Audit Trail)
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {filteredLogs.length} catatan
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Pantau aktivitas pengelolaan master data untuk keterlacakan tiket KAN-21,
            KAN-22, dan KAN-23.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Export JSON
          </button>
          {onClearLogs && (
            <button
              type="button"
              onClick={onClearLogs}
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              Bersihkan Log
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
          >
            {isExpanded ? "Sembunyikan" : "Tampilkan"}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Filter Modul PBI
              </label>
              <select
                value={selectedModule}
                onChange={(e) =>
                  setSelectedModule(e.target.value as "ALL" | AuditModule)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800"
              >
                <option value="ALL">Semua Modul (PBI-04..06)</option>
                <option value="PBI-04">PBI-04 · Kategori (KAN-21)</option>
                <option value="PBI-05">PBI-05 · Keparahan (KAN-22)</option>
                <option value="PBI-06">PBI-06 · Kontak Darurat (KAN-23)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Filter Jenis Aksi
              </label>
              <select
                value={selectedAction}
                onChange={(e) =>
                  setSelectedAction(e.target.value as "ALL" | AuditAction)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800"
              >
                <option value="ALL">Semua Aksi</option>
                <option value="CREATE">CREATE</option>
                <option value="UPDATE">UPDATE</option>
                <option value="DELETE">DELETE</option>
                <option value="VIEW">VIEW</option>
                <option value="EXPORT">EXPORT</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Cari Target / Keterangan
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama entitas atau KAN-2x..."
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800"
              />
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
              Tidak ada log aktivitas yang cocok dengan filter saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Waktu</th>
                    <th className="px-3 py-2 font-semibold">Modul / Tiket</th>
                    <th className="px-3 py-2 font-semibold">Aksi</th>
                    <th className="px-3 py-2 font-semibold">Target</th>
                    <th className="px-3 py-2 font-semibold">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-500">
                        {new Date(item.timestamp).toLocaleTimeString("id-ID")}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <span className="font-semibold text-slate-800">
                          {item.module}
                        </span>{" "}
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                          {item.issueKey}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${getActionBadgeStyle(
                            item.action
                          )}`}
                        >
                          {item.action}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-800">
                        {item.targetName}
                      </td>
                      <td className="px-3 py-2 text-slate-600">
                        {item.detail ?? "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}