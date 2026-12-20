
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import YouthHealLogo from './YouthHealLogo';
import { api } from '@/lib/api';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem('youtheal_token'));
  }, [pathname]);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await api.logout();
    } catch (error) {
      console.error('Logout API gagal:', error);
    } finally {
      localStorage.removeItem('youtheal_token');
      setIsLoggedIn(false);
      setIsLoggingOut(false);
      router.push('/login');
    }
  };

  const links = [
    { href: '/', label: 'Beranda' },
    { href: '/#layanan', label: 'Layanan' },
    { href: '/#kategori', label: 'Kategori' },
    { href: '/konseling', label: 'Konseling' }, // [PBI-18]
    { href: '/safety-plan', label: 'Safety Plan' }, // [PBI-23]
    { href: '/track', label: 'Lacak Status' },
  ];

  return (
    <div className="navbar-wrapper">
      <header className="navbar-pill">
        <Link href="/" className="nav-brand">
          <div className="brand-circle-badge">
            <YouthHealLogo size={22} color="#ffffff" accentColor="#93c5fd" />
          </div>
          <span className="brand-title">
            Youth<span className="brand-accent">Heal</span>
          </span>
        </Link>

        <nav className="nav-links">
          {links.map((link) => {
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.label}
                href={link.href}
                className={`nav-link ${isActive ? 'active' : ''}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="nav-actions">
          {isLoggedIn ? (
            <>
              <Link href="/dashboard" className="btn-pill-ghost">
                Dashboard
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="btn-pill-ghost"
              >
                {isLoggingOut ? 'Keluar...' : 'Logout'}
              </button>
            </>
          ) : (
            <Link href="/login" className="btn-pill-ghost">
              Staff BK
            </Link>
          )}

          <Link href="/report" className="btn-pill-primary">
            Buat Laporan
          </Link>
        </div>
      </header>
    </div>
  );
}
