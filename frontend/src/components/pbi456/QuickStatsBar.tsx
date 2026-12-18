"use client";

import React from "react";
import { CategoryItem } from "@/lib/categoriesApi";
import { SeverityLevelItem } from "@/lib/severityLevelsApi";
import { EmergencyContactItem } from "@/lib/emergencyContactsApi";
import { formatTelHref, summarizeMasterData } from "@/lib/pbiMasterHelpers";

interface QuickStatsBarProps {
  categories: CategoryItem[];
  levels: SeverityLevelItem[];
  contacts: EmergencyContactItem[];
}

export default function QuickStatsBar({
  categories,
  levels,
  contacts,
}: QuickStatsBarProps) {
  const summary = summarizeMasterData(categories, levels, contacts);
  const topContacts = contacts.filter((c) => c.is_active).slice(0, 3);
  const orderedLevels = [...levels]
    .filter((l) => l.is_active)
    .sort((a, b) => a.level_order - b.level_order)
    .slice(0, 4);

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Ringkasan Master Data & Pratinjau Cepat
          </h2>
          <p className="text-xs text-slate-500">
            Pantau status keaktifan data master dan akses cepat layanan darurat aktif.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          Total Entitas: {summary.totalAll}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="text-xs font-medium text-slate-500">
            PBI-04 · Kategori Perundungan
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">
              {summary.totalCategories}
            </span>
            <span className="text-xs text-emerald-700">
              {summary.activeCategories} aktif · {summary.inactiveCategories} nonaktif
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="text-xs font-medium text-slate-500">
            PBI-05 · Tingkat Keparahan
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">
              {summary.totalLevels}
            </span>
            <span className="text-xs text-emerald-700">
              {summary.activeLevels} aktif · {summary.inactiveLevels} nonaktif
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="text-xs font-medium text-slate-500">
            PBI-06 · Kontak Darurat
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">
              {summary.totalContacts}
            </span>
            <span className="text-xs text-emerald-700">
              {summary.activeContacts} aktif · {summary.inactiveContacts} nonaktif
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 pt-1 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-3.5">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pratinjau Skala Prioritas Aktif
          </div>
          {orderedLevels.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada level prioritas aktif.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {orderedLevels.map((lvl) => (
                <span
                  key={lvl.id}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white"
                  style={{ backgroundColor: lvl.badge_color || "#475569" }}
                >
                  <span>#{lvl.level_order}</span>
                  <span>{lvl.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Hotline Darurat Aktif
          </div>
          {topContacts.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada kontak darurat aktif.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {topContacts.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2.5 py-1.5"
                >
                  <span className="font-medium text-slate-800">{item.name}</span>
                  <a
                    href={formatTelHref(item.phone_number)}
                    className="font-mono font-semibold text-blue-700 underline"
                  >
                    {item.phone_number}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}