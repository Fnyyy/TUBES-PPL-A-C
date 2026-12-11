const API_BASE = "/api";

export async function getSeverityLevels() {
  const res = await fetch(`${API_BASE}/severity-levels`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat tingkat keparahan");
  return res.json();
}