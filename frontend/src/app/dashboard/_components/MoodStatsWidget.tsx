'use client';

import type { MoodStatsResponse } from '@/lib/api';
import { ActivityIcon } from '@/components/Icons';
import type { MoodStatsState } from '../_hooks/useMoodStats';

const PRESET_RANGES = [
  { label: '7 Hari', value: 7 },
  { label: '30 Hari', value: 30 },
  { label: 'Semua', value: 0 },
];

const dateInputStyle = { width: 'auto', fontSize: '0.8rem', padding: '0.3rem 0.5rem' } as const;
const kpiLabelStyle = { fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' } as const;

const percentOf = (value: number, total: number) => Math.round((value / (total || 1)) * 100);

function WidgetHeader({ moodDaysRange, onSelectRange }: Readonly<{ moodDaysRange: number; onSelectRange: (days: number) => void }>) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.25rem',
        borderBottom: '1px solid var(--border)',
        paddingBottom: '1rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: '12px',
            background: 'var(--primary-subtle)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ActivityIcon size={22} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
            Pemantauan Kondisi Emosional Siswa (Mood Tracker)
          </h2>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Statistik agregat akumulasi klik mood anonim siswa dari beranda
          </p>
        </div>
      </div>

      {/* Filter Rentang Waktu (PBI-16 Update/Filter) */}
      <div
        style={{
          display: 'flex',
          gap: '0.35rem',
          alignItems: 'center',
          background: 'var(--bg-elevated)',
          padding: '0.25rem 0.4rem',
          borderRadius: '10px',
        }}
      >
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-dim)', margin: '0 0.35rem' }}>Rentang:</span>
        {PRESET_RANGES.map((rng) => (
          <button
            key={rng.value}
            type="button"
            onClick={() => onSelectRange(rng.value)}
            className={`btn ${moodDaysRange === rng.value ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem', borderRadius: '8px', border: 'none' }}
          >
            {rng.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function CustomRangeControls({ mood }: Readonly<{ mood: MoodStatsState }>) {
  return (
    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '1rem', fontSize: '0.8rem' }}>
      <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Kustom:</span>
      <input
        type="date"
        className="form-input"
        value={mood.moodStart}
        max={mood.moodEnd || undefined}
        onChange={(e) => mood.setMoodStart(e.target.value)}
        style={dateInputStyle}
      />
      <span>s/d</span>
      <input
        type="date"
        className="form-input"
        value={mood.moodEnd}
        min={mood.moodStart || undefined}
        onChange={(e) => mood.setMoodEnd(e.target.value)}
        style={dateInputStyle}
      />
      <button
        type="button"
        className={`btn ${mood.moodDaysRange === -1 ? 'btn-primary' : 'btn-secondary'}`}
        onClick={mood.applyCustomRange}
        style={{ fontSize: '0.75rem', padding: '0.3rem 0.75rem' }}
      >
        Terapkan
      </button>
      {mood.moodRangeError && <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{mood.moodRangeError}</span>}
    </div>
  );
}

function EmptyMoodState() {
  return (
    <div style={{ textAlign: 'center', padding: '2rem 1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)' }}>
      <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>📊</div>
      <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)' }}>
        Belum ada data refleksi mood siswa pada rentang waktu ini
      </p>
      <p style={{ margin: '0.35rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        Klik tombol mood di beranda (misal: Sedih, Cemas, atau Baik) untuk mencatat data awal.
      </p>
    </div>
  );
}

function MoodKpiCards({ stats }: Readonly<{ stats: MoodStatsResponse }>) {
  const topMood = stats.summary[0];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
      <div style={{ background: 'var(--primary-subtle)', border: '1px solid var(--primary-border)', padding: '1rem 1.25rem', borderRadius: 'var(--radius-sm)' }}>
        <div style={{ ...kpiLabelStyle, color: 'var(--primary)' }}>Total Refleksi Siswa</div>
        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary)', marginTop: '0.2rem' }}>
          {stats.total}{' '}
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>klik tercatat</span>
        </div>
      </div>

      {topMood && (
        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', padding: '1rem 1.25rem', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ ...kpiLabelStyle, color: 'var(--text-muted)' }}>Emosi Paling Sering Dirasakan</div>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 800,
              color: 'var(--text)',
              marginTop: '0.2rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span>{topMood.emoji}</span>
            <span>{topMood.label}</span>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-dim)', fontWeight: 600 }}>
              ({Math.round((topMood.total / stats.total) * 100)}%)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function MoodBarChart({ stats }: Readonly<{ stats: MoodStatsResponse }>) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
        Grafik Distribusi Agregat:
      </div>

      {stats.summary.map((item) => {
        const percentage = percentOf(item.total, stats.total);
        return (
          <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem', fontWeight: 700 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <span style={{ fontSize: '1.1rem' }}>{item.emoji}</span>
                <span>{item.label}</span>
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.825rem', fontFamily: 'monospace' }}>
                <strong style={{ color: 'var(--text)' }}>{item.total}</strong> ({percentage}%)
              </span>
            </div>

            <div style={{ width: '100%', height: '14px', background: 'var(--bg-elevated)', borderRadius: '9999px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${percentage}%`,
                  height: '100%',
                  background: item.color || 'var(--primary)',
                  borderRadius: '9999px',
                  transition: 'width 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MoodStatsBody({ loading, stats }: Readonly<{ loading: boolean; stats: MoodStatsResponse | null }>) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Memuat statistik grafik mood...
      </div>
    );
  }

  if (!stats || stats.total === 0) return <EmptyMoodState />;

  return (
    <div>
      <MoodKpiCards stats={stats} />
      <MoodBarChart stats={stats} />
    </div>
  );
}

// [PBI-16 READ] Widget Statistik Agregat Kondisi Emosional Siswa (Mood Tracker)
export default function MoodStatsWidget({ mood }: Readonly<{ mood: MoodStatsState }>) {
  return (
    <div
      style={{
        padding: '1.5rem',
        marginBottom: '2.5rem',
        background: '#ffffff',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <WidgetHeader moodDaysRange={mood.moodDaysRange} onSelectRange={mood.selectPresetRange} />
      {/* [PBI-16 UPDATE] Rentang tanggal kustom untuk grafik */}
      <CustomRangeControls mood={mood} />
      <MoodStatsBody loading={mood.moodLoading} stats={mood.moodStats} />
    </div>
  );
}
