'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, extractApiError } from '@/lib/api';
import type { PartnerInstitution, ReportSource } from '@/lib/api';
import {
  FileTextIcon,
  UploadIcon,
  ShieldCheckIcon,
  CopyIcon,
  CheckIcon,
  AlertTriangleIcon,
} from '@/components/Icons';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import YouthHealLogo from '@/components/YouthHealLogo';

// PBI-02: aturan lampiran bukti (harus sama dengan validasi backend)
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EVIDENCE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

function validateEvidence(candidate: File): string | null {
  if (!ALLOWED_EVIDENCE_TYPES.includes(candidate.type)) {
    return 'Format bukti harus JPG, PNG, WebP, atau PDF.';
  }
  if (candidate.size > MAX_EVIDENCE_BYTES) {
    return 'Ukuran file bukti maksimal 5MB.';
  }
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ReportPage() {
  const [categoryId, setCategoryId] = useState('1');
  const [severity, setSeverity] = useState('Sedang');
  const [perpetrator, setPerpetrator] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [incidentLocation, setIncidentLocation] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // PBI-02: pratinjau gambar lokal (tidak diunggah ke mana pun sebelum laporan dikirim)
  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectEvidence = (candidate: File | undefined) => {
    if (!candidate) return;
    const problem = validateEvidence(candidate);
    setFileError(problem);
    setFile(problem ? null : candidate);
  };

  const clearEvidence = () => {
    setFile(null);
    setFileError(null);
    const input = document.getElementById('report-file-input') as HTMLInputElement | null;
    if (input) input.value = '';
  };

  // PBI-01: tipe pelaporan — umum/independen atau terafiliasi sekolah mitra
  const [source, setSource] = useState<ReportSource>('public');
  const [institutionId, setInstitutionId] = useState('');
  const [institutions, setInstitutions] = useState<PartnerInstitution[]>([]);
  const [institutionsError, setInstitutionsError] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Fallback bila API kategori belum dapat diakses.
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([
    { id: '1', name: 'Perundungan Fisik' },
    { id: '2', name: 'Perundungan Verbal' },
    { id: '3', name: 'Cyberbullying (Digital)' },
    { id: '4', name: 'Perundungan Sosial / Relasional' },
    { id: '5', name: 'Pelecehan Seksual' },
    { id: '6', name: 'Lainnya' },
  ]);

  // PBI-01: kategori diambil dari database agar id selalu sesuai dengan backend.
  useEffect(() => {
    api
      .getCategories()
      .then((res) => {
        // Endpoint membungkus daftar dalam `data`; kategori nonaktif tidak boleh dipilih.
        const rows = (res.data ?? []).filter((c) => c.is_active !== false);
        if (rows.length === 0) return;
        const mapped = rows.map((c) => ({ id: String(c.id), name: c.name }));
        setCategories(mapped);
        setCategoryId((current) => (mapped.some((c) => c.id === current) ? current : mapped[0].id));
      })
      .catch(() => {
        // tetap memakai daftar fallback
      });

    api
      .getInstitutions()
      .then((res) => setInstitutions(res.data))
      .catch(() => setInstitutionsError(true));
  }, []);

  const severities = [
    { value: 'Ringan', desc: 'Bercanda kasar, ejekan verbal sesekali' },
    { value: 'Sedang', desc: 'Ancaman, pengucilan terencana, cyberbullying' },
    { value: 'Parah', label: 'Darurat', desc: 'Kekerasan fisik, pemerasan, pelecehan seksual' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (description.length < 30) {
      setError('Deskripsi kejadian harus berisi minimal 30 karakter agar dapat ditelaah dengan baik.');
      return;
    }
    if (source === 'school' && !institutionId) {
      setError('Pilih sekolah/institusi mitra tujuan laporan, atau ubah tipe pelaporan menjadi Umum.');
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('source', source);
    if (source === 'school') formData.append('institution_id', institutionId);
    formData.append('category_id', categoryId);
    formData.append('severity', severity);
    if (perpetrator.trim()) formData.append('perpetrator_name', perpetrator.trim());
    if (incidentDate) formData.append('incident_date', incidentDate);
    if (incidentLocation.trim()) formData.append('incident_location', incidentLocation.trim());
    formData.append('description', description.trim());
    if (file) formData.append('photo', file);

    try {
      const res = await api.submitReport(formData);
      setSuccessCode(res.tracking_code);
    } catch (err: unknown) {
      const apiErr = err as { status?: number };
      // Tampilkan pesan validasi spesifik dari server (mis. ukuran bukti, tanggal kejadian).
      setError(
        apiErr?.status === 422
          ? extractApiError(err)
          : !apiErr?.status
            ? 'Gagal mengirim laporan. Pastikan koneksi server tersedia.'
            : extractApiError(err),
      );
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (!successCode) return;
    navigator.clipboard.writeText(successCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container" style={{ padding: '7rem 1.5rem 5rem', maxWidth: '720px' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', boxShadow: '0 6px 16px rgba(37, 99, 235, 0.3)' }}>
          <YouthHealLogo size={30} color="#ffffff" accentColor="#93c5fd" />
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          <span className="text-mask-wrapper">
            <span className="text-mask-reveal delay-100">Laporan Insiden</span>{' '}
            <span className="text-mask-reveal delay-200 text-mask-shimmer" style={{ fontWeight: 800 }}>
              Anonim
            </span>
          </span>
        </h1>
        <p className="text-mask-reveal delay-300" style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Informasi yang kamu bagikan bersifat rahasia dan langsung diteruskan ke tim konseling <strong>YouthHeal</strong>.
        </p>
      </div>

      {successCode ? (
        <SpotlightCard spotlightColor="rgba(5, 150, 105, 0.15)" style={{ padding: '2.5rem', textAlign: 'center', border: '1px solid #bbf7d0', background: 'var(--success-subtle)', borderRadius: '28px' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#dcfce7', color: 'var(--success)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
            <CheckIcon size={28} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>Laporan Berhasil Terkirim</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
            Simpan <strong>Kode Pelacakan</strong> di bawah ini. Kode ini adalah satu-satunya cara kamu memeriksa tindak lanjut laporanmu.
          </p>

          <div style={{ background: '#ffffff', border: '2px dashed var(--border-strong)', borderRadius: 'var(--radius)', padding: '1.25rem', maxWidth: '340px', margin: '0 auto 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '0.2em', fontFamily: 'monospace', color: 'var(--text)' }}>
              {successCode}
            </span>
            <button
              type="button"
              onClick={copyCode}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
            >
              {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href={`/track?code=${successCode}`} className="btn btn-primary">
              Cek Status Laporan Sekarang &rarr;
            </Link>
            <button
              type="button"
              onClick={() => {
                setSuccessCode(null);
                setDescription('');
                setPerpetrator('');
                setIncidentLocation('');
                setFile(null);
                setFileError(null);
              }}
              className="btn btn-secondary"
            >
              Buat Laporan Baru
            </button>
          </div>
        </SpotlightCard>
      ) : (
        <SpotlightCard spotlightColor="rgba(2, 132, 199, 0.12)" style={{ padding: '2.5rem 2.25rem', borderRadius: '28px', border: '1px solid rgba(226, 232, 240, 0.95)', boxShadow: '0 16px 40px -10px rgba(15, 23, 42, 0.08)' }}>
          <form onSubmit={handleSubmit}>
            {error && (
            <div style={{ background: 'var(--primary-subtle)', border: '1px solid var(--primary-border)', color: 'var(--danger)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangleIcon size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* PBI-01: Tipe Pelaporan */}
          <div className="form-group">
            <label className="form-label">Tipe Pelaporan</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.65rem' }}>
              {[
                { value: 'public' as const, title: 'Umum / Independen', desc: 'Ditangani konselor publik YouthHeal' },
                { value: 'school' as const, title: 'Afiliasi Sekolah / Kampus Mitra', desc: 'Diteruskan ke Guru BK institusi terpilih' },
              ].map((opt) => (
                <label
                  key={opt.value}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${source === opt.value ? 'var(--primary)' : 'var(--border)'}`,
                    background: source === opt.value ? 'var(--primary-subtle)' : 'var(--bg-card)',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <input
                      type="radio"
                      name="source"
                      value={opt.value}
                      checked={source === opt.value}
                      onChange={() => setSource(opt.value)}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{opt.title}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{opt.desc}</span>
                </label>
              ))}
            </div>

            {source === 'school' && (
              <div style={{ marginTop: '0.85rem' }}>
                <select
                  className="form-input"
                  value={institutionId}
                  onChange={(e) => setInstitutionId(e.target.value)}
                  required
                  aria-label="Sekolah atau institusi mitra"
                >
                  <option value="">-- Pilih sekolah / kampus mitra --</option>
                  {institutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name}
                    </option>
                  ))}
                </select>
                {institutionsError && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '0.35rem' }}>
                    Daftar institusi mitra gagal dimuat. Kamu tetap bisa melapor sebagai Umum.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Kategori */}
          <div className="form-group" style={{ marginTop: '1.5rem' }}>
            <label className="form-label">Kategori Perundungan</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
              {categories.map((cat) => (
                <label
                  key={cat.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${categoryId === cat.id ? 'var(--primary)' : 'var(--border)'}`,
                    background: categoryId === cat.id ? 'var(--primary-subtle)' : 'var(--bg-card)',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: categoryId === cat.id ? 600 : 500,
                    transition: 'var(--transition)',
                  }}
                >
                  <input
                    type="radio"
                    name="category"
                    value={cat.id}
                    checked={categoryId === cat.id}
                    onChange={(e) => setCategoryId(e.target.value)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span>{cat.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Tingkat Keparahan */}
          <div className="form-group" style={{ marginTop: '1.5rem' }}>
            <label className="form-label">
              Tingkat Keparahan / Urgensi <span className="form-label-optional">(Opsional)</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              {severities.map((sev) => (
                <label
                  key={sev.value}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${severity === sev.value ? 'var(--primary)' : 'var(--border)'}`,
                    background: severity === sev.value ? 'var(--primary-subtle)' : 'var(--bg-card)',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <input
                      type="radio"
                      name="severity"
                      value={sev.value}
                      checked={severity === sev.value}
                      onChange={(e) => setSeverity(e.target.value)}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{sev.label || sev.value}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sev.desc}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Pelaku & Tanggal */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
            <div className="form-group">
              <label className="form-label">
                Pihak Terduga Pelaku <span className="form-label-optional">(Inisial / Kelas)</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Contoh: Siswa kelas 11B / Inisial R"
                value={perpetrator}
                onChange={(e) => setPerpetrator(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Tanggal Perkiraan Kejadian <span className="form-label-optional">(Opsional)</span>
              </label>
              <input
                type="date"
                className="form-input"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
              />
            </div>
          </div>

          {/* Lokasi */}
          <div className="form-group">
            <label className="form-label">
              Lokasi Kejadian <span className="form-label-optional">(Opsional)</span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="Contoh: Kantin sekolah, lorong kelas, grup WhatsApp"
              value={incidentLocation}
              onChange={(e) => setIncidentLocation(e.target.value)}
            />
          </div>

          {/* Deskripsi */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
              <label className="form-label" style={{ margin: 0 }}>Kronologi Kejadian</label>
              <span style={{ fontSize: '0.75rem', color: description.length < 30 ? 'var(--danger)' : 'var(--text-dim)' }}>
                {description.length} / 2000 karakter (min. 30)
              </span>
            </div>
            <textarea
              className="form-textarea"
              placeholder="Jelaskan apa yang terjadi secara objektif. Kamu tidak perlu menyertakan identitasmu sendiri jika ingin tetap anonim..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              required
            />
          </div>

          {/* File Upload */}
          <div className="form-group">
            <label className="form-label">
              Lampiran Bukti Tangkapan Layar / Foto <span className="form-label-optional">(Opsional)</span>
            </label>
            <div
              role="button"
              tabIndex={0}
              aria-label="Unggah bukti: klik atau seret file ke area ini"
              style={{
                border: `2px dashed ${dragActive ? 'var(--primary)' : 'var(--border-strong)'}`,
                borderRadius: 'var(--radius-sm)',
                padding: '1.5rem',
                textAlign: 'center',
                background: dragActive ? 'var(--primary-subtle)' : 'var(--bg-elevated)',
                cursor: 'pointer',
                transition: 'var(--transition)',
              }}
              onClick={() => document.getElementById('report-file-input')?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  document.getElementById('report-file-input')?.click();
                }
              }}
              // PBI-02: dukungan drag & drop file bukti
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                selectEvidence(e.dataTransfer.files?.[0]);
              }}
            >
              <input
                type="file"
                id="report-file-input"
                style={{ display: 'none' }}
                accept={ALLOWED_EVIDENCE_TYPES.join(',')}
                onChange={(e) => selectEvidence(e.target.files?.[0])}
              />
              <UploadIcon size={24} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                {file ? `${file.name} (${formatBytes(file.size)})` : 'Pilih file tangkapan layar atau seret ke sini'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                Format didukung: PNG, JPG, WebP, PDF (Maks. 5MB)
              </div>
            </div>
            {fileError && (
              <p style={{ fontSize: '0.8rem', color: 'var(--danger)', marginTop: '0.4rem' }}>{fileError}</p>
            )}
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- blob URL lokal, bukan aset statis
              <img
                src={previewUrl}
                alt="Pratinjau bukti yang akan dikirim"
                style={{ marginTop: '0.75rem', maxHeight: 160, maxWidth: '100%', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', objectFit: 'contain' }}
              />
            )}
            {file && !previewUrl && file.type === 'application/pdf' && (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Dokumen PDF terlampir: <strong>{file.name}</strong>
              </p>
            )}
            {file && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearEvidence}
                style={{ marginTop: '0.5rem', fontSize: '0.775rem', padding: '0.35rem 0.75rem' }}
              >
                Hapus lampiran
              </button>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={loading || description.length < 30}
            style={{ marginTop: '1.25rem' }}
          >
            {loading ? 'Mengirim Laporan...' : 'Kirim Laporan Secara Anonim'}
          </button>
        </form>
        </SpotlightCard>
      )}
    </div>
  );
}
