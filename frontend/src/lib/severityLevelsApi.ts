const API_BASE = "/api";

export interface SeverityLevelItem {
  id: number;
  name: string;
  level_order: number;
  badge_color?: string | null;
  description?: string | null;
  is_active: boolean;
}

export interface SeverityLevelPayload {
  name: string;
  level_order: number;
  badge_color?: string;
  description?: string;
  is_active?: boolean;
}

function getAuthHeaders(includeJson = false): Record<string, string> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("youtheal_token") : null;
  return {
    Accept: "application/json",
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse<T>(res: Response, fallbackMessage: string): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (data && (data.message || data.error)) || `${fallbackMessage} (HTTP ${res.status})`;
    throw new Error(message);
  }
  return (data?.data ?? data) as T;
}

export async function getSeverityLevels(): Promise<SeverityLevelItem[]> {
  const headers = getAuthHeaders();
  const hasToken = Boolean(headers.Authorization);
  let res = await fetch(
    `${API_BASE}${hasToken ? "/admin/severity-levels" : "/severity-levels"}`,
    {
      cache: "no-store",
      headers,
    }
  );
  if (hasToken && (res.status === 401 || res.status === 403)) {
    res = await fetch(`${API_BASE}/severity-levels`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  }
  const result = await handleResponse<
    SeverityLevelItem[] | { items?: SeverityLevelItem[] }
  >(res, "Gagal memuat tingkat keparahan");
  if (Array.isArray(result)) return result;
  return Array.isArray(result?.items) ? result.items : [];
}

export async function createSeverityLevel(
  payload: SeverityLevelPayload
): Promise<SeverityLevelItem> {
  const res = await fetch(`${API_BASE}/admin/severity-levels`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse<SeverityLevelItem>(res, "Gagal menambahkan tingkat keparahan");
}

export async function updateSeverityLevel(
  id: number,
  payload: Partial<SeverityLevelPayload>
): Promise<SeverityLevelItem> {
  const res = await fetch(`${API_BASE}/admin/severity-levels/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse<SeverityLevelItem>(res, "Gagal memperbarui tingkat keparahan");
}

export async function deleteSeverityLevel(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/severity-levels/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await handleResponse<unknown>(res, "Gagal menghapus tingkat keparahan");
}
