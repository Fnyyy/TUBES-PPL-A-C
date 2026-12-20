const API_BASE = "/api";

export interface EmergencyContactItem {
  id: number;
  name: string;
  institution_name?: string;
  phone_number: string;
  service_type?: string | null;
  operating_hours?: string | null;
  operational_hours?: string | null;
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

type RawEmergencyContact = Partial<EmergencyContactItem> & {
  id: number;
  phone_number: string;
};

function getAuthHeaders(includeJson = false): Record<string, string> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("youtheal_token") : null;
  return {
    Accept: "application/json",
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeContact(raw: RawEmergencyContact): EmergencyContactItem {
  const resolvedName = raw.name || raw.institution_name || "";
  const resolvedHours = raw.operating_hours ?? raw.operational_hours ?? null;
  return {
    ...raw,
    name: resolvedName,
    institution_name: raw.institution_name ?? resolvedName,
    operating_hours: resolvedHours,
    operational_hours: raw.operational_hours ?? resolvedHours,
    service_type: raw.service_type ?? "Hotline Nasional",
    description: raw.description ?? null,
    is_active: raw.is_active !== false,
  };
}

function toBackendPayload(payload: Partial<EmergencyContactPayload>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (payload.name !== undefined) {
    body.institution_name = payload.name;
  }
  if (payload.phone_number !== undefined) {
    body.phone_number = payload.phone_number;
  }
  if (payload.operating_hours !== undefined) {
    body.operational_hours = payload.operating_hours;
  }
  if (payload.description !== undefined) {
    body.description = payload.description;
  }
  if (payload.is_active !== undefined) {
    body.is_active = payload.is_active;
  }
  return body;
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
  const headers = getAuthHeaders();
  const hasToken = Boolean(headers.Authorization);
  let res = await fetch(
    `${API_BASE}${hasToken ? "/admin/emergency-contacts" : "/emergency-contacts"}`,
    {
      cache: "no-store",
      headers,
    }
  );
  if (hasToken && (res.status === 401 || res.status === 403)) {
    res = await fetch(`${API_BASE}/emergency-contacts`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  }
  const result = await handleResponse<
    RawEmergencyContact[] | { items?: RawEmergencyContact[] }
  >(res, "Gagal memuat kontak darurat");
  const list = Array.isArray(result)
    ? result
    : Array.isArray(result?.items)
    ? result.items
    : [];
  return list.map(normalizeContact);
}

export async function createEmergencyContact(
  payload: EmergencyContactPayload
): Promise<EmergencyContactItem> {
  const res = await fetch(`${API_BASE}/admin/emergency-contacts`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(toBackendPayload(payload)),
  });
  const created = await handleResponse<RawEmergencyContact>(
    res,
    "Gagal menambahkan kontak darurat"
  );
  return normalizeContact(created);
}

export async function updateEmergencyContact(
  id: number,
  payload: Partial<EmergencyContactPayload>
): Promise<EmergencyContactItem> {
  const res = await fetch(`${API_BASE}/admin/emergency-contacts/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify(toBackendPayload(payload)),
  });
  const updated = await handleResponse<RawEmergencyContact>(
    res,
    "Gagal memperbarui kontak darurat"
  );
  return normalizeContact(updated);
}

export async function deleteEmergencyContact(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/emergency-contacts/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await handleResponse<unknown>(res, "Gagal menghapus kontak darurat");
}
