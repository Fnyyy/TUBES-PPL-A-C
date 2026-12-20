const API_BASE = "/api";

type FetchOptions = RequestInit & {
  params?: Record<string, string | number | boolean | undefined>;
};

export type ApiErrorBody = {
  message?: string;
  errors?: Record<string, string | string[]>;
};

function staticPageFormData(payload: StaticPagePayload, method?: 'PUT'): FormData {
  const formData = new FormData();
  formData.append('title', payload.title);
  formData.append('slug', payload.slug);
  formData.append('content', payload.content);
  if (payload.image) formData.append('image', payload.image);
  formData.append('status', payload.status ?? 'published');
  if (method) formData.append('_method', method);
  return formData;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly data: ApiErrorBody | null,
    message = data?.message || 'Terjadi kesalahan. Silakan coba lagi.',
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { params, ...init } = options;
  let url = `${API_BASE}${endpoint}`;

  if (params) {
    const queryParams = Object.entries(params)
      .filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined && entry[1] !== '')
      .map(([k, v]): [string, string] => [k, String(v)]);

    const query = new URLSearchParams(queryParams).toString();

    if (query) {
      url += `?${query}`;
    }
  }

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("youtheal_token")
      : null;

  const isFormData =
    typeof FormData !== 'undefined' && init.body instanceof FormData;

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(!isFormData && { 'Content-Type': 'application/json' }),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, null, 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.');
  }

  const responseText = await res.text();
  const contentType = res.headers.get('content-type') || '';
  let body: unknown = null;
  if (responseText) {
    if (contentType.includes('application/json') || contentType.includes('+json')) {
      try {
        body = JSON.parse(responseText);
      } catch {
        body = null;
      }
    }
  }

  if (!res.ok) {
    if (
      res.status === 401 &&
      token &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/login')
    ) {
      localStorage.removeItem('youtheal_token');
      localStorage.removeItem('youtheal_user');
      window.location.href = '/login';
    }
    const errorBody = isApiErrorBody(body) ? body : null;
    throw new ApiError(res.status, errorBody);
  }

  if (res.status === 204 || !responseText) return undefined as T;
  if (body === null) throw new ApiError(res.status, null, 'Server mengirim respons yang tidak valid.');
  return body as T;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (candidate.message === undefined || typeof candidate.message === 'string')
    && (candidate.errors === undefined || typeof candidate.errors === 'object' && candidate.errors !== null);
}


// ==========================================
// PBI-23: RENCANA KEAMANAN PRIBADI
// ==========================================

export type SafetyPlanPayload = {
  warning_signs: string;
  coping_strategies: string;
  trusted_people: string;
  safe_places: string;
};

export type SafetyPlan = SafetyPlanPayload & {
  id: number;
  created_at: string;
  updated_at: string;
};

export type SafetyPlanCreateResponse = {
  message: string;
  access_token: string;
  safety_plan: SafetyPlan;
};

export type SafetyPlanResponse = {
  message?: string;
  safety_plan: SafetyPlan;
};
export type ArticlePayload = {
  title: string;
  excerpt: string;
  content: string;
  image_url?: string | null;
  tags?: number[];
};

export const api = {
  // ==========================================
  // PBI-23: RENCANA KEAMANAN PRIBADI
  // ==========================================

  createSafetyPlan: (data: SafetyPlanPayload) =>
    request<SafetyPlanCreateResponse>("/safety-plans", {
      method: "POST",
      body: JSON.stringify(data),
      cache: "no-store",
    }),

  getSafetyPlan: (accessToken: string) =>
    request<SafetyPlanResponse>("/safety-plans", {
      method: "GET",
      headers: {
        "X-Safety-Plan-Token": accessToken,
      },
      cache: "no-store",
    }),

  updateSafetyPlan: (
    accessToken: string,
    data: Partial<SafetyPlanPayload>,
  ) =>
    request<{ message: string; safety_plan: SafetyPlan }>("/safety-plans", {
      method: "PUT",
      headers: {
        "X-Safety-Plan-Token": accessToken,
      },
      body: JSON.stringify(data),
      cache: "no-store",
    }),

  deleteSafetyPlan: (accessToken: string) =>
    request<{ message: string }>("/safety-plans", {
      method: "DELETE",
      headers: {
        "X-Safety-Plan-Token": accessToken,
      },
      cache: "no-store",
    }),

  // Public
  getCategories: () =>
    request<{ data: { id: number; name: string; is_active?: boolean }[] }>(
      "/categories",
    ),

  // [PBI-16 CREATE] Mood: ambil opsi aktif dari DB (dibutuhkan agar mood picker dinamis)
  getMoodOptions: () => request<MoodOption[]>("/mood-options"),
  // [PBI-16 CREATE] Mood: catat log anonim setiap klik mood siswa
  logMood: (mood_option_id: number) =>
    request<{ message: string }>("/mood-logs", {
      method: "POST",
      body: JSON.stringify({ mood_option_id }),
    }),
  // [PBI-16 CREATE] Admin: tambah opsi mood baru
  adminCreateMoodOption: (data: {
    label: string;
    emoji: string;
    color?: string;
    sort_order?: number;
  }) =>
    request<MoodOption>("/admin/mood-options", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  // [PBI-16 READ] Admin/Staff: ambil semua opsi mood (termasuk non-aktif)
  adminGetMoodOptions: () => request<MoodOption[]>("/admin/mood-options"),
  // [PBI-16 UPDATE] Admin: edit atau nonaktifkan opsi mood
  adminUpdateMoodOption: (id: number, data: Partial<MoodOption>) =>
    request<MoodOption>(`/admin/mood-options/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  // [PBI-16 DELETE] Admin: hapus opsi mood
  adminDeleteMoodOption: (id: number) =>
    request<{ message: string }>(`/admin/mood-options/${id}`, {
      method: "DELETE",
    }),
  // [PBI-16 READ & UPDATE] Admin/Staff: statistik grafik mood dengan filter tanggal
  getMoodStats: (params?: { start_date?: string; end_date?: string }) =>
    request<MoodStatsResponse>("/admin/mood-stats", { params }),

  // [PBI-17 READ] Cari & baca riwayat catatan konseling
  getCounselingNotes: (params?: {
    search?: string;
    date?: string;
    page?: string;
  }) => request<Paginated<CounselingNote>>("/counseling-notes", { params }),
  getCounselingNote: (id: number) =>
    request<CounselingNote>(`/counseling-notes/${id}`),
  // [PBI-17 CREATE] Tambah catatan rahasia setelah sesi
  createCounselingNote: (data: {
    student_name: string;
    session_date: string;
    content: string;
  }) =>
    request<CounselingNote>("/counseling-notes", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  // [PBI-17 UPDATE] Tambah addendum (append-only)
  addCounselingAddendum: (id: number, content: string) =>
    request<CounselingNote>(`/counseling-notes/${id}/addendum`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),

  // [PBI-18 CRU] Booking Konseling (Publik & Staff)
  getBookingMeta: () => request<BookingMetaResponse>("/counselors"),
  createBooking: (data: CreateBookingPayload) =>
    request<{
      message: string;
      booking_id: number;
      booking_code: string;
      booking: CounselingBooking;
    }>("/bookings", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getPublicBookings: (params?: {
    codes?: string;
    code?: string;
    status?: string;
  }) => request<{ data: CounselingBooking[] }>("/bookings", { params }),
  trackBooking: (identifier: string) =>
    request<{ booking: CounselingBooking }>(
      `/bookings/${encodeURIComponent(identifier)}`,
    ),
  // [PBI-18 UPDATE Siswa] Ajukan pembatalan booking
  cancelBooking: (identifier: string, reason?: string) =>
    request<{ message: string; booking: CounselingBooking }>(
      `/bookings/${encodeURIComponent(identifier)}/cancel`,
      {
        method: "PUT",
        body: JSON.stringify(reason ? { reason } : {}),
      },
    ),
  getAdminBookings: (params?: {
    status?: string;
    search?: string;
    date?: string;
    page?: string;
  }) => request<AdminBookingsResponse>("/admin/bookings", { params }),
  // [PBI-18 UPDATE Staff] Konfirmasi, reschedule, tandai Selesai, atau batalkan
  adminUpdateBooking: (id: number, data: UpdateBookingPayload) =>
    request<{ message: string; booking: CounselingBooking }>(
      `/admin/bookings/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
    ),

  submitReport: (data: FormData) =>
    request<{ message: string; tracking_code: string }>("/reports", {
      method: "POST",
      body: data,
    }),
  trackReport: (code: string) =>
    request<{ report: TrackResult }>(`/reports/track/${code}`),
  // PBI-01: daftar sekolah/institusi mitra aktif
  getInstitutions: () =>
    request<{ data: PartnerInstitution[] }>("/institutions"),

  getArticles: (
    params: {
      page?: number;
      per_page?: number;
      search?: string;
      tag?: string;
    } = {},
  ) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    const qs = query.toString();

    return request<ArticleListResponse>(`/articles${qs ? `?${qs}` : ""}`);
  },

  getTags: () => request<{ data: Tag[] }>("/tags"),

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
    request<{ data: SoalKuis[] }>("/kuis/soal", { cache: "no-store" }),
  submitQuiz: (payload: QuizSubmitPayload) =>
    request<{ message: string; data: HasilKuis }>("/kuis/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getPublicRekomendasi: (hasil?: string) =>
    request<{ data: RekomendasiKuis | null }>("/rekomendasi-kuis", {
      ...(hasil ? { params: { hasil } } : {}),
      cache: "no-store",
    }),

  // Pengumuman publik & mitra (PBI 19)
  getActiveAnnouncements: () =>
    request<{ data: Announcement[] }>("/announcements/active"),

  // Testimoni / Cerita Keberhasilan (PBI 20)
  getTestimonials: () =>
    request<TestimonialListResponse>("/testimonials", { cache: "no-store" }),

  // Halaman Statis (PBI 21)
  getPublicStaticPages: () =>
    request<{ data: StaticPageSummary[] }>("/pages", { cache: "no-store" }),
  getStaticPageBySlug: (slug: string) =>
    request<{ data: StaticPage }>(`/pages/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    }),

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
    request<{ data: SoalKuis[] }>("/admin/soal-kuis", { cache: "no-store" }),
  createQuizQuestion: (data: SoalKuisInput) =>
    request<{ message: string; data: SoalKuis }>("/admin/soal-kuis", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateQuizQuestion: (id: number, data: Partial<SoalKuisInput>) =>
    request<{ message: string; data: SoalKuis }>(`/admin/soal-kuis/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteQuizQuestion: (id: number) =>
    request<{ message: string }>(`/admin/soal-kuis/${id}`, {
      method: "DELETE",
    }),

  // Admin: Hasil & Statistik Kuis (PBI 14)
  getAdminQuizStats: (period: "week" | "month" | "all" = "all") =>
    request<HasilKuisStatistik>("/admin/hasil-kuis/statistik", {
      params: { period },
      cache: "no-store",
    }),
  updateQuizResultCategory: (id: number, kategori_hasil: string) =>
    request<{ message: string; data: HasilKuis }>(`/admin/hasil-kuis/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ kategori_hasil }),
    }),
  deleteQuizResultsBefore: (before: string) =>
    request<{ message: string; deleted_count: number; before: string }>(
      "/admin/hasil-kuis",
      {
        method: "DELETE",
        params: { before },
      },
    ),

  // Admin: Pesan Rekomendasi Hasil Kuis (PBI 15)
  getAdminRekomendasi: () =>
    request<{ data: RekomendasiKuis[] }>("/admin/rekomendasi-kuis", {
      cache: "no-store",
    }),
  createRekomendasi: (data: RekomendasiKuisInput) =>
    request<{ message: string; data: RekomendasiKuis }>(
      "/admin/rekomendasi-kuis",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    ),
  updateRekomendasi: (id: number, data: Partial<RekomendasiKuisInput>) =>
    request<{ message: string; data: RekomendasiKuis }>(
      `/admin/rekomendasi-kuis/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    ),
  deleteRekomendasi: (id: number) =>
    request<{ message: string }>(`/admin/rekomendasi-kuis/${id}`, {
      method: "DELETE",
    }),

  // Dashboard (Staff BK)
  getDashboardReports: (params?: DashboardReportFilters) =>
    request<PaginatedReports>("/dashboard/reports", { params }),
  // PBI-01: ringkasan statistik laporan (terbatas sesuai role konselor)
  getReportSummary: () =>
    request<ReportSummary>("/dashboard/reports/summary", { cache: "no-store" }),
  // PBI-01: unduh CSV laporan sesuai filter aktif lewat fetch Bearer (bukan tautan publik)
  exportReportsCsv: async (
    params?: Omit<DashboardReportFilters, "page">,
  ): Promise<Blob> => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("youtheal_token")
        : null;
    const query = new URLSearchParams(
      Object.entries(params ?? {}).map(([k, v]) => [k, String(v)]),
    ).toString();
    const res = await fetch(
      `${API_BASE}/dashboard/reports/export${query ? `?${query}` : ""}`,
      {
        headers: {
          Accept: "text/csv",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: "no-store",
      },
    );
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw { status: res.status, data: body };
    }
    return res.blob();
  },
  // PBI-03: detail laporan + riwayat tanggapan (termasuk memo internal)
  getReportDetail: (id: number) =>
    request<{ data: DashboardReport }>(`/reports/${id}`, { cache: "no-store" }),
  // PBI-02: ambil file bukti lewat endpoint terautentikasi (bukan URL publik)
  getReportEvidence: async (id: number): Promise<Blob> => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("youtheal_token")
        : null;
    const res = await fetch(`${API_BASE}/reports/${id}/evidence`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw { status: res.status, data: body };
    }
    return res.blob();
  },
  updateReportStatus: (id: number, status: string) =>
    request<{ message: string; report: DashboardReport }>(
      `/reports/${id}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status }),
      },
    ),
  // PBI-03: isInternal = memo rujukan internal (tidak terlihat oleh pelapor)
  respondToReport: (id: number, message: string, isInternal = false) =>
    request<{ message: string; response: ReportResponseItem }>(
      `/reports/${id}/respond`,
      {
        method: "POST",
        body: JSON.stringify({ message, is_internal: isInternal }),
      },
    ),

  // Admin Announcements
  getAdminAnnouncements: (params?: {
    status?: string;
    search?: string;
    category?: string;
    trash?: number;
  }) => request<{ data: Announcement[] }>("/admin/announcements", { params }),
  createAnnouncement: (payload: AnnouncementPayload) =>
    request<{ message: string; data: Announcement }>("/admin/announcements", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAnnouncement: (id: number, payload: Partial<AnnouncementPayload>) =>
    request<{ message: string; data: Announcement }>(
      `/admin/announcements/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    ),
  deleteAnnouncement: (id: number) =>
    request<{ message: string }>(`/admin/announcements/${id}`, {
      method: "DELETE",
    }),
  restoreAnnouncement: (id: number) => request<{ message: string }>(`/admin/announcements/${id}/restore`, { method: 'POST' }),
  permanentlyDeleteAnnouncement: (id: number) => request<{ message: string }>(`/admin/announcements/${id}/permanent`, { method: 'DELETE' }),

  // Staff Testimonials (PBI 20)
  getStaffTestimonials: (params?: { search?: string; trash?: number; status?: TestimonialStatus }) =>
    request<TestimonialListResponse>("/staff/testimonials", {
      params,
      cache: "no-store",
    }),
  createTestimonial: (payload: TestimonialPayload) =>
    request<TestimonialMutationResponse>("/staff/testimonials", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateTestimonial: (id: number, payload: Partial<TestimonialPayload>) =>
    request<TestimonialMutationResponse>(`/staff/testimonials/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteTestimonial: (id: number) =>
    request<{ message: string }>(`/staff/testimonials/${id}`, {
      method: "DELETE",
    }),
  restoreTestimonial: (id: number) =>
    request<TestimonialMutationResponse>(`/staff/testimonials/${id}/restore`, {
      method: "POST",
    }),
  permanentlyDeleteTestimonial: (id: number) =>
    request<{ message: string }>(`/staff/testimonials/${id}/permanent`, {
      method: "DELETE",
    }),
  emptyTestimonialTrash: () =>
    request<{ message: string; deleted_count: number }>(
      "/staff/testimonials/trash",
      {
        method: "DELETE",
      },
    ),

  // Admin Static Pages (PBI 21)
  getAdminStaticPages: (params?: { search?: string; trash?: number }) =>
    request<{ data: StaticPage[] }>("/admin/pages", {
      params,
      cache: "no-store",
    }),
  createStaticPage: (payload: StaticPagePayload) =>
    request<{ message: string; data: StaticPage }>("/admin/pages", {
      method: "POST",
      body: staticPageFormData(payload),
    }),
  updateStaticPage: (id: number, payload: StaticPagePayload) =>
    request<{ message: string; data: StaticPage }>(`/admin/pages/${id}`, {
      method: "POST",
      body: staticPageFormData(payload, "PUT"),
    }),
  getStaticPageRevisions: (id: number) =>
    request<{ data: StaticPageRevision[] }>(`/admin/pages/${id}/revisions`, {
      cache: "no-store",
    }),
  restoreStaticPageRevision: (id: number, revisionId: number) =>
    request<{ message: string; data: StaticPage }>(`/admin/pages/${id}/revisions/${revisionId}/restore`, {
      method: "POST",
    }),
  deleteStaticPage: (id: number) =>
    request<{ message: string }>(`/admin/pages/${id}`, {
      method: "DELETE",
    }),
  restoreStaticPage: (id: number) => request<{ message: string }>(`/admin/pages/${id}/restore`, { method: 'POST' }),
  permanentlyDeleteStaticPage: (id: number) => request<{ message: string }>(`/admin/pages/${id}/permanent`, { method: 'DELETE' }),

  // ==========================================
  // PBI-07: MANAJEMEN AKUN KONSELOR
  // ==========================================

  getCounselors: () =>
    request<{
      message: string;
      data: CounselorAccount[];
    }>("/v1/counselors"),

  getCounselor: (id: number) =>
    request<{
      data: CounselorAccount;
    }>(`/v1/counselors/${id}`),

  createCounselor: (data: {
    name: string;
    email: string;
    password: string;
    account_type: "counselor" | "partner_staff";
    institution: string;
    license_number?: string;
    availability?: string[];
  }) =>
    request<{
      message: string;
      data: CounselorAccount;
    }>("/v1/counselors", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateCounselor: (
    id: number,
    data: Partial<{
      name: string;
      email: string;
      password: string;
      account_type: "counselor" | "partner_staff";
      institution: string;
      license_number: string;
      availability: string[];
    }>,
  ) =>
    request<{
      message: string;
      data: CounselorAccount;
    }>(`/v1/counselors/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deactivateCounselor: (id: number) =>
    request<{
      message: string;
    }>(`/v1/counselors/${id}`, {
      method: "DELETE",
    }),

  // PBI-01: pengelolaan institusi mitra (Super Admin, permission institutions.manage)
  getManagedInstitutions: (
    filters: { search?: string; is_active?: "1" | "0" } = {},
  ) => {
    const params: Record<string, string> = {};
    if (filters.search) params.search = filters.search;
    if (filters.is_active) params.is_active = filters.is_active;
    return request<{ data: ManagedInstitution[] }>("/v1/institutions", {
      params,
    });
  },

  createInstitution: (data: InstitutionPayload) =>
    request<{ data: ManagedInstitution }>("/v1/institutions", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateInstitution: (id: number, data: Partial<InstitutionPayload>) =>
    request<{ data: ManagedInstitution }>(`/v1/institutions/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deactivateInstitution: (id: number) =>
    request<{ data: ManagedInstitution }>(`/v1/institutions/${id}/deactivate`, {
      method: "PATCH",
    }),

  updateCounselorAvailability: (id: number, availability: string[]) =>
    request<{
      message: string;
      data: CounselorAccount;
    }>(`/v1/counselors/${id}/availability`, {
      method: "PATCH",
      body: JSON.stringify({ availability }),
    }),

  // ==========================================
  // PBI-08: MANAJEMEN ROLE DAN HAK AKSES
  // ==========================================

  getRoles: () =>
    request<{
      message: string;
      data: RoleAccess[];
      permissions: RolePermission[];
    }>("/v1/roles"),

  updateRolePermissions: (id: number, permissions: number[]) =>
    request<{
      message: string;
      data: RoleAccess;
    }>(`/v1/roles/${id}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    }),

  // ==========================================
  // PBI-09: RIWAYAT AKTIVITAS
  // ==========================================

  getActivityLogs: (params?: {
    page?: string;
    action?: string;
    user?: string;
  }) =>
    request<{
      message: string;
      data: ActivityLogPagination;
    }>("/v1/activity-logs", {
      params,
    }),

  // ==========================================
  // PBI-22: MANAJEMEN PEER SUPPORTER
  // ==========================================

  getPeerSupporters: (params?: {
    page?: string;
    search?: string;
    verification_status?: string;
    is_active?: string;
  }) =>
    request<{
      message: string;
      data: PeerSupporterPagination;
    }>("/v1/peer-supporters", {
      params,
    }),

  getPeerSupporter: (id: number) =>
    request<{
      data: PeerSupporter;
    }>(`/v1/peer-supporters/${id}`),

  createPeerSupporter: (data: {
    name: string;
    email: string;
    phone: string;
    institution: string;
    motivation: string;
    code_of_conduct_accepted: boolean;
  }) =>
    request<{
      message: string;
      data: PeerSupporter;
    }>("/v1/peer-supporters", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updatePeerSupporter: (
    id: number,
    data: Partial<{
      name: string;
      email: string;
      phone: string;
      institution: string;
      motivation: string;
    }>,
  ) =>
    request<{
      message: string;
      data: PeerSupporter;
    }>(`/v1/peer-supporters/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  updatePeerSupporterStatus: (
    id: number,
    data: {
      verification_status?: "pending" | "verified" | "rejected";
      is_active?: boolean;
    },
  ) =>
    request<{
      message: string;
      data: PeerSupporter;
    }>(`/v1/peer-supporters/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deletePeerSupporter: (id: number) =>
    request<{
      message: string;
    }>(`/v1/peer-supporters/${id}`, {
      method: "DELETE",
    }),

  // ==========================================
  // PBI-12: FAQ & KNOWLEDGE BASE
  // ==========================================
  getFaqs: (params?: { category?: string }) =>
    request<{ message: string; data: Faq[] }>("/faqs", { params }),

  getAdminFaqs: (params?: {
    search?: string;
    category?: string;
    is_active?: number;
    per_page?: number;
    page?: number;
  }) =>
    request<{ message: string; data: PaginatedFaqs }>("/admin/faqs", {
      params,
      cache: "no-store",
    }),

  createFaq: (data: FaqPayload) =>
    request<{ message: string; data: Faq }>("/admin/faqs", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateFaq: (id: number, data: Partial<FaqPayload>) =>
    request<{ message: string; data: Faq }>(`/admin/faqs/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteFaq: (id: number) =>
    request<{ message: string }>(`/admin/faqs/${id}`, { method: "DELETE" }),

  // ==========================================
  // PBI-11: TAG ARTIKEL DAN FAQ
  // ==========================================
  getAdminTags: () => request<{ data: Tag[] }>("/admin/tags"),

  createTag: (data: { name: string }) =>
    request<{ message: string; data: Tag }>("/admin/tags", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateTag: (id: number, data: { name: string }) =>
    request<{ message: string; data: Tag }>(`/admin/tags/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteTag: (id: number) =>
    request<{ message: string }>(`/admin/tags/${id}`, {
      method: "DELETE",
    }),
};

export type TrackResult = {
  tracking_code: string;
  // PBI-01: kanal & pihak penangan laporan
  source?: ReportSource;
  handled_by?: string;
  category: string;
  severity: string | null;
  description: string;
  status: "Pending" | "Investigating" | "Ditanggapi";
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
  status: "Pending" | "Investigating" | "Ditanggapi";
  created_at: string;
  // PBI-01: kanal pelaporan
  source?: ReportSource;
  institution_id?: number | null;
  institution?: { id: number; name: string } | null;
  responses?: ReportResponseItem[];
};

export type ReportSource = "public" | "school";

export type ReportSort = "latest" | "priority";

export type Faq = {
  id: number;
  question: string;
  answer: string;
  tags?: Tag[];
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type FaqPayload = {
  question: string;
  answer: string;
  category?: string | null;
  sort_order?: number;
  is_active?: boolean;
  tags?: number[];
};

export type PaginatedFaqs = {
  data: Faq[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export interface Tag {
  id: number;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface ArticleListResponse {
  data: Article[];
  current_page: number;
  last_page: number;
  total: number;
}

export type DashboardReportFilters = {
  status?: string;
  search?: string;
  source?: ReportSource;
  severity?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  // PBI-01: 'priority' = darurat dulu, 'latest' = terbaru (default server)
  sort?: ReportSort;
};

// PBI-01: bentuk respons paginate() Laravel untuk daftar laporan dashboard
export type PaginatedReports = {
  data: DashboardReport[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

// PBI-01: ringkasan statistik laporan untuk kartu dashboard
export type ReportSummary = {
  total: number;
  by_status: { Pending: number; Investigating: number; Ditanggapi: number };
  by_source: { public: number; school: number };
  by_severity: { Ringan: number; Sedang: number; Parah: number };
  last_7_days: number;
};

// PBI-03: tanggapan untuk pelapor atau memo rujukan internal
export type ReportResponseItem = {
  id: number;
  message: string;
  is_internal?: boolean;
  user?: { name: string };
  created_at: string;
};

// PBI-01: institusi mitra untuk laporan terafiliasi sekolah
export type PartnerInstitution = {
  id: number;
  name: string;
  institution_type: string;
};

export type InstitutionType = 'school' | 'university' | 'other';

// PBI-01: institusi mitra untuk halaman pengelolaan (termasuk yang nonaktif)
export type ManagedInstitution = {
  id: number;
  name: string;
  code: string;
  institution_type: InstitutionType;
  address: string | null;
  is_active: boolean;
  reports_count?: number;
};

export type InstitutionPayload = {
  name: string;
  code: string;
  institution_type: InstitutionType;
  address?: string | null;
  is_active?: boolean;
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
  tags?: Tag[];
};

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type AnnouncementCategory = "kampanye" | "sekolah" | "mitra" | "umum";
export type AnnouncementStatus =
  | "active"
  | "scheduled"
  | "expired"
  | "inactive";
export type AnnouncementPriority = 'normal' | 'important' | 'urgent';

export type Announcement = {
  id: number;
  title: string;
  content: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  partner_name: string | null;
  start_date: string;
  release_at?: string | null;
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
  status: "aktif" | "nonaktif";
  urutan: number;
  kuisrekomendasi_id: number | null;
  created_at?: string;
  updated_at?: string;
};

export type AnnouncementPayload = {
  title: string;
  content: string;
  category?: AnnouncementCategory;
  priority?: AnnouncementPriority;
  partner_name?: string | null;
  start_date: string;
  release_at?: string | null;
  end_date: string;
  is_active?: boolean;
};

export type TestimonialStatus = 'published' | 'scheduled' | 'draft';

export type TestimonialListResponse = {
  data: Testimonial[];
};

export type TestimonialMutationResponse = {
  message: string;
  data: Testimonial;
};

export type Testimonial = {
  id: number;
  author_alias: string;
  content: string;
  published_at: string;
  publish_at?: string | null;
  status?: TestimonialStatus;
  featured: boolean;
  deleted_at?: string | null;
  author?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type TestimonialPayload = {
  author_alias: string;
  content: string;
  published_at: string;
  publish_at?: string;
  featured?: boolean;
  is_draft?: boolean;
};

export type StaticPageSummary = {
  id: number;
  title: string;
  slug: string;
  is_mandatory: boolean;
  updated_at?: string | null;
};

export type StaticPage = {
  id: number;
  title: string;
  slug: string;
  content: string;
  image_url?: string | null;
  is_mandatory: boolean;
  is_published: boolean;
  draft_revision?: StaticPageRevision | null;
  author?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type StaticPageRevision = {
  id: number;
  version: number;
  title: string;
  slug: string;
  content: string;
  has_image: boolean;
  status: 'draft' | 'published' | 'superseded';
  author?: string | null;
  published_at?: string | null;
  created_at?: string | null;
};

export type StaticPagePayload = {
  title: string;
  slug: string;
  content: string;
  image?: File | null;
  status?: 'draft' | 'published';
};

export type SoalKuisInput = {
  pertanyaan: string;
  pilihan_a: string;
  pilihan_b: string;
  bobot_a: number;
  bobot_b: number;
  status: "aktif" | "nonaktif";
  urutan: number;
};

export type QuizSubmitPayload =
  | { answers: { id_soal: number; pilihan: "a" | "b" }[] }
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
  period: "week" | "month" | "all";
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

export const KATEGORI_HASIL_OPTIONS = [
  'Indikasi Kuat Perundungan',
  'Kemungkinan Konflik Interpersonal',
] as const;

export type RekomendasiKuis = {
  id: number;
  hasil: string;
  judul: string | null;
  pesan: string;
  cta_label: string | null;
  cta_url: string | null;
  status: 'aktif' | 'nonaktif';
  created_at?: string;
  updated_at?: string;
};

export type RekomendasiKuisInput = {
  hasil: string;
  judul: string | null;
  pesan: string;
  cta_label: string | null;
  cta_url: string | null;
  status: 'aktif' | 'nonaktif';
};

export function extractApiError(err: unknown): string {
  const apiErr = err as { status?: number; data?: ApiErrorBody | null; message?: string };

  if (apiErr?.data?.errors) {
    const first = Object.values(apiErr.data.errors)
      .flatMap((messages) => Array.isArray(messages) ? messages : [messages])
      .find((message): message is string => typeof message === 'string' && message.length > 0);
    if (first) return first;
  }

  return apiErr?.data?.message || apiErr?.message || 'Terjadi kesalahan. Silakan coba lagi.';
}

export type CounselorAccount = {
  id: number;
  user_id: number;
  account_type: "counselor" | "partner_staff";
  institution: string;
  license_number: string | null;
  availability: string[] | null;
  is_active: boolean;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
};

// ==========================================
// PBI-08: ROLE DAN PERMISSION
// ==========================================

export type RolePermission = {
  id: number;
  name: string;
  display_name: string;
  description: string | null;
};

export type RoleAccess = {
  id: number;
  name: string;
  display_name: string;
  description: string | null;
  permissions: RolePermission[];
};

// ==========================================
// PBI-09: ACTIVITY LOG
// ==========================================

export type ActivityLog = {
  id: number;
  user_id: number | null;
  action: string;
  description: string | null;
  subject_type: string | null;
  subject_id: number | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  user: {
    id: number;
    name: string;
    email: string;
  } | null;
};

export type ActivityLogPagination = {
  current_page: number;
  data: ActivityLog[];
  last_page: number;
  per_page: number;
  total: number;
};

// ==========================================
// PBI-22: PEER SUPPORTER
// ==========================================

export type PeerSupporter = {
  id: number;
  name: string;
  email: string;
  phone: string;
  institution: string;
  motivation: string;
  code_of_conduct_accepted: boolean;
  accepted_at: string | null;
  verification_status: 'pending' | 'verified' | 'rejected';
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PeerSupporterPagination = {
  current_page: number;
  data: PeerSupporter[];
  last_page: number;
  per_page: number;
  total: number;
};

