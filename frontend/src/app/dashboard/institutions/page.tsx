'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  api,
  extractApiError,
  type InstitutionType,
  type ManagedInstitution,
} from '@/lib/api';

type InstitutionForm = {
  name: string;
  code: string;
  institution_type: InstitutionType;
  address: string;
};

type FormErrors = Partial<Record<keyof InstitutionForm, string>>;

const emptyForm: InstitutionForm = {
  name: '',
  code: '',
  institution_type: 'school',
  address: '',
};

const TYPE_LABELS: Record<InstitutionType, string> = {
  school: 'Sekolah',
  university: 'Perguruan Tinggi',
  other: 'Lainnya',
};

const FORBIDDEN_MESSAGE =
  'Anda tidak memiliki izin untuk mengelola institusi mitra. Fitur ini hanya untuk Super Admin.';

function isStatus(err: unknown, status: number): boolean {
  return (err as { status?: number })?.status === status;
}

function validateInstitutionForm(form: InstitutionForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.name.trim()) errors.name = 'Nama institusi wajib diisi.';
  else if (form.name.trim().length > 255) errors.name = 'Nama maksimal 255 karakter.';

  const code = form.code.trim();
  if (!code) errors.code = 'Kode institusi wajib diisi.';
  else if (code.length > 50) errors.code = 'Kode maksimal 50 karakter.';

  if (!(form.institution_type in TYPE_LABELS)) errors.institution_type = 'Tipe institusi tidak valid.';
  if (form.address.length > 255) errors.address = 'Alamat maksimal 255 karakter.';
  return errors;
}

export default function InstitutionsPage() {
  const router = useRouter();

  const [institutions, setInstitutions] = useState<ManagedInstitution[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<InstitutionForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<ManagedInstitution | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  // Debounce pencarian agar tidak memanggil API di setiap ketukan tombol.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleAuthFailure = useCallback(
    (err: unknown): boolean => {
      if (isStatus(err, 401)) {
        localStorage.removeItem('youtheal_token');
        localStorage.removeItem('youtheal_user');
        router.push('/login');
        return true;
      }
      if (isStatus(err, 403)) {
        setForbidden(true);
        return true;
      }
      return false;
    },
    [router],
  );

  const loadInstitutions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.getManagedInstitutions({ search: search || undefined });
      setInstitutions(result.data);
      setForbidden(false);
    } catch (err) {
      if (!handleAuthFailure(err)) setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, handleAuthFailure]);

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) {
      router.push('/login');
      return;
    }
    loadInstitutions();
  }, [router, loadInstitutions]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFieldErrors({});
    setFormError('');
    setSuccess('');
    setShowForm(true);
  }

  function openEditForm(item: ManagedInstitution) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      code: item.code,
      institution_type: item.institution_type,
      address: item.address || '',
    });
    setFieldErrors({});
    setFormError('');
    setSuccess('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFieldErrors({});
    setFormError('');
  }

  function updateField<K extends keyof InstitutionForm>(field: K, value: InstitutionForm[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');

    const errors = validateInstitutionForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      institution_type: form.institution_type,
      address: form.address.trim() || null,
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        await api.updateInstitution(editingId, payload);
        setSuccess(`Institusi ${payload.name} berhasil diperbarui.`);
      } else {
        await api.createInstitution(payload);
        setSuccess(`Institusi ${payload.name} berhasil ditambahkan.`);
      }
      closeForm();
      await loadInstitutions();
    } catch (err) {
      if (isStatus(err, 401) || isStatus(err, 403)) {
        closeForm();
        handleAuthFailure(err);
      } else {
        setFormError(extractApiError(err));
      }
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeactivate() {
    if (!confirmTarget) return;
    setDeactivating(true);
    setError('');
    try {
      await api.deactivateInstitution(confirmTarget.id);
      setSuccess(`Institusi ${confirmTarget.name} dinonaktifkan. Data dan laporan lama tetap tersimpan.`);
      setConfirmTarget(null);
      await loadInstitutions();
    } catch (err) {
      setConfirmTarget(null);
      if (!handleAuthFailure(err)) setError(extractApiError(err));
    } finally {
      setDeactivating(false);
    }
  }

  const overlay = {
    position: 'fixed',
    inset: 0,
    zIndex: 50,
    background: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    overflowY: 'auto',
  } as const;

  const cellStyle = { padding: '0.8rem 0.75rem', borderBottom: '1px solid var(--border)' } as const;

  return (
    <div className="container" style={{ padding: '7rem 1.5rem 5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
        <div>
          <Link href="/dashboard" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            ← Kembali ke Dashboard
          </Link>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0.4rem 0 0' }}>Institusi Mitra</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Kelola sekolah dan kampus mitra yang dapat dipilih pelapor.
          </p>
        </div>
        {!forbidden && (
          <button type="button" className="btn btn-primary" onClick={openCreateForm}>
            + Tambah Institusi
          </button>
        )}
      </div>

      {forbidden ? (
        <div className="card" role="alert" style={{ padding: '1.5rem', borderColor: 'var(--danger)' }}>
          <h2 style={{ fontSize: '1.1rem', margin: '0 0 0.4rem', color: 'var(--danger)' }}>Akses ditolak (403)</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>{FORBIDDEN_MESSAGE}</p>
        </div>
      ) : (
        <>
          {error && (
            <div role="alert" style={{ background: 'var(--danger-subtle)', color: 'var(--danger)', padding: '0.8rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>
              {error}
            </div>
          )}
          {success && (
            <div role="status" style={{ background: 'var(--success-subtle)', color: 'var(--success)', padding: '0.8rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>
              {success}
            </div>
          )}

          <div className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <input
                className="form-input"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama atau kode institusi..."
                aria-label="Cari institusi"
                style={{ flex: '1 1 260px' }}
              />
              <button type="button" className="btn btn-secondary" onClick={loadInstitutions}>
                Muat ulang
              </button>
            </div>

            {loading ? (
              <p style={{ color: 'var(--text-muted)' }}>Memuat data institusi...</p>
            ) : institutions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                {search ? 'Tidak ada institusi yang sesuai dengan pencarian.' : 'Belum ada institusi mitra.'}
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', minWidth: '680px' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                      {['Nama', 'Kode', 'Tipe', 'Status', 'Aksi'].map((h) => (
                        <th key={h} style={{ ...cellStyle, fontWeight: 600 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {institutions.map((item) => (
                      <tr key={item.id}>
                        <td style={cellStyle}>
                          <strong>{item.name}</strong>
                          {item.address && (
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{item.address}</div>
                          )}
                        </td>
                        <td style={{ ...cellStyle, fontFamily: 'var(--font-mono)' }}>{item.code}</td>
                        <td style={cellStyle}>{TYPE_LABELS[item.institution_type] ?? item.institution_type}</td>
                        <td style={cellStyle}>
                          <span className={`badge ${item.is_active ? 'badge-resolved' : 'badge-neutral'}`}>
                            {item.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td style={cellStyle}>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                              onClick={() => openEditForm(item)}
                            >
                              Edit
                            </button>
                            {item.is_active && (
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                                onClick={() => setConfirmTarget(item)}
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
          </div>
        </>
      )}

      {showForm && (
        <div style={overlay} role="dialog" aria-modal="true" aria-label={editingId !== null ? 'Edit institusi' : 'Tambah institusi'}>
          <div className="card" style={{ width: '100%', maxWidth: '520px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ margin: '0 0 1rem', fontSize: '1.25rem' }}>
              {editingId !== null ? 'Edit Institusi' : 'Tambah Institusi'}
            </h2>
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="inst-name">Nama</label>
                <input id="inst-name" className="form-input" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Nama sekolah atau kampus" />
                {fieldErrors.name && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', margin: '0.3rem 0 0' }}>{fieldErrors.name}</p>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="inst-code">Kode</label>
                <input id="inst-code" className="form-input" value={form.code} onChange={(e) => updateField('code', e.target.value)} placeholder="Contoh: SMAN1BDG" style={{ textTransform: 'uppercase' }} />
                {fieldErrors.code && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', margin: '0.3rem 0 0' }}>{fieldErrors.code}</p>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="inst-type">Tipe</label>
                <select id="inst-type" className="form-select" value={form.institution_type} onChange={(e) => updateField('institution_type', e.target.value as InstitutionType)}>
                  {Object.entries(TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                {fieldErrors.institution_type && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', margin: '0.3rem 0 0' }}>{fieldErrors.institution_type}</p>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="inst-address">
                  Alamat <span className="form-label-optional">(opsional)</span>
                </label>
                <input id="inst-address" className="form-input" value={form.address} onChange={(e) => updateField('address', e.target.value)} />
                {fieldErrors.address && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', margin: '0.3rem 0 0' }}>{fieldErrors.address}</p>}
              </div>

              {formError && (
                <p role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{formError}</p>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmTarget && (
        <div style={overlay} role="dialog" aria-modal="true" aria-label="Konfirmasi nonaktifkan institusi">
          <div className="card" style={{ width: '100%', maxWidth: '440px', padding: '1.5rem' }}>
            <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.15rem' }}>Nonaktifkan institusi?</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              <strong>{confirmTarget.name}</strong> tidak akan muncul lagi di pilihan pelapor. Data dan laporan lama tetap tersimpan.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmTarget(null)} disabled={deactivating}>Batal</button>
              <button type="button" className="btn btn-danger" onClick={confirmDeactivate} disabled={deactivating}>
                {deactivating ? 'Memproses...' : 'Ya, nonaktifkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
