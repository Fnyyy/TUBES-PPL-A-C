const API_BASE = "/api";

export async function getCategories() {
  const res = await fetch(`${API_BASE}/categories`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat kategori");
  return res.json();
}