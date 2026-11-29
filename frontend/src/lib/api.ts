
const API_BASE = '/api';

type FetchOptions = RequestInit & {
  params?: Record<string, string>;
};

async function request<T>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const { params, ...init } = options;

  let url = `${API_BASE}${endpoint}`;

  if (params) {
    const query = new URLSearchParams(params).toString();
    url += `?${query}`;
  }

  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('youtheal_token')
      : null;

  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(!(init.body instanceof FormData) && {
        'Content-Type': 'application/json',
      }),
      ...init.headers,
    },
    ...init,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);

    throw {
      status: res.status,
      data: body,
    };
  }

  return res.json();
}

export const api = {
  // ==========================================
  // PUBLIC
  // ==========================================

  getCategories: () =>
    request<{ id: number; name: string }[]>('/categories'),

  submitReport: (data: FormData) =>
    request<{ message: string; tracking_code: string }>('/reports', {
      method: 'POST',
      body: data,
    }),

  trackReport: (code: string) =>
    request<{ report: TrackResult }>(`/reports/track/${code}`),

  getArticles: () =>
    request<{ data: Article[] }>('/articles'),

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  login: (email: string, password: string) =>
    request<{ user: User; token: string }>('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    request<{ message: string }>('/logout', {
      method: 'POST',
    }),

  getMe: () =>
    request<{ user: User }>('/me'),

  // ==========================================
  // DASHBOARD LAPORAN
  // ==========================================

  getDashboardReports: (
    params?: {
      status?: string;
      search?: string;
    }
  ) =>
    request<{ data: DashboardReport[] }>('/dashboard/reports', {
      params,
    }),

  updateReportStatus: (id: number, status: string) =>
    request<{
      message: string;
      report: DashboardReport;
    }>(`/reports/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  respondToReport: (id: number, message: string) =>
    request<{
      message: string;
      response: unknown;
    }>(`/reports/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  // ==========================================
  // PBI-07: MANAJEMEN AKUN KONSELOR
  // ==========================================

  getCounselors: () =>
    request<{
      message: string;
      data: CounselorAccount[];
    }>('/v1/counselors'),

  getCounselor: (id: number) =>
    request<{
      data: CounselorAccount;
    }>(`/v1/counselors/${id}`),

  createCounselor: (data: {
    name: string;
    email: string;
    password: string;
    account_type: 'counselor' | 'partner_staff';
    institution: string;
    license_number?: string;
    availability?: string[];
  }) =>
    request<{
      message: string;
      data: CounselorAccount;
    }>('/v1/counselors', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateCounselor: (
    id: number,
    data: Partial<{
      name: string;
      email: string;
      password: string;
      account_type: 'counselor' | 'partner_staff';
      institution: string;
      license_number: string;
      availability: string[];
    }>
  ) =>
    request<{
      message: string;
      data: CounselorAccount;
    }>(`/v1/counselors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deactivateCounselor: (id: number) =>
    request<{
      message: string;
    }>(`/v1/counselors/${id}`, {
      method: 'DELETE',
    }),

  updateCounselorAvailability: (
    id: number,
    availability: string[]
  ) =>
    request<{
      message: string;
      data: CounselorAccount;
    }>(`/v1/counselors/${id}/availability`, {
      method: 'PATCH',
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
    }>('/v1/roles'),

  updateRolePermissions: (
    id: number,
    permissions: number[]
  ) =>
    request<{
      message: string;
      data: RoleAccess;
    }>(`/v1/roles/${id}/permissions`, {
      method: 'PUT',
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
    }>('/v1/activity-logs', {
      params,
    }),
};

// ==========================================
// TYPE DEFINITIONS
// ==========================================

export type TrackResult = {
  tracking_code: string;
  category: string;
  severity: string | null;
  description: string;
  status: 'Pending' | 'Investigating' | 'Ditanggapi';
  incident_date: string | null;
  incident_location: string | null;
  created_at: string;
  responses: {
    staff: string;
    message: string;
    created_at: string;
  }[];
};

export type DashboardReport = {
  id: number;
  tracking_code: string;
  category: {
    id: number;
    name: string;
  } | string;
  severity: string | null;
  perpetrator_name: string | null;
  incident_date: string | null;
  incident_location: string | null;
  description: string;
  photo_path: string | null;
  status: 'Pending' | 'Investigating' | 'Ditanggapi';
  created_at: string;
  responses?: {
    id: number;
    message: string;
    user?: {
      name: string;
    };
    created_at: string;
  }[];
};

export type Article = {
  id: number;
  title: string;
  excerpt: string;
  image_path: string | null;
  created_at: string;
};

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type CounselorAccount = {
  id: number;
  user_id: number;
  account_type: 'counselor' | 'partner_staff';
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

// PBI-08: Permission
export type RolePermission = {
  id: number;
  name: string;
  display_name: string;
  description: string | null;
};

// PBI-08: Role
export type RoleAccess = {
  id: number;
  name: string;
  display_name: string;
  description: string | null;
  permissions: RolePermission[];
};

// PBI-09: Activity Log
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

// PBI-09: Pagination Activity Log
export type ActivityLogPagination = {
  current_page: number;
  data: ActivityLog[];
  last_page: number;
  per_page: number;
  total: number;
};
