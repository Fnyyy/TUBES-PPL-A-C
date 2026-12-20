
'use client';

import { useEffect, useState } from 'react';
import { api, SafetyPlanPayload, extractApiError } from '@/lib/api';

const TOKEN_KEY = 'youtheal_safety_plan_token';

const emptyForm: SafetyPlanPayload = {
  warning_signs: '',
  coping_strategies: '',
  trusted_people: '',
  safe_places: '',
};

export default function SafetyPlanPage() {
  const [form, setForm] = useState<SafetyPlanPayload>(emptyForm);
  const [token, setToken] = useState('');
  const [inputToken, setInputToken] = useState('');
  const [hasPlan, setHasPlan] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [newToken, setNewToken] = useState('');

  useEffect(() => {
    const savedToken = sessionStorage.getItem(TOKEN_KEY);
    if (savedToken) {
      setToken(savedToken);
      loadPlan(savedToken);
    }
  }, []);

  const loadPlan = async (accessToken: string) => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await api.getSafetyPlan(accessToken);
      setForm(response.safety_plan);
      setHasPlan(true);
      setEditing(false);
      setToken(accessToken);
      sessionStorage.setItem(TOKEN_KEY, accessToken);
    } catch (err) {
      setError(extractApiError(err));
      setHasPlan(false);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    field: keyof SafetyPlanPayload,
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const response = await api.createSafetyPlan(form);
      setToken(response.access_token);
      setNewToken(response.access_token);
      sessionStorage.setItem(TOKEN_KEY, response.access_token);
      setForm(response.safety_plan);
      setHasPlan(true);
      setEditing(false);
      setMessage('Rencana keamanan pribadi berhasil dibuat.');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const response = await api.updateSafetyPlan(token, form);
      if (response.safety_plan) {
        setForm(response.safety_plan);
      }
      setEditing(false);
      setMessage(response.message || 'Rencana berhasil diperbarui.');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!token) return;

    const confirmed = window.confirm(
      'Yakin ingin menghapus rencana keamanan pribadi ini? Data yang dihapus tidak dapat dikembalikan.',
    );

    if (!confirmed) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const response = await api.deleteSafetyPlan(token);
      sessionStorage.removeItem(TOKEN_KEY);
      setToken('');
      setInputToken('');
      setForm(emptyForm);
      setHasPlan(false);
      setEditing(false);
      setNewToken('');
      setMessage(response.message);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleOpenExisting = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inputToken.trim()) {
      setError('Masukkan kode akses terlebih dahulu.');
      return;
    }
    await loadPlan(inputToken.trim());
  };

  const fields: {
    key: 'warning_signs' | 'coping_strategies' | 'trusted_people' | 'safe_places';
    title: string;
    description: string;
    placeholder: string;
  }[] = [
    {
      key: 'warning_signs',
      title: '1. Tanda-Tanda Peringatan',
      description: 'Kenali kondisi atau tanda ketika kamu mulai merasa tidak aman atau tertekan.',
      placeholder: 'Contoh: merasa cemas, gelisah, sulit tidur, atau sulit berkonsentrasi...',
    },
    {
      key: 'coping_strategies',
      title: '2. Strategi Mengatasi Masalah',
      description: 'Tuliskan kegiatan positif yang bisa kamu lakukan untuk menenangkan diri.',
      placeholder: 'Contoh: menarik napas dalam, menulis jurnal, berdoa, atau berjalan santai...',
    },
    {
      key: 'trusted_people',
      title: '3. Orang yang Dapat Dipercaya',
      description: 'Siapa yang bisa kamu hubungi ketika membutuhkan bantuan?',
      placeholder: 'Contoh: sahabat, keluarga, wali kelas, atau guru BK...',
    },
    {
      key: 'safe_places',
      title: '4. Tempat yang Aman',
      description: 'Tuliskan tempat yang membuatmu merasa nyaman dan terlindungi.',
      placeholder: 'Contoh: rumah, perpustakaan, ruang konseling sekolah...',
    },
  ];

  return (
    <div className="container" style={{ maxWidth: 850, padding: '7rem 1.5rem 5rem' }}>
      <div style={{ marginBottom: 30 }}>
        <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 12 }}>
          Rencana Keamanan Pribadi
        </h1>
        <p style={{ color: '#666', lineHeight: 1.7 }}>
          Buat rencana sederhana untuk membantu dirimu menghadapi situasi
          yang membuat tidak nyaman. Kamu bisa menyimpan, melihat, dan
          memperbarui rencana ini kapan saja menggunakan kode akses pribadi.
        </p>
      </div>

      {message && (
        <div role="status" style={{ background: '#e8f7ed', color: '#176b36', padding: 14, borderRadius: 8, marginBottom: 18 }}>
          {message}
        </div>
      )}

      {error && (
        <div role="alert" style={{ background: '#fff0f0', color: '#a32626', padding: 14, borderRadius: 8, marginBottom: 18 }}>
          {error}
        </div>
      )}

      {newToken && (
        <div style={{ border: '1px solid #d5a33a', background: '#fff9e9', padding: 18, borderRadius: 10, marginBottom: 22 }}>
          <h3 style={{ fontWeight: 700, marginBottom: 8 }}>Simpan kode aksesmu!</h3>
          <p style={{ marginBottom: 12, lineHeight: 1.6 }}>
            Kode ini diperlukan untuk membuka, mengedit, dan menghapus rencanamu.
            Kode hanya ditampilkan setelah pembuatan. Jangan bagikan kepada orang lain.
          </p>
          <div style={{ overflowWrap: 'anywhere', background: '#fff', padding: 12, borderRadius: 6, marginBottom: 12 }}>
            <code>{newToken}</code>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(newToken);
              setMessage('Kode akses berhasil disalin.');
            }}
            style={{ padding: '9px 16px', borderRadius: 6, border: 'none', background: '#263b66', color: '#fff', cursor: 'pointer' }}
          >
            Salin Kode Akses
          </button>
          <button
            type="button"
            onClick={() => setNewToken('')}
            style={{ padding: '9px 16px', borderRadius: 6, marginLeft: 8, cursor: 'pointer' }}
          >
            Tutup
          </button>
        </div>
      )}

      {!hasPlan && (
        <div style={{ border: '1px solid #ddd', padding: 22, borderRadius: 12, marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 10 }}>
            Sudah punya rencana?
          </h2>
          <p style={{ color: '#666', marginBottom: 14 }}>
            Masukkan kode akses untuk membuka rencana yang sudah pernah dibuat.
          </p>
          <form onSubmit={handleOpenExisting} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="password"
              value={inputToken}
              onChange={(e) => setInputToken(e.target.value)}
              placeholder="Masukkan kode akses"
              style={{ flex: 1, minWidth: 220, padding: 12, border: '1px solid #ccc', borderRadius: 6 }}
            />
            <button type="submit" disabled={loading} style={{ padding: '12px 20px', background: '#263b66', color: '#fff', border: 0, borderRadius: 6, cursor: 'pointer' }}>
              {loading ? 'Memuat...' : 'Buka Rencana'}
            </button>
          </form>
        </div>
      )}

      {loading && <p>Memuat rencana keamanan pribadi...</p>}

      {(!hasPlan || editing) && !loading && (
        <form onSubmit={hasPlan ? handleUpdate : handleCreate}>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 18 }}>
            {hasPlan ? 'Edit Rencana Keamanan' : 'Buat Rencana Keamanan'}
          </h2>

          {fields.map((field) => (
            <div key={field.key} style={{ marginBottom: 22 }}>
              <label htmlFor={field.key} style={{ display: 'block', fontWeight: 700, marginBottom: 8 }}>
                {field.title}
              </label>
              <p style={{ color: '#666', fontSize: 14, marginBottom: 8 }}>
                {field.description}
              </p>
              <textarea
                id={field.key}
                value={form[field.key]}
                onChange={(e) => handleChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                required
                rows={4}
                style={{ width: '100%', padding: 13, border: '1px solid #ccc', borderRadius: 8, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>
          ))}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="submit" disabled={saving} style={{ padding: '12px 22px', background: '#263b66', color: '#fff', border: 0, borderRadius: 6, cursor: 'pointer' }}>
              {saving ? 'Menyimpan...' : hasPlan ? 'Simpan Perubahan' : 'Buat Rencana'}
            </button>

            {hasPlan && (
              <button type="button" onClick={() => setEditing(false)} style={{ padding: '12px 22px', borderRadius: 6, cursor: 'pointer' }}>
                Batal
              </button>
            )}
          </div>
        </form>
      )}

      {hasPlan && !editing && !loading && (
        <div style={{ border: '1px solid #ddd', borderRadius: 12, padding: 22 }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 18 }}>
            Rencana Keamanan Saya
          </h2>

          {fields.map((field) => (
            <div key={field.key} style={{ marginBottom: 20 }}>
              <h3 style={{ fontWeight: 700, marginBottom: 7 }}>{field.title}</h3>
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                {form[field.key]}
              </p>
            </div>
          ))}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setEditing(true)} style={{ padding: '11px 20px', background: '#263b66', color: '#fff', border: 0, borderRadius: 6, cursor: 'pointer' }}>
              Edit Rencana
            </button>
            <button type="button" onClick={handleDelete} disabled={saving} style={{ padding: '11px 20px', background: '#b52d35', color: '#fff', border: 0, borderRadius: 6, cursor: 'pointer' }}>
              {saving ? 'Memproses...' : 'Hapus Rencana'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

