const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function fetchNews(rubric = "world", page = 1) {
  const res = await fetch(`${API}/api/unian/list?rubric=${encodeURIComponent(rubric)}&page=${page}`);
  if (!res.ok) throw new Error("Failed to load news");
  return res.json(); // { items, page, nextPage }
}

// q — ключові слова; rubric — опційно; pages — скільки сторінок на кожну рубрику сканувати як fallback
export async function searchNews(q, rubric = "", pages = 2) {
  const params = new URLSearchParams({ q });
  if (rubric) params.set("rubric", rubric);
  if (pages) params.set("pages", String(pages));
  const res = await fetch(`${API}/api/unian/search?${params.toString()}`);
  if (!res.ok) throw new Error("Search failed");
  return res.json(); // { items }
}
