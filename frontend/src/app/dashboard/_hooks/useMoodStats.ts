'use client';

import { useState } from 'react';
import { api, MoodStatsResponse } from '@/lib/api';
import { toIsoDate } from '../_components/dashboardUtils';

type DateParams = { start_date?: string; end_date?: string };

// [PBI-16 UPDATE] validasi rentang tanggal kustom; mengembalikan pesan error atau null
const validateCustomRange = (start: string, end: string): string | null => {
  if (!start || !end) return 'Isi tanggal mulai dan tanggal akhir.';
  if (end < start) return 'Tanggal akhir tidak boleh sebelum tanggal mulai.';
  return null;
};

const lastDaysParams = (days: number): DateParams => {
  if (days <= 0) return {};
  const start = new Date();
  start.setDate(start.getDate() - days);
  return { start_date: toIsoDate(start), end_date: toIsoDate(new Date()) };
};

// [PBI-16 READ + UPDATE] Statistik mood; days: 7/30/0(semua) atau -1 (rentang tanggal kustom)
export function useMoodStats() {
  const [moodStats, setMoodStats] = useState<MoodStatsResponse | null>(null);
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodDaysRange, setMoodDaysRange] = useState<number>(7);
  const [moodStart, setMoodStart] = useState('');
  const [moodEnd, setMoodEnd] = useState('');
  const [moodRangeError, setMoodRangeError] = useState<string | null>(null);

  const loadMoodStats = async (days: number = moodDaysRange, customStart = moodStart, customEnd = moodEnd) => {
    setMoodRangeError(null);

    let params: DateParams;
    if (days === -1) {
      const rangeError = validateCustomRange(customStart, customEnd);
      if (rangeError) {
        setMoodRangeError(rangeError);
        return;
      }
      params = { start_date: customStart, end_date: customEnd };
    } else {
      params = lastDaysParams(days);
    }

    setMoodLoading(true);
    try {
      setMoodStats(await api.getMoodStats(params));
    } catch {
      setMoodStats(null);
    } finally {
      setMoodLoading(false);
    }
  };

  const selectPresetRange = (days: number) => {
    setMoodDaysRange(days);
    loadMoodStats(days);
  };

  const applyCustomRange = () => {
    setMoodDaysRange(-1);
    loadMoodStats(-1, moodStart, moodEnd);
  };

  return {
    moodStats,
    moodLoading,
    moodDaysRange,
    moodStart,
    setMoodStart,
    moodEnd,
    setMoodEnd,
    moodRangeError,
    loadMoodStats,
    selectPresetRange,
    applyCustomRange,
  };
}

export type MoodStatsState = ReturnType<typeof useMoodStats>;
