const API_BASE = "/api";

export interface CategoryItem {
  id: number;
  name: string;
  slug?: string;
  description?: string | null;
  is_active: boolean;
  reports_count?: number;
}

export interface CategoryPayload {
  name: string;
  description?: string;
  is_active?: boolean;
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

export async function getCategories(): Promise<CategoryItem[]> {
  const res = await fetch(`${API_BASE}/categories`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const result = await handleResponse<CategoryItem[] | { items?: CategoryItem[] }>(
    res,
    "Gagal memuat daftar kategori"
  );
  if (Array.isArray(result)) return result;
  return Array.isArray(result?.items) ? result.items : [];
}

export async function createCategory(payload: CategoryPayload): Promise<CategoryItem> {
  const res = await fetch(`${API_BASE}/categories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<CategoryItem>(res, "Gagal menambahkan kategori");
}

export async function updateCategory(
  id: number,
  payload: Partial<CategoryPayload>
): Promise<CategoryItem> {
  const res = await fetch(`${API_BASE}/categories/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<CategoryItem>(res, "Gagal memperbarui kategori");
}

export async function toggleCategoryStatus(
  id: number,
  isActive: boolean
): Promise<CategoryItem> {
  return updateCategory(id, { is_active: isActive });
}

export async function deleteCategory(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/categories/${id}`, {
    method: "DELETE",
    headers: { Accept: "application/json" },
  });
  await handleResponse<unknown>(res, "Gagal menghapus kategori");
}