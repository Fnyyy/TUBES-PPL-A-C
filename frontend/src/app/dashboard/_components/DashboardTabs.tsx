'use client';

import type { ReactNode } from 'react';
import { FileTextIcon, HeartHandshakeIcon, MegaphoneIcon } from '@/components/Icons';

export type DashboardTab = 'reports' | 'testimonials' | 'announcements' | 'static-pages';

type TabDef = { id: DashboardTab; label: string; icon: ReactNode; adminOnly: boolean };

const TABS: TabDef[] = [
  { id: 'reports', label: 'Laporan Siswa', icon: <FileTextIcon size={16} />, adminOnly: false },
  { id: 'testimonials', label: 'Cerita Pemulihan', icon: <HeartHandshakeIcon size={16} />, adminOnly: false },
  { id: 'announcements', label: 'Pengumuman & Mitra', icon: <MegaphoneIcon size={16} />, adminOnly: true },
  { id: 'static-pages', label: 'Halaman Statis', icon: <FileTextIcon size={16} />, adminOnly: true },
];

type Props = { activeTab: DashboardTab; isAdmin: boolean; onChange: (tab: DashboardTab) => void };

export default function DashboardTabs({ activeTab, isAdmin, onChange }: Readonly<Props>) {
  const visibleTabs = TABS.filter((tab) => isAdmin || !tab.adminOnly);

  return (
    <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
      {visibleTabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
          style={{ padding: '0.55rem 1.05rem', fontSize: '0.85rem' }}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );
}
