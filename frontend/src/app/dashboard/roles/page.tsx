
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, type RoleAccess, type RolePermission } from '@/lib/api';

const roleInfo: Record<string, { icon: string; color: string; description: string; accent: string }> = {
  super_admin: {
    icon: 'SA',
    color: '#7c3aed',
    description: 'Kontrol penuh seluruh platform YouthHeal',
    accent: '#ede9fe',
  },
  public_counselor: {
    icon: 'KP',
    color: '#2563eb',
    description: 'Mengelola layanan konseling publik',
    accent: '#dbeafe',
  },
  school_admin: {
    icon: 'AS',
    color: '#059669',
    description: 'Mengelola laporan pada institusi sekolah',
    accent: '#d1fae5',
  },
};

const groups = [
  {
    title: 'Manajemen Pengguna',
    subtitle: 'Pengaturan akun dan peran pengguna',
    icon: '01',
    permissions: ['accounts.manage', 'roles.manage'],
  },
  {
    title: 'Manajemen Institusi',
    subtitle: 'Pengaturan data institusi',
    icon: '02',
    permissions: ['institutions.manage'],
  },
  {
    title: 'Laporan Bullying',
    subtitle: 'Akses dan pengelolaan laporan',
    icon: '03',
    permissions: [
      'reports.public.view',
      'reports.public.manage',
      'reports.school.view',
      'reports.school.manage',
    ],
  },
  {
    title: 'Keamanan & Audit',
    subtitle: 'Pemantauan aktivitas sistem',
    icon: '04',
    permissions: ['activity_logs.view'],
  },
];

export default function RolesPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [roles, setRoles] = useState<RoleAccess[]>([]);
  const [permissions, setPermissions] = useState<RolePermission[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleAccess | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('youtheal_token');

    if (!token) {
      router.push('/login');
      return;
    }

    async function loadRoles() {
      try {
        const result = await api.getRoles();

        setRoles(result.data);
        setPermissions(result.permissions);

        if (result.data.length > 0) {
          setSelectedRole(result.data[0]);
          setSelectedPermissions(
            result.data[0].permissions.map((item) => item.id)
          );
        }
      } catch (err) {
        console.error(err);
        setError('Gagal memuat data hak akses.');
      } finally {
        setLoading(false);
      }
    }

    loadRoles();
  }, [router]);

  function chooseRole(role: RoleAccess) {
    setSelectedRole(role);
    setSelectedPermissions(role.permissions.map((item) => item.id));
    setError('');
    setSuccess('');
  }

  function togglePermission(permission: RolePermission) {
    if (
      selectedRole?.name === 'super_admin' &&
      permission.name === 'roles.manage'
    ) {
      return;
    }

    setSelectedPermissions((current) =>
      current.includes(permission.id)
        ? current.filter((id) => id !== permission.id)
        : [...current, permission.id]
    );

    setSuccess('');
  }

  async function savePermissions() {
    if (!selectedRole) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const result = await api.updateRolePermissions(
        selectedRole.id,
        selectedPermissions
      );

      setRoles((current) =>
        current.map((role) =>
          role.id === result.data.id ? result.data : role
        )
      );

      setSelectedRole(result.data);
      setSelectedPermissions(
        result.data.permissions.map((item) => item.id)
      );

      setSuccess('Hak akses berhasil diperbarui!');
    } catch (err) {
      console.error(err);
      setError('Gagal menyimpan perubahan hak akses.');
    } finally {
      setSaving(false);
    }
  }

  const selectedCount = selectedPermissions.length;
  const isChanged =
    selectedRole !== null &&
    (
      selectedCount !== selectedRole.permissions.length ||
      !selectedRole.permissions.every((item) =>
        selectedPermissions.includes(item.id)
      )
    );

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader" />
        <p>Memuat pengaturan hak akses...</p>
        <style jsx>{`
          .loading-screen {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 14px;
            background: #f5f7fb;
            color: #64748b;
            font-size: 14px;
          }
          .loader {
            width: 34px;
            height: 34px;
            border: 3px solid #dbeafe;
            border-top-color: #2563eb;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <main className="dashboard-layout">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <div className="brand-logo">Y</div>
          <div>
            <strong>Youth<span>Heal</span></strong>
            <small>ADMINISTRATION</small>
          </div>
        </Link>

        <div className="nav-label">MENU UTAMA</div>

        <nav className="side-nav">
          <Link href="/dashboard" className={`nav-item ${pathname === '/dashboard' ? 'active' : ''}`}>
            <span className="nav-icon">▦</span>
            Dashboard
          </Link>
          <Link href="/dashboard/accounts" className={`nav-item ${pathname === '/dashboard/accounts' ? 'active' : ''}`}>
            <span className="nav-icon">♙</span>
            Manajemen Akun
          </Link>
          <Link href="/dashboard/roles" className={`nav-item ${pathname === '/dashboard/roles' ? 'active' : ''}`}>
            <span className="nav-icon">⚙</span>
            Manajemen Role
          </Link>
          <Link href="/dashboard/activity-logs" className={`nav-item ${pathname === '/dashboard/activity-logs' ? 'active' : ''}`}>
            <span className="nav-icon">▤</span>
            Activity Logs
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <strong>Butuh bantuan?</strong>
            <p>Kelola akses dengan teliti agar keamanan sistem tetap terjaga.</p>
          </div>
          <div className="sidebar-footer">YouthHeal Administration © 2026</div>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Dashboard <span>/</span> Pengaturan <span>/</span> <b>Manajemen Role</b></div>
            <div className="topbar-title">Pengaturan Sistem</div>
          </div>
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>System Administrator</small>
            </div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span /> ACCESS CONTROL MANAGEMENT</div>
              <h1>Manajemen Role</h1>
              <p>Atur peran dan kewenangan setiap pengguna dalam platform YouthHeal.</p>
            </div>
            <div className="heading-icon">⚙</div>
          </div>

          {error && <div className="alert error-alert">! &nbsp; {error}</div>}
          {success && <div className="alert success-alert">✓ &nbsp; {success}</div>}

          <section className="stats-grid">
            <div className="stat-card stat-blue">
              <div className="stat-top">
                <span>Total Role</span>
                <div className="stat-icon">♙</div>
              </div>
              <strong>{roles.length}</strong>
              <small>Peran yang tersedia</small>
            </div>
            <div className="stat-card stat-purple">
              <div className="stat-top">
                <span>Total Permission</span>
                <div className="stat-icon">◈</div>
              </div>
              <strong>{permissions.length}</strong>
              <small>Hak akses sistem</small>
            </div>
            <div className="stat-card stat-green">
              <div className="stat-top">
                <span>Role Dipilih</span>
                <div className="stat-icon">✓</div>
              </div>
              <strong>{selectedRole ? selectedRole.display_name : '-'}</strong>
              <small>Role yang sedang dikonfigurasi</small>
            </div>
            <div className="stat-card stat-orange">
              <div className="stat-top">
                <span>Akses Aktif</span>
                <div className="stat-icon">▣</div>
              </div>
              <strong>{selectedCount}<span className="stat-total"> / {permissions.length}</span></strong>
              <small>Permission pada role terpilih</small>
            </div>
          </section>

          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Pilih Role Pengguna</h2>
                <p>Pilih salah satu role untuk melihat dan mengatur hak aksesnya.</p>
              </div>
              <span className="section-count">{roles.length} ROLE TERDAFTAR</span>
            </div>

            <div className="role-grid">
              {roles.map((role) => {
                const info = roleInfo[role.name] || {
                  icon: 'UR',
                  color: '#475569',
                  description: 'Hak akses pengguna',
                  accent: '#f1f5f9',
                };

                const active = selectedRole?.id === role.id;

                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => chooseRole(role)}
                    className={`role-card ${active ? 'role-active' : ''}`}
                  >
                    <div className="role-card-top">
                      <div
                        className="role-avatar"
                        style={{ background: info.accent, color: info.color }}
                      >
                        {info.icon}
                      </div>
                      {active ? (
                        <span className="active-tag">● Terpilih</span>
                      ) : (
                        <span className="select-tag">Pilih role</span>
                      )}
                    </div>
                    <h3>{role.display_name}</h3>
                    <code>{role.name}</code>
                    <p>{info.description}</p>
                    <div className="role-card-bottom">
                      <span>◈ {role.permissions.length} hak akses aktif</span>
                      <span className="arrow">→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {selectedRole && (
            <section className="permission-panel">
              <div className="permission-header">
                <div>
                  <div className="eyebrow"><span /> ROLE CONFIGURATION</div>
                  <h2>Pengaturan Hak Akses</h2>
                  <p>Konfigurasikan permission untuk <strong>{selectedRole.display_name}</strong>.</p>
                </div>
                <div className="permission-counter">
                  <div className="counter-number">{selectedCount}<span>/{permissions.length}</span></div>
                  <small>Permission dipilih</small>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${permissions.length ? (selectedCount / permissions.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="permission-body">
                {groups.map((group) => {
                  const groupPermissions = permissions.filter((permission) =>
                    group.permissions.includes(permission.name)
                  );

                  if (groupPermissions.length === 0) return null;

                  const groupSelected = groupPermissions.filter((permission) =>
                    selectedPermissions.includes(permission.id)
                  ).length;

                  return (
                    <div className="permission-group" key={group.title}>
                      <div className="group-heading">
                        <div className="group-number">{group.icon}</div>
                        <div className="group-title">
                          <h3>{group.title}</h3>
                          <p>{group.subtitle}</p>
                        </div>
                        <span className="group-counter">{groupSelected}/{groupPermissions.length}</span>
                      </div>

                      <div className="permission-grid">
                        {groupPermissions.map((permission) => {
                          const checked = selectedPermissions.includes(permission.id);
                          const locked =
                            selectedRole.name === 'super_admin' &&
                            permission.name === 'roles.manage';

                          return (
                            <label
                              key={permission.id}
                              className={`permission-item ${checked ? 'permission-checked' : ''} ${locked ? 'permission-locked' : ''}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={locked}
                                onChange={() => togglePermission(permission)}
                              />
                              <span className="custom-check">{checked ? '✓' : ''}</span>
                              <div className="permission-text">
                                <strong>{permission.display_name}</strong>
                                <code>{permission.name}</code>
                              </div>
                              {locked && <span className="locked-label">Wajib</span>}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="permission-footer">
                <div>
                  <strong>{isChanged ? 'Ada perubahan belum disimpan' : 'Pengaturan sudah tersimpan'}</strong>
                  <p>{isChanged ? 'Simpan perubahan agar hak akses diperbarui.' : 'Tidak ada perubahan yang perlu disimpan.'}</p>
                </div>
                <button
                  type="button"
                  onClick={savePermissions}
                  disabled={saving || !isChanged}
                  className="save-button"
                >
                  {saving ? 'Menyimpan...' : '▣  Simpan Perubahan'}
                </button>
              </div>
            </section>
          )}

          <footer className="page-footer">
            <span>YouthHeal Administration</span>
            <span>Secure access management · 2026</span>
          </footer>
        </div>
      </section>

      <style jsx>{`
        * { box-sizing: border-box; }

        .dashboard-layout {
          min-height: 100vh;
          display: flex;
          background: #f4f7fc;
          color: #17233c;
          font-family: Arial, Helvetica, sans-serif;
        }

        .sidebar {
          width: 250px;
          min-width: 250px;
          min-height: 100vh;
          background: #101c35;
          color: white;
          padding: 27px 17px 18px;
          display: flex;
          flex-direction: column;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 0 8px 35px;
          color: white;
          text-decoration: none;
        }

        .brand-logo {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          background: linear-gradient(135deg, #3985f6, #6558df);
          font-size: 23px;
          font-weight: 800;
        }

        .brand strong { display: block; font-size: 19px; letter-spacing: -.5px; }
        .brand strong span { color: #72a9ff; }
        .brand small { display: block; margin-top: 4px; color: #8b9ab7; font-size: 9px; letter-spacing: 1.5px; }

        .nav-label {
          padding: 0 12px 12px;
          color: #7787a6;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.4px;
        }

        .side-nav { display: flex; flex-direction: column; gap: 6px; }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 13px 14px;
          border-radius: 10px;
          color: #aab7ce;
          font-size: 13px;
          text-decoration: none;
          transition: .2s;
        }

        .nav-item:hover { background: #1d2c4b; color: white; }
        .nav-item.active { background: linear-gradient(100deg, #2868d8, #347fea); color: white; box-shadow: 0 7px 18px #1762d444; }
        .nav-icon { width: 19px; text-align: center; font-size: 18px; }

        .sidebar-bottom { margin-top: auto; }
        .help-card { padding: 17px; border: 1px solid #293957; background: #192945; border-radius: 13px; }
        .help-icon { width: 27px; height: 27px; display: grid; place-items: center; margin-bottom: 12px; border-radius: 9px; background: #294c7e; color: #a9ceff; font-weight: 700; }
        .help-card strong { font-size: 12px; }
        .help-card p { margin: 7px 0 0; color: #9eacc4; font-size: 11px; line-height: 1.6; }
        .sidebar-footer { margin-top: 19px; color: #71809c; text-align: center; font-size: 9px; }

        .main-content { flex: 1; min-width: 0; }
        .topbar {
          min-height: 76px;
          padding: 14px 35px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          background: white;
          border-bottom: 1px solid #e9edf4;
        }

        .breadcrumb { color: #9aa6b8; font-size: 11px; }
        .breadcrumb span { margin: 0 7px; color: #c4cbd6; }
        .breadcrumb b { color: #4b5c77; font-weight: 600; }
        .topbar-title { margin-top: 5px; font-size: 14px; font-weight: 700; color: #25344e; }

        .admin-profile { display: flex; align-items: center; gap: 10px; }
        .admin-avatar { width: 37px; height: 37px; display: grid; place-items: center; border-radius: 50%; background: #e4edff; color: #2866c8; font-weight: 800; }
        .admin-profile strong { display: block; color: #263550; font-size: 11px; }
        .admin-profile small { display: block; margin-top: 4px; color: #9aa6b8; font-size: 10px; }

        .page-content { max-width: 1500px; margin: auto; padding: 30px 35px 22px; }
        .page-heading { display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px; }
        .eyebrow { display: flex; align-items: center; gap: 7px; color: #3776d7; font-size: 9px; font-weight: 800; letter-spacing: 1.3px; }
        .eyebrow span { width: 7px; height: 7px; border-radius: 50%; background: #4285ed; }
        .page-heading h1 { margin: 9px 0 6px; color: #172641; font-size: 27px; letter-spacing: -.8px; }
        .page-heading p { margin: 0; color: #8995a8; font-size: 12px; }
        .heading-icon { width: 52px; height: 52px; display: grid; place-items: center; border-radius: 16px; background: #e5efff; color: #3478dd; font-size: 25px; }

        .alert { margin-bottom: 18px; padding: 13px 16px; border-radius: 10px; font-size: 12px; }
        .error-alert { color: #b42318; background: #fff0ef; border: 1px solid #ffd4d0; }
        .success-alert { color: #087443; background: #eafaf1; border: 1px solid #bcebd0; }

        .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 15px; margin-bottom: 30px; }
        .stat-card { min-height: 130px; padding: 17px 18px; border-radius: 14px; color: white; box-shadow: 0 7px 18px #20345b0c; }
        .stat-blue { background: linear-gradient(125deg, #2874df, #4a9af5); }
        .stat-purple { background: linear-gradient(125deg, #7051d6, #9a78ed); }
        .stat-green { background: linear-gradient(125deg, #079a80, #32bda0); }
        .stat-orange { background: linear-gradient(125deg, #e58a36, #f5b45e); }
        .stat-top { display: flex; align-items: center; justify-content: space-between; font-size: 11px; opacity: .94; }
        .stat-icon { width: 29px; height: 29px; display: grid; place-items: center; border-radius: 9px; background: #ffffff2b; font-size: 16px; }
        .stat-card > strong { display: block; margin-top: 10px; font-size: 27px; letter-spacing: -.7px; }
        .stat-card:nth-child(3) > strong { font-size: 19px; margin-top: 14px; }
        .stat-card small { display: block; margin-top: 5px; font-size: 10px; opacity: .8; }
        .stat-total { font-size: 15px; opacity: .8; }

        .section-block { margin-bottom: 25px; }
        .section-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
        .section-heading h2 { margin: 0; color: #1c2b45; font-size: 16px; }
        .section-heading p { margin: 5px 0 0; color: #929db0; font-size: 11px; }
        .section-count { padding: 7px 10px; border-radius: 7px; background: #eaf1ff; color: #3974d1; font-size: 9px; font-weight: 800; letter-spacing: .5px; }

        .role-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; }
        .role-card {
          min-width: 0;
          padding: 19px;
          border: 1px solid #e8edf5;
          border-radius: 14px;
          background: white;
          text-align: left;
          cursor: pointer;
          transition: .2s;
          box-shadow: 0 3px 12px #24395b08;
        }
        .role-card:hover { transform: translateY(-3px); border-color: #b9d2fa; box-shadow: 0 9px 22px #244a8012; }
        .role-card.role-active { border: 1.5px solid #4385eb; box-shadow: 0 0 0 3px #e8f1ff, 0 8px 20px #244a8010; }
        .role-card-top { display: flex; justify-content: space-between; align-items: center; }
        .role-avatar { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 13px; font-size: 14px; font-weight: 800; letter-spacing: .4px; }
        .active-tag, .select-tag { padding: 6px 9px; border-radius: 20px; font-size: 9px; font-weight: 700; }
        .active-tag { color: #2563c5; background: #e8f1ff; }
        .select-tag { color: #98a3b5; background: #f3f5f8; }
        .role-card h3 { margin: 16px 0 5px; color: #23334f; font-size: 15px; }
        .role-card code { color: #8c98aa; font-size: 10px; }
        .role-card > p { min-height: 31px; margin: 12px 0; color: #7e8ba0; font-size: 11px; line-height: 1.5; }
        .role-card-bottom { display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid #f0f2f6; color: #77869d; font-size: 10px; }
        .arrow { color: #4385eb; font-size: 17px; }

        .permission-panel { overflow: hidden; border: 1px solid #e7ecf4; border-radius: 15px; background: white; box-shadow: 0 5px 18px #24395b08; }
        .permission-header { display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: 22px 24px; border-bottom: 1px solid #edf0f5; }
        .permission-header h2 { margin: 8px 0 5px; color: #1d2d49; font-size: 17px; }
        .permission-header p { margin: 0; color: #8b97aa; font-size: 11px; }
        .permission-header p strong { color: #4b5d78; }
        .permission-counter { width: 155px; padding: 11px 13px; border-radius: 10px; background: #f1f6ff; }
        .counter-number { color: #2468ca; font-size: 22px; font-weight: 800; }
        .counter-number span { color: #91a5c4; font-size: 13px; font-weight: 500; }
        .permission-counter small { color: #8193b0; font-size: 9px; }
        .progress-track { height: 5px; overflow: hidden; margin-top: 9px; border-radius: 9px; background: #dce8fb; }
        .progress-fill { height: 100%; border-radius: 9px; background: #347ce2; transition: width .2s; }

        .permission-body { padding: 8px 24px 22px; }
        .permission-group { padding-top: 19px; }
        .group-heading { display: flex; align-items: center; gap: 11px; margin-bottom: 12px; }
        .group-number { width: 35px; height: 35px; display: grid; place-items: center; border-radius: 10px; background: #edf3ff; color: #3979d9; font-size: 10px; font-weight: 800; }
        .group-title { flex: 1; }
        .group-title h3 { margin: 0; color: #34445f; font-size: 12px; }
        .group-title p { margin: 4px 0 0; color: #9aa5b6; font-size: 10px; }
        .group-counter { padding: 5px 9px; border-radius: 20px; background: #f2f5f9; color: #7d8ba0; font-size: 10px; font-weight: 700; }

        .permission-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; padding-left: 46px; }
        .permission-item { display: flex; align-items: center; gap: 11px; min-width: 0; padding: 12px 13px; border: 1px solid #e9edf3; border-radius: 10px; background: white; cursor: pointer; transition: .18s; }
        .permission-item:hover { border-color: #c9dafa; background: #f9fbff; }
        .permission-checked { border-color: #c8dcfb; background: #f3f7ff; }
        .permission-locked { cursor: not-allowed; opacity: .85; }
        .permission-item input { position: absolute; width: 1px; height: 1px; opacity: 0; }
        .custom-check { width: 19px; height: 19px; min-width: 19px; display: grid; place-items: center; border: 1.5px solid #cbd5e1; border-radius: 5px; color: white; font-size: 12px; font-weight: 800; }
        .permission-checked .custom-check { border-color: #3479dc; background: #3479dc; }
        .permission-text { flex: 1; min-width: 0; }
        .permission-text strong { display: block; overflow: hidden; color: #35445e; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
        .permission-text code { display: block; overflow: hidden; margin-top: 4px; color: #98a4b5; font-size: 9px; text-overflow: ellipsis; white-space: nowrap; }
        .locked-label { padding: 4px 6px; border-radius: 5px; background: #eee9ff; color: #7657c6; font-size: 8px; font-weight: 800; }

        .permission-footer { display: flex; justify-content: space-between; align-items: center; gap: 15px; padding: 17px 24px; border-top: 1px solid #edf0f5; background: #fafbfd; }
        .permission-footer strong { color: #43516a; font-size: 11px; }
        .permission-footer p { margin: 5px 0 0; color: #9aa5b5; font-size: 10px; }
        .save-button { padding: 11px 17px; border: 0; border-radius: 9px; background: linear-gradient(110deg, #286dd5, #4289ed); color: white; font-size: 11px; font-weight: 700; cursor: pointer; box-shadow: 0 5px 12px #347ce233; transition: .2s; }
        .save-button:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 7px 16px #347ce244; }
        .save-button:disabled { cursor: not-allowed; opacity: .45; box-shadow: none; }

        .page-footer { display: flex; justify-content: space-between; gap: 10px; margin-top: 22px; color: #a0aabc; font-size: 9px; }

        @media (max-width: 1100px) {
          .sidebar { width: 215px; min-width: 215px; }
          .page-content { padding: 25px 22px; }
          .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }

        @media (max-width: 760px) {
          .dashboard-layout { display: block; }
          .sidebar { width: 100%; min-width: 0; min-height: auto; padding: 14px; }
          .brand { padding: 0 5px 14px; }
          .nav-label, .sidebar-bottom { display: none; }
          .side-nav { flex-direction: row; overflow-x: auto; }
          .nav-item { flex: 0 0 auto; padding: 10px; font-size: 11px; }
          .nav-icon { display: none; }
          .topbar { padding: 13px 17px; }
          .admin-profile > div:last-child { display: none; }
          .page-content { padding: 22px 15px; }
          .page-heading h1 { font-size: 23px; }
          .stats-grid { gap: 9px; }
          .stat-card { min-height: 115px; padding: 13px; }
          .stat-card > strong { font-size: 22px; }
          .role-grid { grid-template-columns: 1fr; }
          .permission-header { align-items: flex-start; flex-direction: column; }
          .permission-counter { width: 100%; }
          .permission-body { padding: 8px 15px 18px; }
          .permission-grid { grid-template-columns: 1fr; padding-left: 0; }
          .permission-footer { align-items: stretch; flex-direction: column; padding: 16px; }
          .save-button { width: 100%; }
          .page-footer { flex-direction: column; }
        }
      `}</style>
    </main>
  );
}
