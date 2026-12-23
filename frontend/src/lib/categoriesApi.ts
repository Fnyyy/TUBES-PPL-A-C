const API_BASE = "/api/admin/categories";

export interface CategoryItem {
  id: number;
  name: string;
  slug?: string | null;
  description?: string | null;
  is_active: boolean;
}

export interface CategoryPayload {
  name: string;
  slug?: string;
  description?: string;
  is_active?: boolean;
}

function getAuthHeaders(includeJson = false): Record<string, string> {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("youtheal_token")
      : null;

  return {
    Accept: "application/json",
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse<T>(
  res: Response,
  fallbackMessage: string,
): Promise<T> {
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      (data && (data.message || data.error)) ||
      `${fallbackMessage} (HTTP ${res.status})`;

    throw new Error(message);
  }

  return (data?.data ?? data) as T;
}

export async function getCategories(): Promise<CategoryItem[]> {
  const headers = getAuthHeaders();
  const hasToken = Boolean(headers.Authorization);

  let res = await fetch(
    hasToken ? API_BASE : "/api/categories",
    {
      cache: "no-store",
      headers,
    },
  );

  if (hasToken && (res.status === 401 || res.status === 403)) {
    res = await fetch("/api/categories", {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  }

  const result = await handleResponse<
    CategoryItem[] | { items?: CategoryItem[] }
  >(res, "Gagal memuat kategori");

  if (Array.isArray(result)) return result;

  return Array.isArray(result?.items) ? result.items : [];
}

export async function createCategory(
  payload: CategoryPayload,
): Promise<CategoryItem> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });

  return handleResponse<CategoryItem>(
    res,
    "Gagal menambahkan kategori",
  );
}

export async function updateCategory(
  id: number,
  payload: Partial<CategoryPayload>,
): Promise<CategoryItem> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });

  return handleResponse<CategoryItem>(
    res,
    "Gagal memperbarui kategori",
  );
}

export async function toggleCategoryStatus(
  id: number,
  isActive: boolean,
): Promise<CategoryItem> {
  return updateCategory(id, { is_active: isActive });
}

export async function deleteCategory(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  await handleResponse<unknown>(
    res,
    "Gagal menghapus kategori",
  );
}