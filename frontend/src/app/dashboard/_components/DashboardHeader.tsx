'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import type { User } from '@/lib/api';
import {
  ActivityIcon,
  CalendarIcon,
  FileTextIcon,
  HeartHandshakeIcon,
  LockIcon,
  LogOutIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
} from '@/components/Icons';

const linkStyle = { fontSize: '0.825rem', padding: '0.5rem 0.9rem' } as const;
const iconLinkStyle = { ...linkStyle, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' } as const;

type NavLink = { href: string; label: string; icon?: ReactNode; withGap?: boolean };

const NAV_LINKS: NavLink[] = [
  { href: '/dashboard/hasil-kuis', label: 'Statistik Kuis', icon: <ActivityIcon size={15} /> },
  { href: '/dashboard/rekomendasi-kuis', label: 'Pesan Rekomendasi', icon: <MessageSquareIcon size={15} /> },
  { href: '/dashboard/soal-kuis', label: 'Kelola Soal Kuis', icon: <FileTextIcon size={15} /> },
  // [PBI-16 CREATE] Akses ke form tambah opsi mood bagi admin/staff
  { href: '/dashboard/mood', label: 'Kelola Opsi Mood', icon: <span>😊</span>, withGap: true },
  // PBI-10: Kelola Artikel
  { href: '/dashboard/artikel', label: 'Kelola Artikel' },
  // PBI-12: Kelola FAQ
  { href: '/dashboard/faq', label: 'FAQ' },
  // PBI-11: Manajemen Tag Artikel dan FAQ
  { href: '/dashboard/tag-artikel-faq', label: 'Kelola Tag' },
  // PBI-04/05/06: Master Data Kategori, Tingkat Keparahan & Kontak Darurat
  { href: '/pbi-456', label: 'Master Data' },
  // PBI-07/08/09: Manajemen akun, role & hak akses, riwayat aktivitas
  { href: '/dashboard/accounts', label: 'Manajemen Akun' },
  { href: '/dashboard/institutions', label: 'Institusi Mitra' },
  { href: '/dashboard/roles', label: 'Role & Hak Akses' },
  { href: '/dashboard/activity-logs', label: 'Riwayat Aktivitas' },
  // [PBI-17] Akses catatan / rekam hasil konseling
  { href: '/dashboard/catatan-konseling', label: 'Catatan Konseling', icon: <LockIcon size={15} aria-hidden="true" />, withGap: true },
  // [PBI-18] Akses daftar & status jadwal booking konseling
  { href: '/dashboard/jadwal-konseling', label: 'Jadwal Konseling', icon: <CalendarIcon size={15} aria-hidden="true" />, withGap: true },
  // PBI-22 & PBI-23: Peer Supporter & Personal Safety Plan
  { href: '/dashboard/peer-supporters', label: 'Peer Supporter', icon: <HeartHandshakeIcon size={15} aria-hidden="true" />, withGap: true },
  { href: '/safety-plan', label: 'Safety Plan', icon: <ShieldCheckIcon size={15} aria-hidden="true" />, withGap: true },
];

type Props = { user: User | null; onLogout: () => void };

export default function DashboardHeader({ user, onLogout }: Readonly<Props>) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem',
        borderBottom: '1px solid var(--border)',
        paddingBottom: '1.25rem',
      }}
    >
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Portal Konselor BK</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
          Masuk sebagai: <strong>{user?.name || user?.email || 'Staf Konseling'}</strong> ({user?.role || 'Staff'})
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        {NAV_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="btn btn-secondary" style={link.withGap ? iconLinkStyle : linkStyle}>
            {link.icon}
            {link.label}
          </Link>
        ))}
        <button onClick={onLogout} className="btn btn-secondary" style={linkStyle}>
          <LogOutIcon size={15} />
          Keluar
        </button>
      </div>
    </div>
  );
}
