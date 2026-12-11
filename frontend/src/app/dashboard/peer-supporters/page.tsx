
'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, type PeerSupporter } from '@/lib/api';

type SupporterForm = {
  name: string;
  email: string;
  phone: string;
  institution: string;
  motivation: string;
  code_of_conduct_accepted: boolean;
};

const emptyForm: SupporterForm = {
  name: '',
  email: '',
  phone: '',
  institution: '',
  motivation: '',
  code_of_conduct_accepted: false,
};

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
    fontSize: '13px',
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
  } as const,
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: 600,
    marginTop: '15px',
    color: '#334155',
  } as const,
};

export default function PeerSupportersPage() {
  const router = useRouter();

  const [supporters, setSupporters] = useState<PeerSupporter[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [keyword, setKeyword] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selected, setSelected] = useState<PeerSupporter | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<SupporterForm>(emptyForm);

  const getErrorMessage = (err: unknown) => {
    const message = err as {
      data?: {
        message?: string;
        errors?: Record<string, string[]>;
      };
    };

    if (message.data?.errors) {
      return Object.values(message.data.errors).flat().join(' ');
    }

    return message.data?.message || 'Terjadi kesalahan pada server.';
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await api.getPeerSupporters({
        page: String(page),
        search: keyword || undefined,
        verification_status:
          verificationFilter === 'all' ? undefined : verificationFilter,
        is_active:
          activeFilter === 'all'
            ? undefined
            : activeFilter === 'active'
              ? '1'
              : '0',
      });

      setSupporters(result.data.data);
      setLastPage(result.data.last_page);
      setTotal(result.data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, keyword, verificationFilter, activeFilter]);

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) {
      router.push('/login');
      return;
    }

    loadData();
  }, [router, loadData]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function openEditForm(supporter: PeerSupporter) {
    setEditingId(supporter.id);
    setForm({
      name: supporter.name,
      email: supporter.email,
      phone: supporter.phone,
      institution: supporter.institution,
      motivation: supporter.motivation,
      code_of_conduct_accepted: supporter.code_of_conduct_accepted,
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

  function updateField(
    field: keyof SupporterForm,
    value: string | boolean
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingId !== null) {
        await api.updatePeerSupporter(editingId, {
          name: form.name,
          email: form.email,
          phone: form.phone,
          institution: form.institution,
          motivation: form.motivation,
        });

        setSuccess('Profil Peer Supporter berhasil diperbarui.');
      } else {
        await api.createPeerSupporter(form);
        setSuccess('Pendaftar Peer Supporter berhasil ditambahkan.');
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function openDetail(supporter: PeerSupporter) {
    setError('');

    try {
      const result = await api.getPeerSupporter(supporter.id);
      setSelected(result.data);
      setShowDetail(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function changeVerification(
    supporter: PeerSupporter,
    status: 'pending' | 'verified' | 'rejected'
  ) {
    if (supporter.verification_status === status) return;

    const labels = {
      pending: 'menunggu verifikasi',
      verified: 'terverifikasi',
      rejected: 'ditolak',
    };

    if (!window.confirm(
      `Ubah status ${supporter.name} menjadi ${labels[status]}?`
    )) return;

    setError('');
    setSuccess('');

    try {
      await api.updatePeerSupporterStatus(supporter.id, {
        verification_status: status,
      });

      setSuccess(`Status verifikasi ${supporter.name} berhasil diperbarui.`);
      await loadData();

      if (selected?.id === supporter.id) {
        setSelected({
          ...selected,
          verification_status: status,
        });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function toggleActive(supporter: PeerSupporter) {
    const nextStatus = !supporter.is_active;

    if (!window.confirm(
      `${nextStatus ? 'Aktifkan' : 'Nonaktifkan'} Peer Supporter ${supporter.name}?`
    )) return;

    setError('');
    setSuccess('');

    try {
      await api.updatePeerSupporterStatus(supporter.id, {
        is_active: nextStatus,
      });

      setSuccess(
        `Status keaktifan ${supporter.name} berhasil diperbarui.`
      );

      await loadData();

      if (selected?.id === supporter.id) {
        setSelected({
          ...selected,
          is_active: nextStatus,
        });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleDelete(supporter: PeerSupporter) {
    const confirmed = window.confirm(
      `Hapus data ${supporter.name}? Data yang dihapus tidak dapat dikembalikan.`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await api.deletePeerSupporter(supporter.id);

      setSuccess(`Data ${supporter.name} berhasil dihapus.`);

      if (showDetail) {
        setShowDetail(false);
        setSelected(null);
      }

      if (supporters.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await loadData();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function statusBadge(status: string) {
    const config = {
      verified: {
        label: 'Terverifikasi',
        background: '#dcfce7',
        color: '#166534',
      },
      rejected: {
        label: 'Ditolak',
        background: '#fee2e2',
        color: '#991b1b',
      },
      pending: {
        label: 'Menunggu',
        background: '#fef3c7',
        color: '#92400e',
      },
    };

    const item =
      config[status as keyof typeof config] || config.pending;

    return (
      <span style={{
        background: item.background,
        color: item.color,
        padding: '5px 10px',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}>
        {item.label}
      </span>
    );
  }

  const verifiedCount = supporters.filter(
    (item) => item.verification_status === 'verified'
  ).length;

  const pendingCount = supporters.filter(
    (item) => item.verification_status === 'pending'
  ).length;

  const activeCount = supporters.filter(
    (item) => item.is_active
  ).length;

  return (
    <main style={styles.page}>
      <div style={{ maxWidth: '1250px', margin: '0 auto' }}>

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

        {/* HEADER */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}>
          <div>
            <p style={{
              color: '#64748b',
              margin: '0 0 6px',
              fontSize: '14px',
            }}>
              YouthHeal / Manajemen
            </p>

            <h1 style={{
              fontSize: '28px',
              margin: 0,
              fontWeight: 750,
            }}>
              Program Duta / Peer Supporter
            </h1>

            <p style={{
              color: '#64748b',
              marginTop: '8px',
            }}>
              Kelola pendaftaran, profil, verifikasi, dan keaktifan relawan.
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
            + Tambah Peer Supporter
          </button>
        </div>

        {/* NOTIFICATION */}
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

        {/* STATISTICS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}>
          <div style={styles.card}>
            <p style={{ color: '#64748b', margin: 0 }}>
              Total Pendaftar
            </p>
            <h2 style={{ fontSize: '30px', margin: '8px 0 0' }}>
              {total}
            </h2>
          </div>

          <div style={styles.card}>
            <p style={{ color: '#64748b', margin: 0 }}>
              Terverifikasi
            </p>
            <h2 style={{
              fontSize: '30px',
              color: '#16a34a',
              margin: '8px 0 0',
            }}>
              {verifiedCount}
            </h2>
          </div>

          <div style={styles.card}>
            <p style={{ color: '#64748b', margin: 0 }}>
              Menunggu Verifikasi
            </p>
            <h2 style={{
              fontSize: '30px',
              color: '#d97706',
              margin: '8px 0 0',
            }}>
              {pendingCount}
            </h2>
          </div>

          <div style={styles.card}>
            <p style={{ color: '#64748b', margin: 0 }}>
              Aktif
            </p>
            <h2 style={{
              fontSize: '30px',
              color: '#2563eb',
              margin: '8px 0 0',
            }}>
              {activeCount}
            </h2>
          </div>
        </div>

        {/* TABLE */}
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
              <h2 style={{ fontSize: '19px', margin: 0 }}>
                Daftar Peer Supporter
              </h2>
              <p style={{
                color: '#64748b',
                fontSize: '13px',
                marginBottom: 0,
              }}>
                Data relawan yang terdaftar di sistem YouthHeal.
              </p>
            </div>

            <button
              onClick={loadData}
              style={{
                ...styles.button,
                background: '#eff6ff',
                color: '#1d4ed8',
              }}
            >
              ↻ Refresh
            </button>
          </div>

          {/* FILTER */}
          <div style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '18px',
          }}>
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, email, institusi..."
              style={{
                ...styles.input,
                flex: '1 1 250px',
                marginTop: 0,
              }}
            />

            <select
              value={verificationFilter}
              onChange={(event) => {
                setVerificationFilter(event.target.value);
                setPage(1);
              }}
              style={{
                ...styles.input,
                width: 'auto',
                minWidth: '170px',
                marginTop: 0,
              }}
            >
              <option value="all">Semua Verifikasi</option>
              <option value="pending">Menunggu</option>
              <option value="verified">Terverifikasi</option>
              <option value="rejected">Ditolak</option>
            </select>

            <select
              value={activeFilter}
              onChange={(event) => {
                setActiveFilter(event.target.value);
                setPage(1);
              }}
              style={{
                ...styles.input,
                width: 'auto',
                minWidth: '140px',
                marginTop: 0,
              }}
            >
              <option value="all">Semua Keaktifan</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {loading ? (
            <p style={{ color: '#64748b' }}>
              Memuat data Peer Supporter...
            </p>
          ) : supporters.length === 0 ? (
            <div style={{
              padding: '35px 15px',
              textAlign: 'center',
              color: '#64748b',
            }}>
              <div style={{ fontSize: '35px', marginBottom: '10px' }}>
                👥
              </div>
              <strong>Belum ada data Peer Supporter</strong>
              <p style={{ fontSize: '13px' }}>
                Tambahkan pendaftar baru atau ubah filter pencarian.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
                minWidth: '1050px',
              }}>
                <thead>
                  <tr style={{
                    background: '#f8fafc',
                    textAlign: 'left',
                  }}>
                    {[
                      'Nama Pendaftar',
                      'Institusi',
                      'Nomor HP',
                      'Verifikasi',
                      'Keaktifan',
                      'Aksi',
                    ].map((heading) => (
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
                  {supporters.map((supporter) => (
                    <tr key={supporter.id}>
                      <td style={{
                        padding: '14px 12px',
                        borderBottom: '1px solid #e2e8f0',
                      }}>
                        <strong>{supporter.name}</strong>
                        <div style={{
                          color: '#64748b',
                          fontSize: '12px',
                          marginTop: '4px',
                        }}>
                          {supporter.email}
                        </div>
                      </td>

                      <td style={{
                        padding: '14px 12px',
                        borderBottom: '1px solid #e2e8f0',
                      }}>
                        {supporter.institution}
                      </td>

                      <td style={{
                        padding: '14px 12px',
                        borderBottom: '1px solid #e2e8f0',
                      }}>
                        {supporter.phone}
                      </td>

                      <td style={{
                        padding: '14px 12px',
                        borderBottom: '1px solid #e2e8f0',
                      }}>
                        {statusBadge(supporter.verification_status)}
                      </td>

                      <td style={{
                        padding: '14px 12px',
                        borderBottom: '1px solid #e2e8f0',
                      }}>
                        <span style={{
                          background: supporter.is_active
                            ? '#dcfce7'
                            : '#fee2e2',
                          color: supporter.is_active
                            ? '#166534'
                            : '#991b1b',
                          padding: '5px 9px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}>
                          {supporter.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>

                      <td style={{
                        padding: '14px 12px',
                        borderBottom: '1px solid #e2e8f0',
                      }}>
                        <div style={{
                          display: 'flex',
                          gap: '6px',
                          flexWrap: 'wrap',
                        }}>
                          <button
                            onClick={() => openDetail(supporter)}
                            style={{
                              ...styles.button,
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '7px 9px',
                            }}
                          >
                            Detail
                          </button>

                          <button
                            onClick={() => openEditForm(supporter)}
                            style={{
                              ...styles.button,
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              padding: '7px 9px',
                            }}
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(supporter)}
                            style={{
                              ...styles.button,
                              background: '#fef2f2',
                              color: '#b91c1c',
                              padding: '7px 9px',
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PAGINATION */}
          {!loading && supporters.length > 0 && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginTop: '20px',
            }}>
              <span style={{
                color: '#64748b',
                fontSize: '13px',
              }}>
                Halaman {page} dari {lastPage} · Total {total} pendaftar
              </span>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((previous) => previous - 1)}
                  style={{
                    ...styles.button,
                    background: page <= 1 ? '#f1f5f9' : '#eff6ff',
                    color: page <= 1 ? '#94a3b8' : '#1d4ed8',
                    cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  }}
                >
                  ← Sebelumnya
                </button>

                <button
                  disabled={page >= lastPage}
                  onClick={() => setPage((previous) => previous + 1)}
                  style={{
                    ...styles.button,
                    background: page >= lastPage ? '#f1f5f9' : '#eff6ff',
                    color: page >= lastPage ? '#94a3b8' : '#1d4ed8',
                    cursor: page >= lastPage ? 'not-allowed' : 'pointer',
                  }}
                >
                  Berikutnya →
                </button>
              </div>
            </div>
          )}
        </section>

        {/* FORM MODAL */}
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
              maxWidth: '600px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <h2 style={{ margin: 0, fontSize: '21px' }}>
                  {editingId !== null
                    ? 'Edit Peer Supporter'
                    : 'Tambah Peer Supporter'}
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
                  onChange={(event) =>
                    updateField('name', event.target.value)
                  }
                  style={styles.input}
                  placeholder="Masukkan nama lengkap"
                />

                <label style={styles.label}>Email</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    updateField('email', event.target.value)
                  }
                  style={styles.input}
                  placeholder="nama@email.com"
                />

                <label style={styles.label}>Nomor HP</label>
                <input
                  required
                  value={form.phone}
                  onChange={(event) =>
                    updateField('phone', event.target.value)
                  }
                  style={styles.input}
                  placeholder="08xxxxxxxxxx"
                />

                <label style={styles.label}>Institusi</label>
                <input
                  required
                  value={form.institution}
                  onChange={(event) =>
                    updateField('institution', event.target.value)
                  }
                  style={styles.input}
                  placeholder="Nama sekolah atau universitas"
                />

                <label style={styles.label}>Motivasi Menjadi Duta</label>
                <textarea
                  required
                  rows={4}
                  value={form.motivation}
                  onChange={(event) =>
                    updateField('motivation', event.target.value)
                  }
                  style={{
                    ...styles.input,
                    resize: 'vertical',
                  }}
                  placeholder="Ceritakan motivasi menjadi Peer Supporter..."
                />

                {editingId === null && (
                  <label style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    marginTop: '18px',
                    fontSize: '13px',
                    color: '#334155',
                  }}>
                    <input
                      type="checkbox"
                      required
                      checked={form.code_of_conduct_accepted}
                      onChange={(event) =>
                        updateField(
                          'code_of_conduct_accepted',
                          event.target.checked
                        )
                      }
                      style={{ marginTop: '3px' }}
                    />
                    <span>
                      Saya menyetujui kode etik dan ketentuan menjadi
                      relawan Peer Supporter YouthHeal.
                    </span>
                  </label>
                )}

                {error && (
                  <p style={{
                    color: '#b91c1c',
                    fontSize: '13px',
                    marginTop: '12px',
                  }}>
                    {error}
                  </p>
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
                    {saving ? 'Menyimpan...' : 'Simpan Data'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DETAIL MODAL */}
        {showDetail && selected && (
          <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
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
                  Detail Peer Supporter
                </h2>

                <button
                  onClick={() => setShowDetail(false)}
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

              <div style={{
                background: '#f8fafc',
                padding: '18px',
                borderRadius: '10px',
                marginTop: '20px',
              }}>
                {[
                  ['Nama Lengkap', selected.name],
                  ['Email', selected.email],
                  ['Nomor HP', selected.phone],
                  ['Institusi', selected.institution],
                  ['Tanggal Pendaftaran',
                    new Date(selected.created_at).toLocaleString('id-ID')],
                ].map(([label, value]) => (
                  <div key={label} style={{ marginBottom: '15px' }}>
                    <p style={{
                      color: '#64748b',
                      fontSize: '12px',
                      margin: '0 0 4px',
                    }}>
                      {label}
                    </p>
                    <strong style={{ fontSize: '14px' }}>
                      {value}
                    </strong>
                  </div>
                ))}

                <div style={{ marginBottom: '15px' }}>
                  <p style={{
                    color: '#64748b',
                    fontSize: '12px',
                    margin: '0 0 4px',
                  }}>
                    Motivasi
                  </p>
                  <p style={{
                    fontSize: '14px',
                    lineHeight: 1.6,
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                  }}>
                    {selected.motivation}
                  </p>
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <p style={{
                    color: '#64748b',
                    fontSize: '12px',
                    margin: '0 0 6px',
                  }}>
                    Persetujuan Kode Etik
                  </p>
                  {selected.code_of_conduct_accepted
                    ? statusBadge('verified')
                    : statusBadge('rejected')}
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <p style={{
                    color: '#64748b',
                    fontSize: '12px',
                    margin: '0 0 6px',
                  }}>
                    Status Verifikasi
                  </p>
                  {statusBadge(selected.verification_status)}
                </div>

                <div>
                  <p style={{
                    color: '#64748b',
                    fontSize: '12px',
                    margin: '0 0 6px',
                  }}>
                    Status Keaktifan
                  </p>
                  <strong style={{
                    color: selected.is_active ? '#16a34a' : '#dc2626',
                  }}>
                    {selected.is_active ? 'Aktif' : 'Nonaktif'}
                  </strong>
                </div>
              </div>

              <label style={styles.label}>Ubah Status Verifikasi</label>
              <select
                value={selected.verification_status}
                onChange={(event) =>
                  changeVerification(
                    selected,
                    event.target.value as 'pending' | 'verified' | 'rejected'
                  )
                }
                style={styles.input}
              >
                <option value="pending">Menunggu Verifikasi</option>
                <option value="verified">Terverifikasi</option>
                <option value="rejected">Ditolak</option>
              </select>

              <div style={{
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '20px',
              }}>
                <button
                  onClick={() => {
                    setShowDetail(false);
                    openEditForm(selected);
                  }}
                  style={{
                    ...styles.button,
                    background: '#eff6ff',
                    color: '#1d4ed8',
                  }}
                >
                  Edit Profil
                </button>

                <button
                  onClick={() => toggleActive(selected)}
                  style={{
                    ...styles.button,
                    background: selected.is_active ? '#fef3c7' : '#dcfce7',
                    color: selected.is_active ? '#92400e' : '#166534',
                  }}
                >
                  {selected.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>

                <button
                  onClick={() => handleDelete(selected)}
                  style={{
                    ...styles.button,
                    background: '#fee2e2',
                    color: '#991b1b',
                  }}
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
