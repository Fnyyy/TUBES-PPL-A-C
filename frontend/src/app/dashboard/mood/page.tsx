'use client';

// PBI-16: Halaman admin kelola opsi mood
// [PBI-16 CREATE] form tambah | [PBI-16 READ] daftar | [PBI-16 UPDATE] edit & aktif/nonaktif | [PBI-16 DELETE] hapus

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, MoodOption } from '@/lib/api';

const EMOJI_PRESETS = ['😢', '😰', '😡', '😊', '😐', '😔', '😤', '🥺', '😶', '🤒', '😴', '🤩'];

const COLOR_PRESETS = [
  { label: 'Biru',   value: '#3b82f6' },
  { label: 'Kuning', value: '#f59e0b' },
  { label: 'Merah',  value: '#ef4444' },
  { label: 'Hijau',  value: '#10b981' },
  { label: 'Ungu',   value: '#8b5cf6' },
  { label: 'Pink',   value: '#ec4899' },
  { label: 'Abu',    value: '#94a3b8' },
  { label: 'Oranye', value: '#f97316' },
];

export default function AdminMoodPage() {
  const router = useRouter();

  // Form state (dipakai untuk create & edit)
  const [label, setLabel]         = useState('');
  const [emoji, setEmoji]         = useState('😐');
  const [color, setColor]         = useState('#3b82f6');
  const [sortOrder, setSortOrder] = useState(0);
  const [loading, setLoading]     = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg]     = useState<string | null>(null);

  // [PBI-16 READ/UPDATE/DELETE] daftar opsi & mode edit
  const [options, setOptions]       = useState<MoodOption[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [editingId, setEditingId]   = useState<number | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) {
      router.push('/login');
      return;
    }
    loadOptions();
  }, []);

  const extractError = (err: any, fallback: string) => {
    if (err?.data?.errors) return Object.values(err.data.errors).flat().join(' ');
    return err?.data?.message ?? fallback;
  };

  // [PBI-16 READ] ambil semua opsi (aktif + nonaktif)
  const loadOptions = async () => {
    setListLoading(true);
    try {
      setOptions(await api.adminGetMoodOptions());
    } catch {
      setOptions([]);
    } finally {
      setListLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setEmoji('😐');
    setColor('#3b82f6');
    setSortOrder(0);
  };

  // [PBI-16 UPDATE] isi form dengan data opsi yang akan diedit
  const startEdit = (opt: MoodOption) => {
    setEditingId(opt.id);
    setLabel(opt.label);
    setEmoji(opt.emoji);
    setColor(opt.color || '#3b82f6');
    setSortOrder(opt.sort_order ?? 0);
    setSuccessMsg(null);
    setErrorMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit: create jika editingId null, update jika ada
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !emoji.trim()) return;

    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    const payload = { label: label.trim(), emoji: emoji.trim(), color, sort_order: sortOrder };

    try {
      if (editingId !== null) {
        // [PBI-16 UPDATE] PUT /api/admin/mood-options/{id}
        const updated = await api.adminUpdateMoodOption(editingId, payload);
        setSuccessMsg(`Opsi mood "${updated.emoji} ${updated.label}" berhasil diperbarui!`);
      } else {
        // [PBI-16 CREATE]
        const created = await api.adminCreateMoodOption(payload);
        setSuccessMsg(`Opsi mood "${created.emoji} ${created.label}" berhasil ditambahkan!`);
      }
      resetForm();
      loadOptions();
    } catch (err: any) {
      setErrorMsg(extractError(err, 'Gagal menyimpan opsi mood. Pastikan kamu sudah login.'));
    } finally {
      setLoading(false);
    }
  };

  // [PBI-16 UPDATE] aktif/nonaktifkan opsi
  const handleToggleActive = async (opt: MoodOption) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      await api.adminUpdateMoodOption(opt.id, { is_active: !opt.is_active });
      setSuccessMsg(`"${opt.label}" ${opt.is_active ? 'dinonaktifkan (tidak tampil di beranda)' : 'diaktifkan kembali'}.`);
      loadOptions();
    } catch (err: any) {
      setErrorMsg(extractError(err, 'Gagal mengubah status opsi mood.'));
    }
  };

  // [PBI-16 DELETE] hapus opsi mood (dengan konfirmasi)
  const handleDelete = async (opt: MoodOption) => {
    const ok = window.confirm(
      `Hapus opsi mood "${opt.emoji} ${opt.label}"?\n\nSeluruh log klik untuk opsi ini juga ikut terhapus. Jika hanya ingin menyembunyikan, gunakan tombol Nonaktifkan.`
    );
    if (!ok) return;
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      await api.adminDeleteMoodOption(opt.id);
      if (editingId === opt.id) resetForm();
      setSuccessMsg(`Opsi mood "${opt.label}" berhasil dihapus.`);
      loadOptions();
    } catch (err: any) {
      setErrorMsg(extractError(err, 'Gagal menghapus opsi mood.'));
    }
  };

  const labelStyle = { display: 'block', marginBottom: '0.4rem', fontWeight: 700, fontSize: '0.85rem' } as const;

  return (
    <div className="container" style={{ padding: '7rem 1.5rem 5rem', maxWidth: '720px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer', marginBottom: '1rem' }}
        >
          ← Kembali ke Dashboard
        </button>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>Kelola Opsi Mood</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
          Tambah, edit, nonaktifkan, atau hapus opsi mood yang tampil di beranda siswa.
        </p>
      </div>

      {successMsg && (
        <div style={{ background: 'var(--success-subtle)', border: '1px solid #bbf7d0', color: 'var(--success)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', fontSize: '0.875rem', fontWeight: 600 }}>
          ✓ {successMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ background: 'var(--danger-subtle)', border: '1px solid #fecdd3', color: 'var(--danger)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
          ✗ {errorMsg}
        </div>
      )}

      {/* Form tambah / edit */}
      <form
        onSubmit={handleSubmit}
        style={{ background: '#ffffff', border: editingId !== null ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', boxShadow: 'var(--shadow)', marginBottom: '2.5rem' }}
      >
        <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
          {editingId !== null ? '✏️ Edit Opsi Mood' : '➕ Tambah Opsi Mood Baru'}
        </div>

        <div style={{ textAlign: 'center', padding: '1.25rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>{emoji}</div>
          <div style={{ display: 'inline-block', padding: '0.3rem 1rem', borderRadius: '9999px', background: color + '22', color, fontWeight: 700, fontSize: '0.9rem', border: `1.5px solid ${color}55` }}>
            {label || 'Label Mood'}
          </div>
        </div>

        <div>
          <label className="form-label" style={labelStyle}>Label Mood <span style={{ color: 'var(--danger)' }}>*</span></label>
          <input type="text" className="form-input" placeholder="Contoh: Sedih, Cemas, Baik..." value={label} onChange={(e) => setLabel(e.target.value)} maxLength={50} required style={{ width: '100%', fontSize: '0.9rem' }} />
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.3rem' }}>{label.length}/50 karakter</div>
        </div>

        <div>
          <label className="form-label" style={labelStyle}>Emoji <span style={{ color: 'var(--danger)' }}>*</span></label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
            {EMOJI_PRESETS.map((e) => (
              <button key={e} type="button" onClick={() => setEmoji(e)} style={{ width: 44, height: 44, fontSize: '1.4rem', borderRadius: '10px', border: emoji === e ? '2px solid var(--primary)' : '1.5px solid var(--border)', background: emoji === e ? 'var(--primary-subtle)' : '#ffffff', cursor: 'pointer' }}>
                {e}
              </button>
            ))}
          </div>
          <input type="text" className="form-input" placeholder="Atau ketik emoji lain..." value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={10} style={{ width: '100%', fontSize: '1.2rem' }} />
        </div>

        <div>
          <label className="form-label" style={labelStyle}>Warna Aksen</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            {COLOR_PRESETS.map((c) => (
              <button key={c.value} type="button" title={c.label} onClick={() => setColor(c.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: c.value, border: color === c.value ? '3px solid var(--text)' : '2px solid transparent', cursor: 'pointer' }} />
            ))}
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} title="Warna kustom" style={{ width: 32, height: 32, border: 'none', cursor: 'pointer', padding: 0 }} />
          </div>
        </div>

        <div>
          <label className="form-label" style={labelStyle}>Urutan Tampil</label>
          <input type="number" className="form-input" min={0} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} style={{ width: '120px', fontSize: '0.9rem' }} />
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.3rem' }}>Angka lebih kecil tampil lebih dahulu.</div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary" disabled={loading || !label.trim() || !emoji.trim()} style={{ padding: '0.75rem 1.5rem', fontSize: '0.9rem', fontWeight: 700 }}>
            {loading ? 'Menyimpan...' : editingId !== null ? 'Simpan Perubahan' : '+ Tambah Opsi Mood'}
          </button>
          {editingId !== null && (
            <button type="button" className="btn btn-secondary" onClick={resetForm} style={{ padding: '0.75rem 1.25rem', fontSize: '0.9rem' }}>
              Batal Edit
            </button>
          )}
        </div>
      </form>

      {/* [PBI-16 READ/UPDATE/DELETE] Daftar opsi mood */}
      <div style={{ background: '#ffffff', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '1rem' }}>
          Daftar Opsi Mood ({options.length})
        </div>

        {listLoading ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '1rem 0' }}>Memuat daftar...</div>
        ) : options.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '1rem 0' }}>Belum ada opsi mood.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {options.map((opt) => (
              <div
                key={opt.id}
                style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', padding: '0.75rem 1rem', border: editingId === opt.id ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: opt.is_active ? '#ffffff' : 'var(--bg-elevated)', opacity: opt.is_active ? 1 : 0.75 }}
              >
                <span style={{ fontSize: '1.6rem' }}>{opt.emoji}</span>
                <div style={{ flex: 1, minWidth: 140 }}>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: opt.color, display: 'inline-block' }} />
                    {opt.label}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                    Urutan {opt.sort_order ?? 0} •{' '}
                    <span style={{ color: opt.is_active ? 'var(--success)' : 'var(--danger)', fontWeight: 700 }}>
                      {opt.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => startEdit(opt)} style={{ fontSize: '0.75rem', padding: '0.35rem 0.7rem' }}>Edit</button>
                  <button type="button" className="btn btn-secondary" onClick={() => handleToggleActive(opt)} style={{ fontSize: '0.75rem', padding: '0.35rem 0.7rem' }}>
                    {opt.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button type="button" onClick={() => handleDelete(opt)} style={{ fontSize: '0.75rem', padding: '0.35rem 0.7rem', borderRadius: 'var(--radius-sm)', border: '1px solid #fecdd3', background: 'var(--danger-subtle)', color: 'var(--danger)', fontWeight: 700, cursor: 'pointer' }}>
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
