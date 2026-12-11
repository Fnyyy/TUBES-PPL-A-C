
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, type CounselorAccount } from '@/lib/api';

type AccountForm = {
  name: string;
  email: string;
  password: string;
  account_type: 'counselor' | 'partner_staff';
  institution: string;
  license_number: string;
  availability: string;
};

const emptyForm: AccountForm = {
  name: '',
  email: '',
  password: '',
  account_type: 'counselor',
  institution: '',
  license_number: '',
  availability: '',
};

export default function AccountsPage() {
  const router = useRouter();

  const [accounts, setAccounts] = useState<CounselorAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AccountForm>(emptyForm);

  async function loadAccounts() {
    setLoading(true);
    setError('');

    try {
      const result = await api.getCounselors();
      setAccounts(result.data);
    } catch (err) {
      const message = err as { data?: { message?: string } };
      setError(message.data?.message || 'Gagal mengambil data akun.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('youtheal_token');

    if (!token) {
      router.push('/login');
      return;
    }

    loadAccounts();
  }, [router]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function openEditForm(account: CounselorAccount) {
    setEditingId(account.id);
    setForm({
      name: account.user.name,
      email: account.user.email,
      password: '',
      account_type: account.account_type,
      institution: account.institution,
      license_number: account.license_number || '',
      availability: (account.availability || []).join('\n'),
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function updateField(field: keyof AccountForm, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function getAvailability(): string[] {
    return form.availability
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const availability = getAvailability();

    try {
      if (editingId !== null) {
        const payload: {
          name: string;
          email: string;
          account_type: 'counselor' | 'partner_staff';
          institution: string;
          license_number: string;
          availability: string[];
          password?: string;
        } = {
          name: form.name,
          email: form.email,
          account_type: form.account_type,
          institution: form.institution,
          license_number: form.license_number,
          availability,
        };

        if (form.password.trim()) {
          payload.password = form.password;
        }

        await api.updateCounselor(editingId, payload);
        setSuccess('Data akun berhasil diperbarui.');
      } else {
        await api.createCounselor({
          name: form.name,
          email: form.email,
          password: form.password,
          account_type: form.account_type,
          institution: form.institution,
          license_number: form.license_number,
          availability,
        });
        setSuccess('Akun baru berhasil ditambahkan.');
      }

      closeForm();
      await loadAccounts();
      setSuccess(
        editingId !== null
          ? 'Data akun berhasil diperbarui.'
          : 'Akun baru berhasil ditambahkan.'
      );
    } catch (err) {
      const message = err as { data?: { message?: string; errors?: Record<string, string[]> } };
      const validationMessage = message.data?.errors
        ? Object.values(message.data.errors).flat().join(' ')
        : '';

      setError(
        validationMessage ||
        message.data?.message ||
        'Terjadi kesalahan saat menyimpan akun.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(account: CounselorAccount) {
    const confirmed = window.confirm(
      `Nonaktifkan akun ${account.user.name}? Akun tidak akan dihapus permanen.`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await api.deactivateCounselor(account.id);
      setSuccess(`Akun ${account.user.name} berhasil dinonaktifkan.`);
      await loadAccounts();
    } catch (err) {
      const message = err as { data?: { message?: string } };
      setError(message.data?.message || 'Gagal menonaktifkan akun.');
    }
  }

  const filteredAccounts = accounts.filter((account) => {
    const searchText = [
      account.user.name,
      account.user.email,
      account.institution,
      account.license_number || '',
    ].join(' ').toLowerCase();

    const matchesKeyword = searchText.includes(keyword.toLowerCase());
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && account.is_active) ||
      (filter === 'inactive' && !account.is_active);

    return matchesKeyword && matchesFilter;
  });

  const activeCount = accounts.filter((account) => account.is_active).length;
  const inactiveCount = accounts.length - activeCount;

  const styles = {
    page: {
      minHeight: '100vh',
      background: '#f8fafc',
      padding: '32px',
      color: '#172033',
    } as const,
    card: {
      background: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '14px',
      padding: '20px',
    } as const,
    button: {
      border: 'none',
      borderRadius: '8px',
      padding: '10px 15px',
      cursor: 'pointer',
      fontWeight: 600,
      fontSize: '14px',
    } as const,
    input: {
      width: '100%',
      padding: '11px 12px',
      border: '1px solid #cbd5e1',
      borderRadius: '8px',
      marginTop: '6px',
      fontSize: '14px',
      boxSizing: 'border-box' as const,
      background: '#ffffff',
      color: '#172033',
    },
    label: {
      display: 'block',
      fontSize: '14px',
      fontWeight: 600,
      marginTop: '15px',
      color: '#334155',
    } as const,
  };

  return (
    <main style={styles.page}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <button
          onClick={() => router.push('/dashboard')}
          style={{
            ...styles.button,
            background: '#e2e8f0',
            color: '#334155',
            marginBottom: '20px',
          }}
        >
          ← Kembali ke Dashboard
        </button>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div>
            <p style={{ color: '#64748b', margin: '0 0 6px', fontSize: '14px' }}>
              YouthHeal / Manajemen
            </p>
            <h1 style={{ fontSize: '28px', margin: 0, fontWeight: 750 }}>
              Manajemen Akun
            </h1>
            <p style={{ color: '#64748b', marginTop: '8px' }}>
              Kelola akun konselor dan staf mitra YouthHeal.
            </p>
          </div>

          <button
            onClick={openCreateForm}
            style={{
              ...styles.button,
              background: '#2563eb',
              color: '#ffffff',
            }}
          >
            + Tambah Akun
          </button>
        </div>

        {error && (
          <div style={{
            background: '#fef2f2',
            color: '#b91c1c',
            padding: '13px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{
            background: '#f0fdf4',
            color: '#15803d',
            padding: '13px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
          }}>
            {success}
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}>
          <div style={styles.card}>
            <p style={{ color: '#64748b', margin: 0 }}>Total Akun</p>
            <h2 style={{ fontSize: '30px', margin: '8px 0 0' }}>{accounts.length}</h2>
          </div>
          <div style={styles.card}>
            <p style={{ color: '#64748b', margin: 0 }}>Akun Aktif</p>
            <h2 style={{ fontSize: '30px', color: '#16a34a', margin: '8px 0 0' }}>
              {activeCount}
            </h2>
          </div>
          <div style={styles.card}>
            <p style={{ color: '#64748b', margin: 0 }}>Akun Nonaktif</p>
            <h2 style={{ fontSize: '30px', color: '#dc2626', margin: '8px 0 0' }}>
              {inactiveCount}
            </h2>
          </div>
        </div>

        <section style={styles.card}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '20px',
          }}>
            <div>
              <h2 style={{ fontSize: '19px', margin: 0 }}>Daftar Akun</h2>
              <p style={{ color: '#64748b', fontSize: '13px', marginBottom: 0 }}>
                Data akun yang tersimpan di sistem.
              </p>
            </div>

            <button
              onClick={loadAccounts}
              style={{
                ...styles.button,
                background: '#eff6ff',
                color: '#1d4ed8',
              }}
            >
              ↻ Refresh
            </button>
          </div>

          <div style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '18px',
          }}>
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Cari nama, email, institusi..."
              style={{ ...styles.input, flex: '1 1 250px', marginTop: 0 }}
            />

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              style={{ ...styles.input, width: 'auto', minWidth: '160px', marginTop: 0 }}
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {loading ? (
            <p style={{ color: '#64748b' }}>Memuat data akun...</p>
          ) : filteredAccounts.length === 0 ? (
            <div style={{
              padding: '35px 15px',
              textAlign: 'center',
              color: '#64748b',
            }}>
              Belum ada akun yang sesuai dengan pencarian.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '14px',
                minWidth: '750px',
              }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    {['Nama Akun', 'Jenis Akun', 'Institusi', 'Nomor Lisensi/NIP', 'Status', 'Aksi'].map((heading) => (
                      <th key={heading} style={{
                        padding: '13px 12px',
                        borderBottom: '1px solid #e2e8f0',
                        color: '#475569',
                      }}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((account) => (
                    <tr key={account.id}>
                      <td style={{ padding: '14px 12px', borderBottom: '1px solid #e2e8f0' }}>
                        <strong>{account.user.name}</strong>
                        <div style={{ color: '#64748b', fontSize: '12px', marginTop: '4px' }}>
                          {account.user.email}
                        </div>
                      </td>
                      <td style={{ padding: '14px 12px', borderBottom: '1px solid #e2e8f0' }}>
                        {account.account_type === 'counselor' ? 'Konselor' : 'Staf Mitra'}
                      </td>
                      <td style={{ padding: '14px 12px', borderBottom: '1px solid #e2e8f0' }}>
                        {account.institution}
                      </td>
                      <td style={{ padding: '14px 12px', borderBottom: '1px solid #e2e8f0' }}>
                        {account.license_number || '-'}
                      </td>
                      <td style={{ padding: '14px 12px', borderBottom: '1px solid #e2e8f0' }}>
                        <span style={{
                          background: account.is_active ? '#dcfce7' : '#fee2e2',
                          color: account.is_active ? '#166534' : '#991b1b',
                          padding: '5px 9px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}>
                          {account.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 12px', borderBottom: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', gap: '7px' }}>
                          <button
                            onClick={() => openEditForm(account)}
                            style={{
                              ...styles.button,
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              padding: '7px 10px',
                            }}
                          >
                            Edit
                          </button>
                          {account.is_active && (
                            <button
                              onClick={() => handleDeactivate(account)}
                              style={{
                                ...styles.button,
                                background: '#fef2f2',
                                color: '#b91c1c',
                                padding: '7px 10px',
                              }}
                            >
                              Nonaktifkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showForm && (
          <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto',
          }}>
            <div style={{
              background: '#ffffff',
              color: '#172033',
              borderRadius: '14px',
              padding: '25px',
              width: '100%',
              maxWidth: '580px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <h2 style={{ margin: 0, fontSize: '21px' }}>
                  {editingId !== null ? 'Edit Akun' : 'Tambah Akun Baru'}
                </h2>
                <button
                  onClick={closeForm}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontSize: '24px',
                    cursor: 'pointer',
                    color: '#64748b',
                  }}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <label style={styles.label}>Nama Lengkap</label>
                <input
                  required
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  style={styles.input}
                  placeholder="Masukkan nama lengkap"
                />

                <label style={styles.label}>Email</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  style={styles.input}
                  placeholder="nama@email.com"
                />

                <label style={styles.label}>
                  Password {editingId !== null ? '(Kosongkan jika tidak diubah)' : ''}
                </label>
                <input
                  required={editingId === null}
                  minLength={8}
                  type="password"
                  value={form.password}
                  onChange={(event) => updateField('password', event.target.value)}
                  style={styles.input}
                  placeholder={editingId !== null ? 'Opsional, minimal 8 karakter' : 'Minimal 8 karakter'}
                />

                <label style={styles.label}>Jenis Akun</label>
                <select
                  value={form.account_type}
                  onChange={(event) => updateField('account_type', event.target.value)}
                  style={styles.input}
                >
                  <option value="counselor">Konselor</option>
                  <option value="partner_staff">Staf Mitra</option>
                </select>

                <label style={styles.label}>Institusi</label>
                <input
                  required
                  value={form.institution}
                  onChange={(event) => updateField('institution', event.target.value)}
                  style={styles.input}
                  placeholder="Nama sekolah atau institusi"
                />

                <label style={styles.label}>Nomor Lisensi / NIP</label>
                <input
                  value={form.license_number}
                  onChange={(event) => updateField('license_number', event.target.value)}
                  style={styles.input}
                  placeholder="Masukkan nomor lisensi atau NIP"
                />

                <label style={styles.label}>Jadwal Ketersediaan</label>
                <textarea
                  rows={4}
                  value={form.availability}
                  onChange={(event) => updateField('availability', event.target.value)}
                  style={{ ...styles.input, resize: 'vertical' }}
                  placeholder={'Satu jadwal per baris, contoh:\nSenin 09:00-12:00\nRabu 13:00-15:00'}
                />
                <p style={{ color: '#64748b', fontSize: '12px', marginTop: '5px' }}>
                  Masukkan satu jadwal pada setiap baris.
                </p>

                {error && (
                  <p style={{ color: '#b91c1c', fontSize: '13px' }}>{error}</p>
                )}

                <div style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  marginTop: '22px',
                }}>
                  <button
                    type="button"
                    onClick={closeForm}
                    style={{
                      ...styles.button,
                      background: '#e2e8f0',
                      color: '#334155',
                    }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      ...styles.button,
                      background: saving ? '#94a3b8' : '#2563eb',
                      color: '#ffffff',
                    }}
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Akun'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}