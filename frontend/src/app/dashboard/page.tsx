'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, User } from '@/lib/api';
import AnnouncementManager from '@/components/AnnouncementManager';
import TestimonialManager from '@/components/TestimonialManager';
import StaticPageManager from '@/components/StaticPageManager';
import DashboardHeader from './_components/DashboardHeader';
import DashboardTabs, { DashboardTab } from './_components/DashboardTabs';
import MoodStatsWidget from './_components/MoodStatsWidget';
import ReportFilters from './_components/ReportFilters';
import ReportsTable from './_components/ReportsTable';
import ReportDetailModal from './_components/ReportDetailModal';
import { ArticlesOverview, FaqOverview } from './_components/ContentOverview';
import { useReports, ReportsState } from './_hooks/useReports';
import { useMoodStats, MoodStatsState } from './_hooks/useMoodStats';
import { useArticlesOverview, useFaqOverview } from './_hooks/useContentOverview';
import { useReportDetail } from './_hooks/useReportDetail';

const readStoredUser = (): User | null => {
  const storedUser = localStorage.getItem('youtheal_user');
  if (!storedUser) return null;
  try {
    return JSON.parse(storedUser);
  } catch {
    return null; // ignore parse error
  }
};

type ReportsTabProps = {
  reports: ReportsState;
  mood: MoodStatsState;
  articles: ReturnType<typeof useArticlesOverview>;
  faqs: ReturnType<typeof useFaqOverview>;
  detail: ReturnType<typeof useReportDetail>;
};

function ReportsTab({ reports, mood, articles, faqs, detail }: Readonly<ReportsTabProps>) {
  return (
    <>
      <MoodStatsWidget mood={mood} />
      <ReportFilters reports={reports} />
      <ReportsTable reports={reports} onOpen={detail.openReport} />
      <ArticlesOverview
        articles={articles.articles}
        total={articles.totalArticles}
        loading={articles.articlesLoading}
        error={articles.articlesError}
      />
      <FaqOverview
        faqs={faqs.faqs}
        total={faqs.totalFaqs}
        active={faqs.activeFaqs}
        loading={faqs.faqsLoading}
        error={faqs.faqsError}
      />
      {detail.selectedReport && <ReportDetailModal detail={detail} report={detail.selectedReport} />}
    </>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>('reports');

  const reports = useReports();
  const mood = useMoodStats();
  const articles = useArticlesOverview();
  const faqs = useFaqOverview();
  const detail = useReportDetail(() => {
    reports.reloadCurrentPage();
    reports.loadSummary();
  });

  useEffect(() => {
    if (!localStorage.getItem('youtheal_token')) {
      router.push('/login');
      return;
    }
    const storedUser = readStoredUser();
    if (storedUser) setUser(storedUser);
    reports.loadReports();
    reports.loadSummary();
    articles.loadArticles();
    mood.loadMoodStats(7);
  }, []);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('youtheal_token');
    localStorage.removeItem('youtheal_user');
    router.push('/login');
  };

  const isAdmin = user?.role === 'admin';

  const renderTabContent = () => {
    if (activeTab === 'announcements' && isAdmin) return <AnnouncementManager />;
    if (activeTab === 'static-pages' && isAdmin) return <StaticPageManager />;
    if (activeTab === 'testimonials') return <TestimonialManager />;
    return <ReportsTab reports={reports} mood={mood} articles={articles} faqs={faqs} detail={detail} />;
  };

  return (
    <div className="container" style={{ padding: '7rem 1.5rem 5rem' }}>
      <DashboardHeader user={user} onLogout={handleLogout} />
      <DashboardTabs activeTab={activeTab} isAdmin={isAdmin} onChange={setActiveTab} />
      {renderTabContent()}
    </div>
  );
}
