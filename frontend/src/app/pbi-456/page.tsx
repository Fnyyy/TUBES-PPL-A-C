"use client";

import React, { useEffect, useRef, useState } from "react";
import CategoryManager from "@/components/pbi4/CategoryManager";
import SeverityManager from "@/components/pbi5/SeverityManager";
import EmergencyContactManager from "@/components/pbi6/EmergencyContactManager";
import QuickStatsBar from "@/components/pbi456/QuickStatsBar";
import ActivityAuditPanel, {
  AuditLogEntry,
} from "@/components/pbi456/ActivityAuditPanel";
import { CategoryItem } from "@/lib/categoriesApi";
import { SeverityLevelItem } from "@/lib/severityLevelsApi";
import { EmergencyContactItem } from "@/lib/emergencyContactsApi";

type ActiveTab = "all" | "pbi4" | "pbi5" | "pbi6";

export default function Pbi456ManagementPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("all");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [levels, setLevels] = useState<SeverityLevelItem[]>([]);
  const [contacts, setContacts] = useState<EmergencyContactItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const isFirstCategorySync = useRef(true);
  const isFirstLevelSync = useRef(true);
  const isFirstContactSync = useRef(true);

  const appendLog = (entry: Omit<AuditLogEntry, "id" | "timestamp">) => {
    const newEntry: AuditLogEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  };

  useEffect(() => {
    if (isFirstCategorySync.current) {
      isFirstCategorySync.current = false;
      return;
    }
    appendLog({
      module: "PBI-04",
      issueKey: "KAN-21",
      action: "UPDATE",
      targetName: "Daftar Kategori Perundungan",
      detail: `Jumlah kategori terupdate menjadi ${categories.length} item`,
    });
  }, [categories]);

  useEffect(() => {
    if (isFirstLevelSync.current) {
      isFirstLevelSync.current = false;
      return;
    }
    appendLog({
      module: "PBI-05",
      issueKey: "KAN-22",
      action: "UPDATE",
      targetName: "Daftar Tingkat Keparahan",
      detail: `Jumlah level keparahan terupdate menjadi ${levels.length} item`,
    });
  }, [levels]);

  useEffect(() => {
    if (isFirstContactSync.current) {
      isFirstContactSync.current = false;
      return;
    }
    appendLog({
      module: "PBI-06",
      issueKey: "KAN-23",
      action: "UPDATE",
      targetName: "Daftar Kontak Darurat",
      detail: `Jumlah kontak darurat terupdate menjadi ${contacts.length} item`,
    });
  }, [contacts]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Manajemen Master Data · PBI-04, PBI-05 & PBI-06
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Kategori, Tingkat Keparahan & Kontak Darurat
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Pusat pengelolaan master data kategori perundungan, skala prioritas keparahan,
              dan layanan kontak darurat nasional.
            </p>
          </div>

          <div className="flex gap-3 text-center">
            <div className="rounded-lg border border-slate-200 px-3 py-2">
              <div className="text-lg font-bold text-slate-900">{categories.length}</div>
              <div className="text-xs text-slate-500">Kategori</div>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2">
              <div className="text-lg font-bold text-slate-900">{levels.length}</div>
              <div className="text-xs text-slate-500">Level</div>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2">
              <div className="text-lg font-bold text-slate-900">{contacts.length}</div>
              <div className="text-xs text-slate-500">Kontak</div>
            </div>
          </div>
        </div>

        <nav className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {(
            [
              { id: "all", label: "Semua Fitur" },
              { id: "pbi4", label: "PBI-04 · Kategori" },
              { id: "pbi5", label: "PBI-05 · Keparahan" },
              { id: "pbi6", label: "PBI-06 · Kontak Darurat" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <QuickStatsBar
        categories={categories}
        levels={levels}
        contacts={contacts}
      />

      {(activeTab === "all" || activeTab === "pbi4") && (
        <CategoryManager onCategoriesChange={setCategories} />
      )}

      {(activeTab === "all" || activeTab === "pbi5") && (
        <SeverityManager onLevelsChange={setLevels} />
      )}

      {(activeTab === "all" || activeTab === "pbi6") && (
        <EmergencyContactManager onContactsChange={setContacts} />
      )}

      <ActivityAuditPanel
        logs={auditLogs.length > 0 ? auditLogs : undefined}
        onClearLogs={() => setAuditLogs([])}
      />
    </main>
  );
}