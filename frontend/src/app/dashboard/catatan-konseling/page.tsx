'use client';

// PBI-17: Manajemen Catatan / Rekam Hasil Konseling (CRU)
// [PBI-17 CREATE] Guru BK menambahkan catatan rahasia setelah sesi konseling selesai
// [PBI-17 READ]   Guru BK mencari & membaca kembali riwayat catatan konseling siswa
// [PBI-17 UPDATE] Guru BK menambahkan informasi susulan (addendum) tanpa menghapus/mengubah teks asli

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, CounselingNote } from '@/lib/api';
import { useDebounce } from '@/lib/debounce';
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  FileTextIcon,
  LockIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
} from '@/components/Icons';

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const fmtDate = (s: string) =>
  new Date(s.includes('T') || s.includes(' ') ? s.replace(' ', 'T') : `${s}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const fmtDateTime = (s: string) =>
  new Date(s.replace(' ', 'T')).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const extractError = (err: unknown, fallback: string) => {
  const e = err as { status?: number; data?: { message?: string; errors?: Record<string, string[]> } };
  if (e?.status === 401) return 'Sesi login berakhir. Silakan login ulang.';
  if (e?.data?.errors) return Object.values(e.data.errors).flat().join(' ');
  return e?.data?.message ?? fallback;
};

const cardStyle = {
  background: '#ffffff',
  border: '1px solid rgba(226, 232, 240, 0.9)',
  borderRadius: '20px',
  padding: '1.5rem',
  boxShadow: 'var(--shadow-sm)',
} as const;

const labelStyle = {
  display: 'block',
  fontWeight: 700,
  fontSize: '0.85rem',
  color: 'var(--text)',
  marginBottom: '0.35rem',
} as const;

const hintStyle = {
  fontSize: '0.775rem',
  color: 'var(--text-muted)',
  marginTop: '0.35rem',
  lineHeight: 1.5,
} as const;

export default function CounselingNotesPage() {
  const router = useRouter();

  // [PBI-17 READ] Daftar, pencarian, filter tanggal, dan paginasi
  const [notes, setNotes] = useState<CounselingNote[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<CounselingNote | null>(null);

  // [PBI-17 CREATE] Form catatan baru
  const [showForm, setShowForm] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [sessionDate, setSessionDate] = useState(todayLocal());
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  // [PBI-17 UPDATE] Form addendum (append-only)
  const [addendum, setAddendum] = useState('');
  const [addingAddendum, setAddingAddendum] = useState(false);

  // Feedback status (diumumkan ke screen reader)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const createBtnRef = useRef<HTMLButtonElement>(null);
  const formHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) {
      router.push('/login');
      return;
    }
    loadNotes(1, '', '');
  }, []);

  // Aksesibilitas keyboard: tekan Escape untuk menutup form catatan baru
  useEffect(() => {
    if (!showForm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowForm(false);
        createBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showForm]);

  // [PBI-17 READ]
  const loadNotes = async (p = page, q = search, d = dateFilter) => {
    setListLoading(true);
    try {
      const params: Record<string, string> = { page: String(p) };
      if (q.trim()) params.search = q.trim();
      if (d) params.date = d;
      const res = await api.getCounselingNotes(params);
      setNotes(res.data);
      setPage(res.current_page);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setNotes([]);
      setStatus({ type: 'error', text: extractError(err, 'Gagal memuat riwayat catatan konseling.') });
    } finally {
      setListLoading(false);
    }
  };

  const debouncedSearch = useDebounce((q: string) => loadNotes(1, q, dateFilter), 400);

  const openDetail = async (note: CounselingNote) => {
    setSelected(note);
    setAddendum('');
    setTimeout(() => detailHeadingRef.current?.focus(), 0);
    try {
      const fresh = await api.getCounselingNote(note.id);
      setSelected(fresh);
    } catch {
      // Tetap tampilkan snapshot data dari daftar
    }
  };

  // [PBI-17 CREATE]
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || content.trim().length < 10) return;

    setSaving(true);
    setStatus(null);
    try {
      const created = await api.createCounselingNote({
        student_name: studentName.trim(),
        session_date: sessionDate,
        content: content.trim(),
      });
      setStatus({
        type: 'success',
        text: `Catatan rahasia ${created.record_code} untuk ${created.student_name} berhasil disimpan.`,
      });
      setStudentName('');
      setSessionDate(todayLocal());
      setContent('');
      setShowForm(false);
      await loadNotes(1, search, dateFilter);
      openDetail(created);
    } catch (err) {
      setStatus({ type: 'error', text: extractError(err, 'Gagal menyimpan catatan konseling.') });
    } finally {
      setSaving(false);
    }
  };

  // [PBI-17 UPDATE] Tambah addendum tanpa mengubah atau menghapus catatan asli
  const handleAddendum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || addendum.trim().length < 5) return;

    setAddingAddendum(true);
    setStatus(null);
    try {
      const updated = await api.addCounselingAddendum(selected.id, addendum.trim());
      setSelected(updated);
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setAddendum('');
      setStatus({
        type: 'success',
        text: `Addendum #${updated.addendum_count} berhasil ditambahkan ke ${updated.record_code}. Catatan asli tetap terkunci.`,
      });
    } catch (err) {
      setStatus({ type: 'error', text: extractError(err, 'Gagal menambahkan addendum.') });
    } finally {
      setAddingAddendum(false);
    }
  };

  const contentTooShort = content.trim().length < 10;
  const addendumTooShort = addendum.trim().length < 5;

  return (
    <main className="container" style={{ padding: '7rem 1.5rem 5rem', maxWidth: '1120px' }}>
      <nav aria-label="Breadcrumb" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '0.25rem 0',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <ArrowLeftIcon size={16} aria-hidden="true" />
          Kembali ke Portal Konselor BK
        </button>
      </nav>

      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1.25rem',
          flexWrap: 'wrap',
          marginBottom: '1.75rem',
          paddingBottom: '1.25rem',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div>
          <div className="tech-badge tech-badge-navy" style={{ marginBottom: '0.6rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <ShieldCheckIcon size={13} aria-hidden="true" />
            <span>REKAM RAHASIA BK // CRU IMMUTABLE</span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Catatan &amp; Rekam Hasil Konseling
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.4rem', maxWidth: 620, lineHeight: 1.6 }}>
            Akses khusus Guru BK / Konselor. Teks asli catatan sesi bersifat permanen demi integritas rekam konseling; perkembangan lanjutan dicatat melalui addendum.
          </p>
        </div>

        <button
          ref={createBtnRef}
          type="button"
          className="btn btn-primary"
          aria-expanded={showForm}
          aria-controls="form-catatan-baru"
          onClick={() => {
            const next = !showForm;
            setShowForm(next);
            if (next) setTimeout(() => formHeadingRef.current?.focus(), 0);
          }}
          style={{
            fontSize: '0.875rem',
            fontWeight: 700,
            padding: '0.65rem 1.2rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          <PlusIcon size={16} aria-hidden="true" />
          {showForm ? 'Tutup Form Catatan' : 'Tulis Catatan Baru'}
        </button>
      </header>

      {/* Live Region Aksesibel untuk Notifikasi */}
      <div aria-live="polite" aria-atomic="true">
        {status && (
          <div
            role={status.type === 'error' ? 'alert' : 'status'}
            style={{
              background: status.type === 'success' ? 'var(--success-subtle)' : 'var(--danger-subtle)',
              border: `1px solid ${status.type === 'success' ? '#bbf7d0' : '#fecdd3'}`,
              color: status.type === 'success' ? 'var(--success)' : '#be123c',
              padding: '0.85rem 1.1rem',
              borderRadius: '14px',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
            }}
          >
            {status.type === 'success' ? (
              <CheckIcon size={17} aria-hidden="true" />
            ) : (
              <AlertTriangleIcon size={17} aria-hidden="true" />
            )}
            <span>{status.text}</span>
          </div>
        )}
      </div>

      {/* [PBI-17 CREATE] Form Catatan Baru */}
      {showForm && (
        <section
          id="form-catatan-baru"
          aria-labelledby="form-catatan-title"
          style={{
            ...cardStyle,
            marginBottom: '1.75rem',
            border: '2px solid var(--primary)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.15rem' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                background: 'var(--primary-subtle)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileTextIcon size={18} aria-hidden="true" />
            </div>
            <h2
              id="form-catatan-title"
              ref={formHeadingRef}
              tabIndex={-1}
              style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}
            >
              Tambah Catatan Rahasia Pasca-Sesi
            </h2>
          </div>

          <form onSubmit={handleCreate} style={{ display: 'grid', gap: '1.15rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
              <div>
                <label htmlFor="student-name" style={labelStyle}>
                  Nama / Inisial Siswa <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <input
                  id="student-name"
                  type="text"
                  className="form-input"
                  required
                  maxLength={255}
                  placeholder="Contoh: A.R. (Kelas XI-2)"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  aria-describedby="student-name-hint"
                  style={{ width: '100%' }}
                />
                <p id="student-name-hint" style={hintStyle}>
                  Disarankan menggunakan inisial atau kode kelas untuk menjaga kerahasiaan identitas siswa.
                </p>
              </div>

              <div>
                <label htmlFor="session-date" style={labelStyle}>
                  Tanggal Sesi Konseling <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <input
                  id="session-date"
                  type="date"
                  className="form-input"
                  required
                  max={todayLocal()}
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  aria-describedby="session-date-hint"
                  style={{ width: '100%' }}
                />
                <p id="session-date-hint" style={hintStyle}>
                  Catatan diisi setelah sesi selesai (maksimal tanggal hari ini).
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="note-content" style={labelStyle}>
                Isi Catatan Rahasia <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <textarea
                id="note-content"
                className="form-textarea"
                required
                minLength={10}
                maxLength={5000}
                rows={6}
                placeholder="Tuliskan ringkasan kondisi psikologis, temuan sesi, serta rencana pendampingan..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                aria-describedby="note-content-hint"
                aria-invalid={content.length > 0 && contentTooShort}
                style={{ width: '100%', lineHeight: 1.65 }}
              />
              <p id="note-content-hint" style={hintStyle}>
                Minimal 10 karakter ({content.length}/5000). Setelah disimpan, teks asli terkunci dan hanya dapat ditambah informasi susulan (addendum).
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || !studentName.trim() || contentTooShort}
                style={{ fontWeight: 700, padding: '0.65rem 1.35rem' }}
              >
                {saving ? 'Menyimpan...' : 'Simpan Catatan Rahasia'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setShowForm(false);
                  createBtnRef.current?.focus();
                }}
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Grid Utama: Riwayat (Kiri) + Detail & Addendum (Kanan) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* [PBI-17 READ] Pencarian & Daftar Riwayat */}
        <section aria-labelledby="riwayat-heading" style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 id="riwayat-heading" style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
              Riwayat Catatan Siswa
            </h2>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.2rem 0.6rem',
                borderRadius: '9999px',
                background: 'var(--primary-subtle)',
                color: 'var(--primary)',
                border: '1px solid var(--primary-border)',
              }}
            >
              {total} REKAM
            </span>
          </div>

          <div role="search" aria-label="Filter riwayat catatan konseling" style={{ display: 'grid', gap: '0.85rem', marginBottom: '1.15rem' }}>
            <div>
              <label htmlFor="search-notes" style={labelStyle}>
                Cari nama siswa atau kata kunci
              </label>
              <div style={{ position: 'relative' }}>
                <SearchIcon
                  size={15}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  id="search-notes"
                  type="search"
                  className="form-input"
                  placeholder="Cari nama/inisial siswa atau isi catatan..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    debouncedSearch(e.target.value);
                  }}
                  style={{ width: '100%', paddingLeft: '2.35rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <label htmlFor="date-filter" style={labelStyle}>
                  Filter tanggal sesi
                </label>
                <input
                  id="date-filter"
                  type="date"
                  className="form-input"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    loadNotes(1, search, e.target.value);
                  }}
                  style={{ width: '100%' }}
                />
              </div>
              {(search || dateFilter) && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSearch('');
                    setDateFilter('');
                    loadNotes(1, '', '');
                  }}
                  style={{ fontSize: '0.8rem', padding: '0.55rem 0.9rem' }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {listLoading ? (
            <p role="status" style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '1rem 0' }}>
              Memuat riwayat catatan...
            </p>
          ) : notes.length === 0 ? (
            <div
              style={{
                padding: '2rem 1rem',
                textAlign: 'center',
                background: 'var(--bg-elevated)',
                borderRadius: '14px',
                color: 'var(--text-muted)',
              }}
            >
              <FileTextIcon size={26} aria-hidden="true" style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }} />
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.875rem', color: 'var(--text)' }}>
                {search || dateFilter ? 'Catatan tidak ditemukan' : 'Belum ada catatan konseling'}
              </p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem' }}>
                {search || dateFilter
                  ? 'Coba ubah kata kunci pencarian atau reset filter tanggal.'
                  : 'Klik "Tulis Catatan Baru" setelah sesi konseling selesai.'}
              </p>
            </div>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.6rem' }}>
              {notes.map((n) => {
                const active = selected?.id === n.id;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openDetail(n)}
                      aria-current={active ? 'true' : undefined}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        cursor: 'pointer',
                        padding: '0.85rem 1rem',
                        borderRadius: '14px',
                        border: active ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: active ? 'var(--primary-subtle)' : '#ffffff',
                        color: 'var(--text)',
                        transition: 'var(--transition)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--text)' }}>
                          {n.student_name}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            color: 'var(--primary)',
                          }}
                        >
                          {n.record_code}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.775rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <CalendarIcon size={13} aria-hidden="true" />
                          {fmtDate(n.session_date)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{n.addendum_count} addendum</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {lastPage > 1 && (
            <nav
              aria-label="Navigasi halaman riwayat"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1.15rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border)',
                fontSize: '0.8rem',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page <= 1}
                onClick={() => loadNotes(page - 1)}
                aria-label="Halaman sebelumnya"
                style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <ChevronLeftIcon size={15} aria-hidden="true" />
                Sebelumnya
              </button>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                Hal. {page} / {lastPage}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page >= lastPage}
                onClick={() => loadNotes(page + 1)}
                aria-label="Halaman berikutnya"
                style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              >
                Berikutnya
                <ChevronRightIcon size={15} aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>

        {/* [PBI-17 READ + UPDATE] Detail Rekam & Form Addendum */}
        <section aria-labelledby="detail-heading" style={cardStyle}>
          {!selected ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <LockIcon size={28} aria-hidden="true" style={{ marginBottom: '0.65rem', color: 'var(--primary)' }} />
              <h2 id="detail-heading" style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0 0 0.35rem', color: 'var(--text)' }}>
                Detail Rekam Konseling
              </h2>
              <p style={{ fontSize: '0.875rem', margin: 0, maxWidth: 340, marginInline: 'auto', lineHeight: 1.6 }}>
                Pilih salah satu catatan di sebelah kiri untuk membaca isi lengkapnya dan menambahkan addendum perkembangan.
              </p>
            </div>
          ) : (
            <article>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  paddingBottom: '1rem',
                  marginBottom: '1.15rem',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--primary)',
                      display: 'inline-block',
                      marginBottom: '0.2rem',
                    }}
                  >
                    {selected.record_code}
                  </span>
                  <h2
                    id="detail-heading"
                    ref={detailHeadingRef}
                    tabIndex={-1}
                    style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}
                  >
                    {selected.student_name}
                  </h2>
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.3rem 0 0' }}>
                    Sesi <time dateTime={selected.session_date}>{fmtDate(selected.session_date)}</time> · Konselor: <strong>{selected.author ?? '-'}</strong>
                  </p>
                </div>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.725rem',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    padding: '0.3rem 0.65rem',
                    borderRadius: '9999px',
                    background: 'var(--primary-subtle)',
                    color: 'var(--primary)',
                    border: '1px solid var(--primary-border)',
                  }}
                >
                  <LockIcon size={12} aria-hidden="true" />
                  TEKS ASLI TERKUNCI
                </span>
              </div>

              {/* Catatan Asli (Immutable) */}
              <div style={{ marginBottom: '1.4rem' }}>
                <h3
                  style={{
                    fontSize: '0.775rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: 'var(--text-muted)',
                    margin: '0 0 0.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <FileTextIcon size={14} aria-hidden="true" />
                  Catatan Asli Sesi
                </h3>
                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: '14px',
                    padding: '1rem 1.15rem',
                    fontSize: '0.9rem',
                    color: 'var(--text)',
                    lineHeight: 1.75,
                  }}
                >
                  {selected.content}
                </div>
              </div>

              {/* Riwayat Addendum (Append-Only) */}
              <div style={{ marginBottom: '1.4rem' }}>
                <h3
                  style={{
                    fontSize: '0.775rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: 'var(--text-muted)',
                    margin: '0 0 0.6rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <ClockIcon size={14} aria-hidden="true" />
                  Riwayat Informasi Susulan / Addendum ({selected.addendums.length})
                </h3>

                {selected.addendums.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                    Belum ada informasi susulan untuk catatan ini.
                  </p>
                ) : (
                  <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
                    {selected.addendums.map((a, idx) => (
                      <li
                        key={`${a.added_at}-${idx}`}
                        style={{
                          borderLeft: '3px solid var(--accent)',
                          background: '#f8fafc',
                          borderTop: '1px solid var(--border)',
                          borderRight: '1px solid var(--border)',
                          borderBottom: '1px solid var(--border)',
                          borderRadius: '0 12px 12px 0',
                          padding: '0.75rem 1rem',
                        }}
                      >
                        <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginBottom: '0.3rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                            ADDENDUM #{idx + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{a.added_by}</span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={a.added_at.replace(' ', 'T')}>{fmtDateTime(a.added_at)}</time>
                        </div>
                        <p style={{ whiteSpace: 'pre-wrap', fontSize: '0.875rem', color: 'var(--text)', margin: 0, lineHeight: 1.65 }}>
                          {a.content}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {/* [PBI-17 UPDATE] Form Tambah Addendum */}
              <form onSubmit={handleAddendum} style={{ borderTop: '1px solid var(--border)', paddingTop: '1.15rem' }}>
                <label htmlFor="addendum-content" style={labelStyle}>
                  Tambah Informasi Susulan (Addendum)
                </label>
                <textarea
                  id="addendum-content"
                  className="form-textarea"
                  rows={3}
                  minLength={5}
                  maxLength={3000}
                  required
                  placeholder="Catat perkembangan terbaru, tindak lanjut lanjutan, atau hasil observasi berikutnya..."
                  value={addendum}
                  onChange={(e) => setAddendum(e.target.value)}
                  aria-describedby="addendum-hint"
                  aria-invalid={addendum.length > 0 && addendumTooShort}
                  style={{ width: '100%', lineHeight: 1.6 }}
                />
                <p id="addendum-hint" style={hintStyle}>
                  Minimal 5 karakter ({addendum.length}/3000). Addendum bersifat permanen dan ditambahkan di bawah catatan asli tanpa mengubah teks sebelumnya.
                </p>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={addingAddendum || addendumTooShort}
                  style={{ marginTop: '0.75rem', fontWeight: 700, padding: '0.6rem 1.25rem' }}
                >
                  {addingAddendum ? 'Menyimpan Addendum...' : 'Tambah Addendum'}
                </button>
              </form>
            </article>
          )}
        </section>
      </div>
    </main>
  );
}
