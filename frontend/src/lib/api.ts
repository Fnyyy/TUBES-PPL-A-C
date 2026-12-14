const API_BASE = '/api';

type FetchOptions = RequestInit & { params?: Record<string, string> };

async function request<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { params, ...init } = options;
  let url = `${API_BASE}${endpoint}`;

  if (params) {
    const query = new URLSearchParams(params).toString();
    url += `?${query}`;
  }

  const token = typeof window !== 'undefined' ? localStorage.getItem('youtheal_token') : null;

  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(!(init.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
    ...init,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw { status: res.status, data: body };
  }

  return res.json();
}

export type ArticlePayload = {
  title: string;
  excerpt: string;
  content: string;
  image_url?: string | null;
};

export const api = {
  // Public
  getCategories: () => request<{ id: number; name: string }[]>("/categories"),

  // [PBI-16 CREATE] Mood: ambil opsi aktif dari DB (dibutuhkan agar mood picker dinamis)
  getMoodOptions: () => request<MoodOption[]>('/mood-options'),
  // [PBI-16 CREATE] Mood: catat log anonim setiap klik mood siswa
  logMood: (mood_option_id: number) =>
    request<{ message: string }>('/mood-logs', {
      method: 'POST',
      body: JSON.stringify({ mood_option_id }),
    }),
  // [PBI-16 CREATE] Admin: tambah opsi mood baru
  adminCreateMoodOption: (data: { label: string; emoji: string; color?: string; sort_order?: number }) =>
    request<MoodOption>('/admin/mood-options', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  // [PBI-16 READ] Admin/Staff: ambil semua opsi mood (termasuk non-aktif)
  adminGetMoodOptions: () => request<MoodOption[]>('/admin/mood-options'),
  // [PBI-16 UPDATE] Admin: edit atau nonaktifkan opsi mood
  adminUpdateMoodOption: (id: number, data: Partial<MoodOption>) =>
    request<MoodOption>(`/admin/mood-options/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  // [PBI-16 DELETE] Admin: hapus opsi mood
  adminDeleteMoodOption: (id: number) =>
    request<{ message: string }>(`/admin/mood-options/${id}`, { method: 'DELETE' }),
  // [PBI-16 READ & UPDATE] Admin/Staff: statistik grafik mood dengan filter tanggal
  getMoodStats: (params?: { start_date?: string; end_date?: string }) =>
    request<MoodStatsResponse>('/admin/mood-stats', { params }),

  // [PBI-17 READ] Cari & baca riwayat catatan konseling
  getCounselingNotes: (params?: { search?: string; date?: string; page?: string }) =>
    request<Paginated<CounselingNote>>('/counseling-notes', { params }),
  getCounselingNote: (id: number) => request<CounselingNote>(`/counseling-notes/${id}`),
  // [PBI-17 CREATE] Tambah catatan rahasia setelah sesi
  createCounselingNote: (data: { student_name: string; session_date: string; content: string }) =>
    request<CounselingNote>('/counseling-notes', { method: 'POST', body: JSON.stringify(data) }),
  // [PBI-17 UPDATE] Tambah addendum (append-only)
  addCounselingAddendum: (id: number, content: string) =>
    request<CounselingNote>(`/counseling-notes/${id}/addendum`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  // [PBI-18 CRU] Booking Konseling (Publik & Staff)
  getBookingMeta: () => request<BookingMetaResponse>('/counselors'),
  createBooking: (data: CreateBookingPayload) =>
    request<{ message: string; booking_id: number; booking_code: string; booking: CounselingBooking }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getPublicBookings: (params?: { codes?: string; code?: string; status?: string }) =>
    request<{ data: CounselingBooking[] }>('/bookings', { params }),
  trackBooking: (identifier: string) =>
    request<{ booking: CounselingBooking }>(`/bookings/${encodeURIComponent(identifier)}`),
  // [PBI-18 UPDATE Siswa] Ajukan pembatalan booking
  cancelBooking: (identifier: string, reason?: string) =>
    request<{ message: string; booking: CounselingBooking }>(`/bookings/${encodeURIComponent(identifier)}/cancel`, {
      method: 'PUT',
      body: JSON.stringify(reason ? { reason } : {}),
    }),
  getAdminBookings: (params?: { status?: string; search?: string; date?: string; page?: string }) =>
    request<AdminBookingsResponse>('/admin/bookings', { params }),
  // [PBI-18 UPDATE Staff] Konfirmasi, reschedule, tandai Selesai, atau batalkan
  adminUpdateBooking: (id: number, data: UpdateBookingPayload) =>
    request<{ message: string; booking: CounselingBooking }>(`/admin/bookings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  submitReport: (data: FormData) =>
    request<{ message: string; tracking_code: string }>("/reports", {
      method: "POST",
      body: data,
    }),
  trackReport: (code: string) =>
    request<{ report: TrackResult }>(`/reports/track/${code}`),

  getArticles: () => request<{ data: Article[]; total: number }>("/articles"),

  createArticle: (data: ArticlePayload) =>
    request<{ message: string; data: Article }>("/articles", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateArticle: (id: number, data: ArticlePayload) =>
    request<{ message: string; data: Article }>(`/articles/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteArticle: (id: number) =>
    request<{ message: string }>(`/articles/${id}`, {
      method: "DELETE",
    }),

  // Kuis (PBI 13/14)
  getQuizQuestions: () =>
    request<{ data: SoalKuis[] }>('/kuis/soal', { cache: 'no-store' }),
  submitQuiz: (payload: QuizSubmitPayload) =>
    request<{ message: string; data: HasilKuis }>('/kuis/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Pengumuman publik & mitra (PBI 19)
  getActiveAnnouncements: () => request<{ data: Announcement[] }>('/announcements/active'),

  // Auth
  login: (email: string, password: string) =>
    request<{ user: User; token: string }>("/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ message: string }>("/logout", { method: "POST" }),
  getMe: () => request<{ user: User }>("/me"),

  // Admin: Soal Kuis (PBI 13)
  getAdminQuizQuestions: () =>
    request<{ data: SoalKuis[] }>('/admin/soal-kuis', { cache: 'no-store' }),
  createQuizQuestion: (data: SoalKuisInput) =>
    request<{ message: string; data: SoalKuis }>('/admin/soal-kuis', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateQuizQuestion: (id: number, data: Partial<SoalKuisInput>) =>
    request<{ message: string; data: SoalKuis }>(`/admin/soal-kuis/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteQuizQuestion: (id: number) =>
    request<{ message: string }>(`/admin/soal-kuis/${id}`, { method: 'DELETE' }),

  // Admin: Hasil & Statistik Kuis (PBI 14)
  getAdminQuizStats: (period: 'week' | 'month' | 'all' = 'all') =>
    request<HasilKuisStatistik>('/admin/hasil-kuis/statistik', {
      params: { period },
      cache: 'no-store',
    }),
  updateQuizResultCategory: (id: number, kategori_hasil: string) =>
    request<{ message: string; data: HasilKuis }>(`/admin/hasil-kuis/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ kategori_hasil }),
    }),
  deleteQuizResultsBefore: (before: string) =>
    request<{ message: string; deleted_count: number; before: string }>('/admin/hasil-kuis', {
      method: 'DELETE',
      params: { before },
    }),

  // Dashboard (Staff BK)
  getDashboardReports: (params?: { status?: string; search?: string }) =>
    request<{ data: DashboardReport[] }>("/dashboard/reports", { params }),
  updateReportStatus: (id: number, status: string) =>
    request<{ message: string; report: DashboardReport }>(
      `/reports/${id}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status }),
      },
    ),
  respondToReport: (id: number, message: string) =>
    request<{ message: string; response: unknown }>(`/reports/${id}/respond`, {
      method: "POST",
      body: JSON.stringify({ message }),
    }),

  // Admin Announcements
  getAdminAnnouncements: (params?: { status?: string; search?: string; category?: string }) =>
    request<{ data: Announcement[] }>('/admin/announcements', { params }),
  createAnnouncement: (payload: AnnouncementPayload) =>
    request<{ message: string; data: Announcement }>('/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAnnouncement: (id: number, payload: Partial<AnnouncementPayload>) =>
    request<{ message: string; data: Announcement }>(`/admin/announcements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteAnnouncement: (id: number) =>
    request<{ message: string }>(`/admin/announcements/${id}`, {
      method: 'DELETE',
    }),
};

export type TrackResult = {
  tracking_code: string;
  category: string;
  severity: string | null;
  description: string;
  status: 'Pending' | 'Investigating' | 'Ditanggapi';
  incident_date: string | null;
  incident_location: string | null;
  created_at: string;
  responses: { staff: string; message: string; created_at: string }[];
};

export type DashboardReport = {
  id: number;
  tracking_code: string;
  category: { id: number; name: string } | string;
  severity: string | null;
  perpetrator_name: string | null;
  incident_date: string | null;
  incident_location: string | null;
  description: string;
  photo_path: string | null;
  status: 'Pending' | 'Investigating' | 'Ditanggapi';
  created_at: string;
  responses?: { id: number; message: string; user?: { name: string }; created_at: string }[];
};

export type Article = {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  image_path: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type AnnouncementCategory = 'kampanye' | 'sekolah' | 'mitra' | 'umum';
export type AnnouncementStatus = 'active' | 'scheduled' | 'expired' | 'inactive';

export type Announcement = {
  id: number;
  title: string;
  content: string;
  category: AnnouncementCategory;
  partner_name: string | null;
  start_date: string;
  end_date: string;
  is_active: boolean;
  status: AnnouncementStatus;
  author?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type SoalKuis = {
  id_soal: number;
  pertanyaan: string;
  pilihan_a: string;
  pilihan_b: string;
  bobot_a: number;
  bobot_b: number;
  status: 'aktif' | 'nonaktif';
  urutan: number;
  kuisrekomendasi_id: number | null;
  created_at?: string;
  updated_at?: string;
};

export type AnnouncementPayload = {
  title: string;
  content: string;
  category?: AnnouncementCategory;
  partner_name?: string | null;
  start_date: string;
  end_date: string;
  is_active?: boolean;
};

export type SoalKuisInput = {
  pertanyaan: string;
  pilihan_a: string;
  pilihan_b: string;
  bobot_a: number;
  bobot_b: number;
  status: 'aktif' | 'nonaktif';
  urutan: number;
};

export type QuizSubmitPayload =
  | { answers: { id_soal: number; pilihan: 'a' | 'b' }[] }
  | { skor_total: number; skor_maksimal: number };

export type HasilKuis = {
  id: number;
  skor_total: number;
  skor_maksimal: number;
  kategori_hasil: string;
  kuisrekomendasi_id: number | null;
  tanggal: string;
};

export type HasilKuisBreakdown = {
  kategori: string;
  jumlah: number;
  persentase: number;
};

export type HasilKuisStatistik = {
  period: 'week' | 'month' | 'all';
  total: number;
  breakdown: HasilKuisBreakdown[];
  data: HasilKuis[];
};

// [PBI-16 CREATE] Tipe opsi mood dari DB
// [PBI-17] Tipe catatan konseling
export type CounselingAddendum = { content: string; added_by: string; added_at: string };

export type CounselingNote = {
  id: number;
  record_code: string;
  student_name: string;
  session_date: string;
  content: string;
  addendums: CounselingAddendum[];
  addendum_count: number;
  author: string | null;
  created_at: string;
};

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
};

// [PBI-18] Tipe Booking Konseling
export type BookingStatus = 'Menunggu' | 'Dikonfirmasi' | 'Selesai' | 'Dibatalkan';

export type CounselorOption = {
  id: number;
  name: string;
  role: string;
};

export type BookingMetaResponse = {
  counselors: CounselorOption[];
  session_modes: string[];
  time_slots: string[];
};

export type CreateBookingPayload = {
  student_name: string;
  student_contact?: string;
  session_mode: string;
  preferred_counselor_id?: number | null;
  requested_date: string;
  requested_slot: string;
  notes?: string;
};

export type CounselingBooking = {
  id: number;
  booking_code: string;
  student_name: string;
  student_contact: string | null;
  session_mode: string;
  preferred_counselor: string | null;
  requested_date: string;
  requested_slot: string;
  notes: string | null;
  status: BookingStatus;
  confirmed_date: string | null;
  confirmed_slot: string | null;
  staff_notes: string | null;
  handled_by: string | null;
  created_at: string;
};

export type BookingCounts = {
  all: number;
  Menunggu: number;
  Dikonfirmasi: number;
  Selesai: number;
  Dibatalkan: number;
};

export type AdminBookingsResponse = Paginated<CounselingBooking> & {
  counts: BookingCounts;
};

export type UpdateBookingPayload = {
  status: 'Dikonfirmasi' | 'Selesai' | 'Dibatalkan';
  confirmed_date?: string | null;
  confirmed_slot?: string | null;
  staff_notes?: string | null;
};

export type MoodOption = {
  id: number;
  label: string;
  emoji: string;
  color: string;
  is_active?: boolean;
  sort_order?: number;
};

// [PBI-16 READ] Tipe statistik agregat mood
export type MoodStatItem = {
  id: number;
  label: string;
  emoji: string;
  color: string;
  total: number;
};

export type MoodTrendItem = {
  date: string;
  label: string;
  color: string;
  total: number;
};

export type MoodStatsResponse = {
  summary: MoodStatItem[];
  trend: MoodTrendItem[];
  total: number;
};

export function extractApiError(err: unknown): string {
  const apiErr = err as {
    status?: number;
    data?: { message?: string; errors?: Record<string, string[]> };
  };

  if (apiErr?.data?.errors) {
    const first = Object.values(apiErr.data.errors).flat()[0];
    if (first) return first;
  }

  return apiErr?.data?.message || 'Terjadi kesalahan. Silakan coba lagi.';
}
