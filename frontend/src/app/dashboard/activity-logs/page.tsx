
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ActivityLog } from '@/lib/api';

const ACTIONS = [
  { value: '', label: 'Semua aktivitas' },
  { value: 'login', label: 'Login' },
  { value: 'logout', label: 'Logout' },
  { value: 'account_created', label: 'Akun dibuat' },
  { value: 'account_updated', label: 'Akun diperbarui' },
  { value: 'account_deactivated', label: 'Akun dinonaktifkan' },
  { value: 'availability_updated', label: 'Jadwal diperbarui' },
  { value: 'role_permissions_updated', label: 'Hak akses diubah' },
  // Tindak lanjut laporan (PBI-03)
  { value: 'report_status_updated', label: 'Status laporan diubah' },
  { value: 'report_responded', label: 'Tanggapan ke pelapor' },
  { value: 'report_internal_memo_added', label: 'Memo internal laporan' },
  { value: 'reports_exported', label: 'Ekspor laporan CSV' },
  // Institusi mitra
  { value: 'institution_created', label: 'Institusi ditambahkan' },
  { value: 'institution_updated', label: 'Institusi diperbarui' },
  { value: 'institution_deactivated', label: 'Institusi dinonaktifkan' },
];

const INFO: Record<string, {
  label: string;
  icon: string;
  color: string;
  bg: string;
}> = {
  login: { label: 'Login', icon: '↗', color: '#059669', bg: '#d1fae5' },
  logout: { label: 'Logout', icon: '↙', color: '#64748b', bg: '#f1f5f9' },
  account_created: { label: 'Akun dibuat', icon: '+', color: '#2563eb', bg: '#dbeafe' },
  account_updated: { label: 'Akun diperbarui', icon: '✎', color: '#d97706', bg: '#fef3c7' },
  account_deactivated: { label: 'Akun dinonaktifkan', icon: '−', color: '#dc2626', bg: '#fee2e2' },
  availability_updated: { label: 'Jadwal diperbarui', icon: '◷', color: '#7c3aed', bg: '#ede9fe' },
  role_permissions_updated: { label: 'Hak akses diubah', icon: '◇', color: '#9333ea', bg: '#f3e8ff' },
  // Tindak lanjut laporan (PBI-03)
  report_status_updated: { label: 'Status laporan diubah', icon: '⇄', color: '#0284c7', bg: '#e0f2fe' },
  report_responded: { label: 'Tanggapan ke pelapor', icon: '✉', color: '#2563eb', bg: '#dbeafe' },
  report_internal_memo_added: { label: 'Memo internal laporan', icon: '✎', color: '#b45309', bg: '#fef3c7' },
  reports_exported: { label: 'Ekspor laporan CSV', icon: '↓', color: '#0f766e', bg: '#ccfbf1' },
  // Institusi mitra
  institution_created: { label: 'Institusi ditambahkan', icon: '+', color: '#2563eb', bg: '#dbeafe' },
  institution_updated: { label: 'Institusi diperbarui', icon: '✎', color: '#d97706', bg: '#fef3c7' },
  institution_deactivated: { label: 'Institusi dinonaktifkan', icon: '−', color: '#dc2626', bg: '#fee2e2' },
};

function getInfo(action: string) {
  return INFO[action] || {
    label: action,
    icon: '•',
    color: '#64748b',
    bg: '#f1f5f9',
  };
}

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
    users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6',
    shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4',
    activity: 'M3 12h4l3-9 4 18 3-9h4',
    settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8.3l-.1.1h-3.4l-.1-.2a1.7 1.7 0 0 0-1.6-1l-.2.1-2.9-1.7.1-.2a1.7 1.7 0 0 0-.3-1.8l-.1-.1v-3.4l.2-.1a1.7 1.7 0 0 0 1-1.6l-.1-.2 1.7-2.9.2.1a1.7 1.7 0 0 0 1.8-.3l.1-.1h3.4l.1.2a1.7 1.7 0 0 0 1.6 1l.2-.1 2.9 1.7-.1.2a1.7 1.7 0 0 0 .3 1.8l.1.1z',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16 M21 21l-4.4-4.4',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
    download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
    refresh: 'M20 7v5h-5 M4 17v-5h5 M5.6 9a7 7 0 0 1 12-2L20 12 M4 12l2.4 5a7 7 0 0 0 12-2',
    calendar: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M12 6v6l4 2',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  };

  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name] || paths.activity} />
    </svg>
  );
}

export default function ActivityLogsPage() {
  const router = useRouter();

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [action, setAction] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [email, setEmail] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  const loadLogs = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setError('');

    try {
      const result = await api.getActivityLogs({
        page: String(targetPage),
        ...(action ? { action } : {}),
        ...(email ? { user: email } : {}),
      });

      setLogs(result.data.data);
      setTotal(result.data.total);
      setPage(result.data.current_page);
      setLastPage(result.data.last_page);
    } catch (err: any) {
      if (err?.status === 401) {
        localStorage.removeItem('youtheal_token');
        router.push('/login');
        return;
      }

      setError(
        err?.data?.message ||
        'Tidak dapat mengambil data aktivitas.'
      );
    } finally {
      setLoading(false);
    }
  }, [action, email, router]);

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) {
      router.push('/login');
      return;
    }

    loadLogs(1);
  }, [loadLogs, router]);

  const stats = useMemo(() => ({
    login: logs.filter(x => x.action === 'login').length,
    accounts: logs.filter(x =>
      ['account_created', 'account_updated', 'account_deactivated'].includes(x.action)
    ).length,
    roles: logs.filter(x => x.action === 'role_permissions_updated').length,
    logout: logs.filter(x => x.action === 'logout').length,
  }), [logs]);

  const chartData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - i));

      return {
        key: date.toDateString(),
        label: date.toLocaleDateString('id-ID', { weekday: 'short' }),
        count: 0,
      };
    });

    logs.forEach(log => {
      const date = new Date(log.created_at);
      const found = days.find(x => x.key === date.toDateString());
      if (found) found.count++;
    });

    return days;
  }, [logs]);

  const maxChart = Math.max(1, ...chartData.map(x => x.count));

  const formatDate = (value: string) =>
    new Date(value).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const applySearch = () => setEmail(emailInput.trim());

  const resetFilters = () => {
    setAction('');
    setEmail('');
    setEmailInput('');
  };

  const exportCSV = () => {
    const header = ['ID', 'Waktu', 'Pengguna', 'Email', 'Aktivitas', 'Deskripsi', 'IP'];
    const rows = logs.map(log => [
      log.id,
      formatDate(log.created_at),
      log.user?.name || '',
      log.user?.email || '',
      getInfo(log.action).label,
      log.description || '',
      log.ip_address || '',
    ]);

    const csv = [header, ...rows]
      .map(row => row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `youthheal-activity-logs-${Date.now()}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <div className="brand-logo">Y</div>
          <div>
            <strong>YouthHeal</strong>
            <span>ADMIN PANEL</span>
          </div>
        </Link>

        <div className="nav-label">MENU UTAMA</div>

        <nav className="side-nav">
          <Link href="/dashboard" className="nav-item">
            <Icon name="grid" /> <span>Dashboard</span>
          </Link>
          <Link href="/dashboard/accounts" className="nav-item">
            <Icon name="users" /> <span>Manajemen Akun</span>
          </Link>
          <Link href="/dashboard/roles" className="nav-item">
            <Icon name="shield" /> <span>Manajemen Role</span>
          </Link>
          <Link href="/dashboard/activity-logs" className="nav-item active">
            <Icon name="activity" /> <span>Activity Logs</span>
            <span className="nav-count">●</span>
          </Link>
        </nav>

        <div className="nav-label system-label">SISTEM</div>
        <nav className="side-nav">
          <Link href="/" className="nav-item">
            <Icon name="settings" /> <span>Website YouthHeal</span>
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✦</div>
            <strong>Butuh bantuan?</strong>
            <p>Pantau keamanan dan aktivitas sistem di sini.</p>
          </div>
          <button
            className="side-logout"
            onClick={async () => {
              try {
                await api.logout();
              } catch (e) {
                console.error(e);
              } finally {
                localStorage.removeItem('youtheal_token');
                router.push('/login');
              }
            }}
          >
            <Icon name="logout" /> Keluar
          </button>
          <div className="sidebar-version">YouthHeal Platform · 2026</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span>/</span>
            <strong>Activity Logs</strong>
          </div>
          <div className="topbar-right">
            <span className="system-status">
              <i /> Sistem aktif
            </span>
            <button className="icon-button" title="Refresh data" onClick={() => loadLogs(1)}>
              <Icon name="refresh" />
            </button>
            <div className="profile">
              <div className="profile-avatar">A</div>
              <div>
                <strong>Administrator</strong>
                <span>Super Admin</span>
              </div>
            </div>
          </div>
        </header>

        <div className="content">
          <section className="page-heading">
            <div>
              <div className="heading-kicker">MONITORING & SECURITY</div>
              <h1>Activity Logs</h1>
              <p>Kelola dan pantau seluruh aktivitas yang terjadi di platform YouthHeal.</p>
            </div>
            <button className="export-button" onClick={exportCSV} disabled={!logs.length}>
              <Icon name="download" /> Export CSV
            </button>
          </section>

          <section className="stats-grid">
            <div className="stat-card total-card">
              <div className="stat-card-top">
                <span>Total aktivitas</span>
                <div className="stat-icon"><Icon name="activity" /></div>
              </div>
              <h2>{total.toLocaleString('id-ID')}</h2>
              <div className="stat-caption">Seluruh hasil pencarian</div>
              <div className="stat-decoration">ACTIVITY</div>
            </div>

            <div className="stat-card login-card">
              <div className="stat-card-top">
                <span>Login</span>
                <div className="stat-icon"><span>↗</span></div>
              </div>
              <h2>{stats.login}</h2>
              <div className="stat-caption">Pada halaman ini</div>
              <div className="stat-decoration">ACCESS</div>
            </div>

            <div className="stat-card account-card">
              <div className="stat-card-top">
                <span>Manajemen akun</span>
                <div className="stat-icon"><Icon name="users" /></div>
              </div>
              <h2>{stats.accounts}</h2>
              <div className="stat-caption">Pada halaman ini</div>
              <div className="stat-decoration">ACCOUNT</div>
            </div>

            <div className="stat-card role-card">
              <div className="stat-card-top">
                <span>Perubahan role</span>
                <div className="stat-icon"><Icon name="shield" /></div>
              </div>
              <h2>{stats.roles}</h2>
              <div className="stat-caption">Pada halaman ini</div>
              <div className="stat-decoration">SECURITY</div>
            </div>
          </section>

          <section className="overview-grid">
            <div className="panel chart-panel">
              <div className="panel-heading">
                <div>
                  <h2>Overview aktivitas</h2>
                  <p>Jumlah aktivitas berdasarkan 7 hari terakhir</p>
                </div>
                <span className="chart-tag">7 hari</span>
              </div>

              <div className="chart-total">
                <strong>{logs.length}</strong>
                <span>data aktivitas di halaman aktif</span>
              </div>

              <div className="bar-chart">
                {chartData.map(day => (
                  <div className="bar-column" key={day.key}>
                    <span className="bar-value">{day.count || ''}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          height: `${Math.max(day.count ? 10 : 2, (day.count / maxChart) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="bar-label">{day.label}</span>
                  </div>
                ))}
              </div>
              <div className="chart-note">
                <span className="chart-dot" />
                Aktivitas yang dimuat dari API
              </div>
            </div>

            <div className="panel summary-panel">
              <div className="panel-heading">
                <div>
                  <h2>Ringkasan aktivitas</h2>
                  <p>Distribusi data halaman aktif</p>
                </div>
                <div className="summary-icon">◉</div>
              </div>

              {[
                { label: 'Login', count: stats.login, color: '#10b981' },
                { label: 'Logout', count: stats.logout, color: '#94a3b8' },
                { label: 'Manajemen akun', count: stats.accounts, color: '#3b82f6' },
                { label: 'Perubahan role', count: stats.roles, color: '#a855f7' },
              ].map(item => (
                <div className="summary-row" key={item.label}>
                  <div className="summary-label">
                    <i style={{ background: item.color }} />
                    <span>{item.label}</span>
                    <strong>{item.count}</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        background: item.color,
                        width: `${logs.length ? (item.count / logs.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}

              <div className="summary-footer">
                <span>Total data pada halaman ini</span>
                <strong>{logs.length}</strong>
              </div>
            </div>
          </section>

          <section className="panel table-panel">
            <div className="table-heading">
              <div>
                <h2>Riwayat aktivitas</h2>
                <p>Catatan aktivitas pengguna yang tersimpan di database.</p>
              </div>
              <button className="refresh-data" onClick={() => loadLogs(1)} disabled={loading}>
                <Icon name="refresh" /> Refresh
              </button>
            </div>

            <div className="filter-area">
              <div className="search-box">
                <Icon name="search" />
                <input
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && applySearch()}
                  placeholder="Cari email pengguna..."
                />
                {emailInput && (
                  <button onClick={() => { setEmailInput(''); setEmail(''); }}>×</button>
                )}
              </div>

              <select value={action} onChange={e => setAction(e.target.value)}>
                {ACTIONS.map(item => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>

              <button className="filter-button" onClick={applySearch}>
                Terapkan filter
              </button>

              <button className="clear-button" onClick={resetFilters}>
                Reset
              </button>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>AKTIVITAS</th>
                    <th>PENGGUNA</th>
                    <th>WAKTU</th>
                    <th>ALAMAT IP</th>
                    <th>STATUS</th>
                    <th>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="empty-cell">Memuat data aktivitas...</td></tr>
                  ) : logs.length === 0 ? (
                    <tr><td colSpan={6} className="empty-cell">Tidak ada aktivitas ditemukan.</td></tr>
                  ) : logs.map(log => {
                    const info = getInfo(log.action);

                    return (
                      <tr key={log.id}>
                        <td>
                          <div className="table-action">
                            <div className="table-action-icon" style={{ background: info.bg, color: info.color }}>
                              {info.icon}
                            </div>
                            <div>
                              <strong>{info.label}</strong>
                              <span>{log.description || 'Tidak ada deskripsi'}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="table-user">
                            <div className="small-avatar">
                              {(log.user?.name || '?').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <strong>{log.user?.name || 'Pengguna dihapus'}</strong>
                              <span>{log.user?.email || '-'}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="date-cell">
                            <strong>{new Date(log.created_at).toLocaleDateString('id-ID')}</strong>
                            <span>{new Date(log.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </td>
                        <td className="ip-cell">{log.ip_address || '-'}</td>
                        <td>
                          <span className="status-badge" style={{ color: info.color, background: info.bg }}>
                            <i /> {info.label}
                          </span>
                        </td>
                        <td>
                          <button className="view-button" onClick={() => setSelectedLog(log)} title="Lihat detail">
                            <Icon name="eye" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Menampilkan <strong>{logs.length}</strong> dari <strong>{total}</strong> aktivitas</span>
              <div className="pagination">
                <button disabled={page <= 1 || loading} onClick={() => loadLogs(page - 1)}>‹</button>
                <span>Halaman <strong>{page}</strong> / {lastPage}</span>
                <button disabled={page >= lastPage || loading} onClick={() => loadLogs(page + 1)}>›</button>
              </div>
            </div>
          </section>

          <footer className="footer">
            <span>© 2026 YouthHeal · Activity Monitoring</span>
            <span>Admin Workspace</span>
          </footer>
        </div>
      </main>

      {selectedLog && (
        <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">ACTIVITY DETAIL</span>
                <h2>Detail aktivitas</h2>
              </div>
              <button onClick={() => setSelectedLog(null)}>×</button>
            </div>

            <div className="modal-action">
              <div className="modal-action-icon" style={{
                background: getInfo(selectedLog.action).bg,
                color: getInfo(selectedLog.action).color,
              }}>
                {getInfo(selectedLog.action).icon}
              </div>
              <div>
                <strong>{getInfo(selectedLog.action).label}</strong>
                <span>{formatDate(selectedLog.created_at)}</span>
              </div>
            </div>

            <p className="modal-description">{selectedLog.description || 'Tidak ada deskripsi.'}</p>

            <div className="modal-info-grid">
              <div><span>Pengguna</span><strong>{selectedLog.user?.name || '-'}</strong></div>
              <div><span>Email</span><strong>{selectedLog.user?.email || '-'}</strong></div>
              <div><span>Alamat IP</span><strong>{selectedLog.ip_address || '-'}</strong></div>
              <div><span>ID aktivitas</span><strong>#{selectedLog.id}</strong></div>
              <div><span>Subjek</span><strong>{selectedLog.subject_type || '-'}</strong></div>
              <div><span>ID subjek</span><strong>{selectedLog.subject_id ?? '-'}</strong></div>
            </div>

            <div className="modal-json">
              <h3>Data sebelum perubahan</h3>
              <pre>{selectedLog.old_values ? JSON.stringify(selectedLog.old_values, null, 2) : 'Tidak ada data sebelumnya.'}</pre>
              <h3>Data setelah perubahan</h3>
              <pre>{selectedLog.new_values ? JSON.stringify(selectedLog.new_values, null, 2) : 'Tidak ada data perubahan.'}</pre>
            </div>

            <button className="modal-close" onClick={() => setSelectedLog(null)}>Tutup detail</button>
          </div>
        </div>
      )}

      <style jsx>{`
        * { box-sizing: border-box; }
        .admin-layout { min-height: 100vh; background: #f5f7fb; color: #172033; font-family: Arial, sans-serif; }
        .sidebar { position: fixed; z-index: 10; left: 0; top: 0; bottom: 0; width: 250px; background: #fff; border-right: 1px solid #e9edf4; display: flex; flex-direction: column; padding: 25px 17px 16px; }
        .brand { display: flex; gap: 11px; align-items: center; text-decoration: none; color: #172033; padding: 0 9px 35px; }
        .brand-logo { width: 39px; height: 39px; display: grid; place-items: center; background: linear-gradient(135deg,#2563eb,#60a5fa); color: #fff; border-radius: 12px; font-size: 22px; font-weight: 900; box-shadow: 0 5px 12px #2563eb35; }
        .brand strong { display: block; font-size: 17px; letter-spacing: -.4px; }
        .brand span { display: block; font-size: 9px; color: #94a3b8; letter-spacing: 1.8px; margin-top: 3px; }
        .nav-label { color: #a0aabc; font-size: 10px; font-weight: 800; letter-spacing: 1.3px; padding: 0 12px 12px; }
        .side-nav { display: flex; flex-direction: column; gap: 5px; }
        .nav-item { height: 45px; display: flex; align-items: center; gap: 12px; padding: 0 12px; border-radius: 9px; color: #66748b; text-decoration: none; font-size: 12px; font-weight: 600; transition: .2s; }
        .nav-item:hover { background: #f1f6ff; color: #2563eb; }
        .nav-item.active { background: #eaf2ff; color: #2563eb; font-weight: 800; }
        .nav-count { margin-left: auto; font-size: 9px; color: #2563eb; }
        .system-label { margin-top: 33px; }
        .sidebar-bottom { margin-top: auto; }
        .help-card { background: linear-gradient(135deg,#eff6ff,#f4f0ff); border: 1px solid #e2eaff; border-radius: 13px; padding: 15px; margin-bottom: 18px; }
        .help-icon { color: #2563eb; font-size: 20px; margin-bottom: 8px; }
        .help-card strong { font-size: 12px; }
        .help-card p { color: #78869c; font-size: 10px; line-height: 1.6; margin: 7px 0 0; }
        .side-logout { width: 100%; display: flex; gap: 11px; align-items: center; padding: 12px; background: transparent; border: 0; border-radius: 8px; color: #64748b; font-size: 12px; cursor: pointer; text-align: left; }
        .side-logout:hover { background: #fff1f2; color: #dc2626; }
        .sidebar-version { padding: 14px 10px 0; color: #a0aabc; font-size: 9px; }
        .main-area { margin-left: 250px; min-height: 100vh; }
        .topbar { height: 72px; padding: 0 36px; background: #fff; border-bottom: 1px solid #e9edf4; display: flex; justify-content: space-between; align-items: center; }
        .breadcrumb { display: flex; gap: 10px; align-items: center; color: #9aa5b5; font-size: 11px; }
        .breadcrumb strong { color: #26354b; }
        .topbar-right { display: flex; align-items: center; gap: 20px; }
        .system-status { color: #64748b; font-size: 10px; display: flex; align-items: center; gap: 7px; }
        .system-status i { width: 7px; height: 7px; border-radius: 50%; background: #10b981; box-shadow: 0 0 0 4px #d1fae5; }
        .icon-button { width: 35px; height: 35px; border: 1px solid #e7ebf2; border-radius: 9px; background: #fff; color: #64748b; display: grid; place-items: center; cursor: pointer; }
        .icon-button:hover { background: #eff6ff; color: #2563eb; }
        .profile { display: flex; gap: 10px; align-items: center; border-left: 1px solid #e9edf4; padding-left: 18px; }
        .profile-avatar { width: 35px; height: 35px; border-radius: 50%; background: #dbeafe; color: #1d4ed8; display: grid; place-items: center; font-weight: 800; font-size: 13px; }
        .profile strong { display: block; font-size: 11px; }
        .profile span { display: block; font-size: 10px; color: #94a3b8; margin-top: 3px; }
        .content { max-width: 1600px; padding: 32px 36px; margin: auto; }
        .page-heading { display: flex; justify-content: space-between; align-items: center; gap: 15px; margin-bottom: 24px; }
        .heading-kicker { color: #3b82f6; font-size: 9px; font-weight: 800; letter-spacing: 1.8px; }
        .page-heading h1 { font-size: 27px; letter-spacing: -.8px; margin: 8px 0 5px; }
        .page-heading p { color: #8a96a8; font-size: 11px; margin: 0; }
        .export-button { display: flex; align-items: center; gap: 9px; background: #2563eb; color: #fff; border: 0; padding: 12px 16px; border-radius: 9px; font-size: 11px; font-weight: 700; cursor: pointer; box-shadow: 0 5px 12px #2563eb30; }
        .export-button:hover { background: #1d4ed8; transform: translateY(-1px); }
        .export-button:disabled { opacity: .5; cursor: not-allowed; }
        .stats-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 16px; margin-bottom: 18px; }
        .stat-card { min-height: 142px; border-radius: 13px; padding: 18px 19px; position: relative; overflow: hidden; border: 1px solid transparent; }
        .total-card { background: linear-gradient(120deg,#e8f1ff,#dce9ff); color: #1d4ed8; border-color: #d4e4ff; }
        .login-card { background: linear-gradient(120deg,#e2f8ef,#d4f4e6); color: #047857; border-color: #d0f1e2; }
        .account-card { background: linear-gradient(120deg,#fff3df,#ffebd0); color: #b45309; border-color: #ffebd0; }
        .role-card { background: linear-gradient(120deg,#f2eaff,#e9ddff); color: #7e22ce; border-color: #eadfff; }
        .stat-card-top { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 700; }
        .stat-icon { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px; background: #ffffffa8; }
        .stat-card h2 { font-size: 29px; margin: 13px 0 4px; letter-spacing: -.5px; }
        .stat-caption { font-size: 9px; opacity: .75; }
        .stat-decoration { position: absolute; right: 10px; bottom: -8px; font-size: 30px; font-weight: 900; opacity: .07; letter-spacing: 2px; }
        .overview-grid { display: grid; grid-template-columns: 1.45fr 1fr; gap: 17px; margin-bottom: 19px; }
        .panel { background: #fff; border: 1px solid #e9edf4; border-radius: 13px; box-shadow: 0 3px 12px #182b4906; }
        .chart-panel,.summary-panel { padding: 21px 22px; min-width: 0; }
        .panel-heading { display: flex; justify-content: space-between; align-items: flex-start; }
        .panel-heading h2,.table-heading h2 { margin: 0; font-size: 14px; color: #25344b; }
        .panel-heading p,.table-heading p { color: #99a4b4; font-size: 10px; margin: 6px 0 0; }
        .chart-tag { padding: 7px 10px; background: #eff6ff; color: #2563eb; border-radius: 7px; font-size: 9px; font-weight: 800; }
        .chart-total { display: flex; align-items: baseline; gap: 9px; margin-top: 17px; }
        .chart-total strong { font-size: 25px; }
        .chart-total span { color: #94a3b8; font-size: 9px; }
        .bar-chart { height: 137px; display: flex; align-items: flex-end; justify-content: space-around; gap: 14px; padding: 10px 10px 0; border-bottom: 1px solid #edf0f5; margin-top: 8px; }
        .bar-column { height: 100%; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 5px; }
        .bar-value { height: 12px; color: #64748b; font-size: 9px; }
        .bar-track { width: 100%; max-width: 31px; height: 95px; display: flex; align-items: flex-end; background: #f0f5ff; border-radius: 6px 6px 2px 2px; overflow: hidden; }
        .bar-fill { width: 100%; background: linear-gradient(180deg,#60a5fa,#2563eb); border-radius: 6px 6px 2px 2px; transition: height .4s; }
        .bar-label { color: #94a3b8; font-size: 9px; padding: 6px 0 9px; }
        .chart-note { display: flex; align-items: center; gap: 7px; font-size: 9px; color: #94a3b8; margin-top: 13px; }
        .chart-dot { width: 7px; height: 7px; border-radius: 50%; background: #3b82f6; }
        .summary-icon { width: 31px; height: 31px; display: grid; place-items: center; background: #eff6ff; color: #2563eb; border-radius: 9px; }
        .summary-row { margin-top: 20px; }
        .summary-label { display: flex; align-items: center; gap: 8px; font-size: 10px; color: #64748b; }
        .summary-label i { width: 8px; height: 8px; border-radius: 50%; }
        .summary-label strong { margin-left: auto; color: #334155; }
        .progress-track { height: 6px; border-radius: 10px; background: #f1f5f9; margin-top: 9px; overflow: hidden; }
        .progress-fill { height: 100%; border-radius: 10px; transition: width .3s; }
        .summary-footer { border-top: 1px solid #eef1f5; margin-top: 20px; padding-top: 14px; display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8; }
        .summary-footer strong { color: #334155; }
        .table-panel { overflow: hidden; }
        .table-heading { display: flex; justify-content: space-between; align-items: center; padding: 21px 22px; }
        .refresh-data { display: flex; gap: 7px; align-items: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 9px 11px; font-size: 10px; color: #64748b; cursor: pointer; }
        .refresh-data:hover { color: #2563eb; background: #eff6ff; }
        .filter-area { display: flex; gap: 9px; padding: 0 22px 18px; align-items: center; }
        .search-box { height: 37px; display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 10px; flex: 1; color: #94a3b8; min-width: 120px; }
        .search-box input { border: 0; outline: 0; width: 100%; min-width: 0; font-size: 10px; color: #334155; background: transparent; }
        .search-box button { border: 0; background: transparent; color: #94a3b8; font-size: 18px; cursor: pointer; }
        .filter-area select { height: 37px; max-width: 175px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 9px; background: #fff; color: #64748b; font-size: 10px; }
        .filter-button { height: 37px; padding: 0 13px; border: 0; border-radius: 8px; background: #2563eb; color: #fff; font-size: 10px; font-weight: 700; cursor: pointer; }
        .filter-button:hover { background: #1d4ed8; }
        .clear-button { height: 37px; padding: 0 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; color: #64748b; font-size: 10px; cursor: pointer; }
        .table-scroll { width: 100%; overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; min-width: 780px; text-align: left; }
        thead { background: #f8fafc; }
        th { padding: 12px 17px; font-size: 9px; letter-spacing: .6px; color: #94a3b8; font-weight: 800; border-top: 1px solid #eef1f5; border-bottom: 1px solid #eef1f5; }
        td { padding: 13px 17px; border-bottom: 1px solid #f0f2f6; vertical-align: middle; }
        tbody tr:hover { background: #fafcff; }
        .table-action,.table-user { display: flex; align-items: center; gap: 10px; min-width: 190px; }
        .table-action-icon { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 9px; font-size: 15px; font-weight: 800; flex-shrink: 0; }
        .table-action strong,.table-user strong { display: block; font-size: 10px; color: #334155; }
        .table-action span,.table-user span { display: block; font-size: 9px; color: #94a3b8; margin-top: 4px; max-width: 210px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .small-avatar { width: 30px; height: 30px; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center; background: #e8efff; color: #2563eb; font-size: 11px; font-weight: 800; }
        .date-cell strong { display: block; font-size: 10px; color: #475569; white-space: nowrap; }
        .date-cell span { display: block; font-size: 9px; color: #94a3b8; margin-top: 4px; }
        .ip-cell { font-size: 10px; color: #64748b; }
        .status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 8px; border-radius: 20px; font-size: 9px; font-weight: 700; white-space: nowrap; }
        .status-badge i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
        .view-button { width: 30px; height: 30px; display: grid; place-items: center; border: 1px solid #e2e8f0; background: white; border-radius: 7px; color: #64748b; cursor: pointer; }
        .view-button:hover { background: #eff6ff; border-color: #bfdbfe; color: #2563eb; }
        .empty-cell { text-align: center; padding: 50px 15px; color: #94a3b8; font-size: 11px; }
        .error-message { margin: 0 22px 15px; padding: 12px; border-radius: 8px; background: #fef2f2; color: #b91c1c; font-size: 11px; }
        .table-footer { padding: 15px 22px; display: flex; justify-content: space-between; align-items: center; gap: 12px; color: #94a3b8; font-size: 10px; }
        .table-footer strong { color: #475569; }
        .pagination { display: flex; align-items: center; gap: 12px; }
        .pagination button { width: 29px; height: 29px; border: 1px solid #e2e8f0; background: white; border-radius: 7px; font-size: 18px; color: #475569; cursor: pointer; }
        .pagination button:disabled { opacity: .35; cursor: not-allowed; }
        .footer { display: flex; justify-content: space-between; padding: 20px 3px; color: #a0aabc; font-size: 9px; }
        .modal-overlay { position: fixed; z-index: 30; inset: 0; background: #0f172a80; display: grid; place-items: center; padding: 20px; }
        .detail-modal { width: 100%; max-width: 570px; max-height: 90vh; overflow-y: auto; background: #fff; border-radius: 16px; padding: 24px; box-shadow: 0 25px 70px #0f172a40; }
        .modal-heading { display: flex; justify-content: space-between; align-items: flex-start; }
        .modal-kicker { color: #2563eb; font-size: 9px; font-weight: 800; letter-spacing: 1.5px; }
        .modal-heading h2 { margin: 6px 0 18px; font-size: 20px; }
        .modal-heading button { border: 0; background: #f1f5f9; color: #64748b; border-radius: 8px; width: 31px; height: 31px; font-size: 22px; cursor: pointer; }
        .modal-action { display: flex; align-items: center; gap: 12px; padding: 13px; border-radius: 10px; background: #f8fafc; }
        .modal-action-icon { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 10px; font-size: 20px; }
        .modal-action strong,.modal-action span { display: block; font-size: 11px; }
        .modal-action span { color: #94a3b8; margin-top: 5px; font-size: 10px; }
        .modal-description { color: #64748b; font-size: 11px; line-height: 1.7; margin: 17px 0; }
        .modal-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; padding: 17px; border: 1px solid #edf0f5; border-radius: 10px; }
        .modal-info-grid span { display: block; color: #94a3b8; font-size: 9px; margin-bottom: 5px; }
        .modal-info-grid strong { display: block; color: #334155; font-size: 10px; overflow-wrap: anywhere; }
        .modal-json h3 { font-size: 11px; margin: 17px 0 7px; }
        .modal-json pre { background: #f1f5f9; border-radius: 8px; padding: 12px; font-size: 10px; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 180px; overflow: auto; color: #475569; }
        .modal-close { width: 100%; padding: 12px; border: 0; border-radius: 9px; background: #2563eb; color: #fff; font-size: 11px; font-weight: 700; cursor: pointer; margin-top: 15px; }
        @media(max-width:1100px) {
          .sidebar { width: 215px; }
          .main-area { margin-left: 215px; }
          .content { padding: 25px 20px; }
          .stats-grid { grid-template-columns: repeat(2,1fr); }
          .overview-grid { grid-template-columns: 1fr; }
        }
        @media(max-width:700px) {
          .sidebar { position: relative; width: 100%; height: auto; padding: 13px; }
          .brand { padding-bottom: 13px; }
          .nav-label,.system-label,.sidebar-bottom { display: none; }
          .side-nav { flex-direction: row; overflow-x: auto; }
          .nav-item { flex-shrink: 0; }
          .nav-item span:not(.nav-count) { font-size: 10px; }
          .main-area { margin-left: 0; }
          .topbar { padding: 0 14px; height: 60px; }
          .topbar-right { gap: 9px; }
          .system-status,.profile span { display: none; }
          .profile { padding-left: 8px; }
          .content { padding: 20px 12px; }
          .page-heading { align-items: flex-start; }
          .page-heading h1 { font-size: 23px; }
          .stats-grid { gap: 9px; }
          .stat-card { padding: 13px; min-height: 125px; }
          .stat-card h2 { font-size: 25px; }
          .filter-area { flex-wrap: wrap; }
          .search-box { flex-basis: 100%; }
          .filter-area select { flex: 1; max-width: none; }
          .table-heading { padding: 17px 14px; }
          .filter-area { padding: 0 14px 15px; }
          .table-footer { padding: 13px; }
          .footer { flex-direction: column; gap: 7px; }
        }
      `}</style>
    </div>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
