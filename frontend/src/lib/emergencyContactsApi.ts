const API_BASE = "/api";

export interface EmergencyContactItem {
  id: number;
  name: string;
  phone_number: string;
  service_type?: string | null;
  operating_hours?: string | null;
  description?: string | null;
  is_active: boolean;
}

export interface EmergencyContactPayload {
  name: string;
  phone_number: string;
  service_type?: string;
  operating_hours?: string;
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

export async function getEmergencyContacts(): Promise<EmergencyContactItem[]> {
  const res = await fetch(`${API_BASE}/emergency-contacts`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const result = await handleResponse<
    EmergencyContactItem[] | { items?: EmergencyContactItem[] }
  >(res, "Gagal memuat kontak darurat");
  if (Array.isArray(result)) return result;
  return Array.isArray(result?.items) ? result.items : [];
}

export async function createEmergencyContact(
  payload: EmergencyContactPayload
): Promise<EmergencyContactItem> {
  const res = await fetch(`${API_BASE}/emergency-contacts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<EmergencyContactItem>(res, "Gagal menambahkan kontak darurat");
}

export async function updateEmergencyContact(
  id: number,
  payload: Partial<EmergencyContactPayload>
): Promise<EmergencyContactItem> {
  const res = await fetch(`${API_BASE}/emergency-contacts/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<EmergencyContactItem>(res, "Gagal memperbarui kontak darurat");
}

export async function deleteEmergencyContact(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/emergency-contacts/${id}`, {
    method: "DELETE",
    headers: { Accept: "application/json" },
  });
  await handleResponse<unknown>(res, "Gagal menghapus kontak darurat");
}