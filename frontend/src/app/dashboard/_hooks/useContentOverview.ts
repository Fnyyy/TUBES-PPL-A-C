'use client';

import { useEffect, useState } from 'react';
import { api, Article, Faq } from '@/lib/api';

// Overview artikel edukasi
export function useArticlesOverview() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState(false);

  const loadArticles = async () => {
    setArticlesLoading(true);
    setArticlesError(false);
    try {
      const res = await api.getArticles();
      setArticles(res.data || []);
      setTotalArticles(res.total || 0);
    } catch {
      setArticlesError(true);
    } finally {
      setArticlesLoading(false);
    }
  };

  return { articles, totalArticles, articlesLoading, articlesError, loadArticles };
}

type FaqOverview = { faqs: Faq[]; total: number; active: number };

const fetchAdminFaqOverview = async (): Promise<FaqOverview> => {
  const [latest, active] = await Promise.all([
    // 4 FAQ teratas sesuai urutan, sekaligus ambil total semua FAQ
    api.getAdminFaqs({ per_page: 4 }),
    // Hanya butuh angka total FAQ aktif
    api.getAdminFaqs({ is_active: 1, per_page: 1 }),
  ]);
  return {
    faqs: latest.data?.data || [],
    total: latest.data?.total ?? 0,
    active: active.data?.total ?? 0,
  };
};

// Fallback ke endpoint publik /faqs bila login sebagai staf/konselor non-admin (403)
const fetchPublicFaqOverview = async (): Promise<FaqOverview> => {
  const pub = await api.getFaqs();
  const list = (pub.data || []).map((f) => ({ ...f, is_active: f.is_active ?? true }));
  return { faqs: list.slice(0, 4), total: list.length, active: list.length };
};

// Overview FAQ
export function useFaqOverview() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [totalFaqs, setTotalFaqs] = useState(0);
  const [activeFaqs, setActiveFaqs] = useState(0);
  const [faqsLoading, setFaqsLoading] = useState(true);
  const [faqsError, setFaqsError] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) return;

    const applyOverview = (overview: FaqOverview) => {
      setFaqs(overview.faqs);
      setTotalFaqs(overview.total);
      setActiveFaqs(overview.active);
    };

    const fetchFaqOverview = async () => {
      setFaqsLoading(true);
      setFaqsError(false);
      try {
        applyOverview(await fetchAdminFaqOverview());
      } catch {
        try {
          applyOverview(await fetchPublicFaqOverview());
        } catch {
          setFaqsError(true);
        }
      } finally {
        setFaqsLoading(false);
      }
    };

    fetchFaqOverview();
  }, []);

  return { faqs, totalFaqs, activeFaqs, faqsLoading, faqsError };
}
