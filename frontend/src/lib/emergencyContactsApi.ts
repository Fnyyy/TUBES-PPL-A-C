const API_BASE = "/api";

export async function getEmergencyContacts() {
  const res = await fetch(`${API_BASE}/emergency-contacts`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat kontak darurat");
  return res.json();
}