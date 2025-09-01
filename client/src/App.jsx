import React, { useEffect, useState } from "react";
import { RUBRICS } from "./constants/rubrics";
import { fetchNews, searchNews } from "./api/unian";
import NewsCard from "./components/NewsCard";
import Modal from "./components/Modal";

export default function App() {
  const [rubric, setRubric] = useState("world");
  const [q, setQ] = useState("");
  const [articles, setArticles] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  const loadList = async (reset=false) => {
    setLoading(true); setError("");
    try {
      const p = reset ? 1 : page;
      const data = await fetchNews(rubric, p);
      const list = data.items || [];
      setArticles(prev => reset ? list : [...prev, ...list]);
      setHasMore(list.length > 0);
      setPage(p + 1);
    } catch (e) {
      setError(e.message || "Помилка завантаження");
    } finally {
      setLoading(false);
    }
  };

  const onSearch = async (e) => {
    e?.preventDefault();
    if (!q.trim()) {
      setArticles([]); setPage(1); setHasMore(true);
      return loadList(true);
    }
    setLoading(true); setError("");
    try {
      // Використовуємо розумний пошук з бекенду (sitemap + fallback на списки)
      const data = await searchNews(q.trim(), rubric, 2);
      setArticles(data.items || []);
      setHasMore(false);
      setPage(1);
    } catch (e) {
      setError(e.message || "Помилка пошуку");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { setArticles([]); setPage(1); setHasMore(true); loadList(true); }, [rubric]);

  return (
    <div className="container">
      <div className="header">
        <h1 className="title">World News — UNIAN</h1>
      </div>

      <form className="controls" onSubmit={onSearch}>
        <select className="select" value={rubric} onChange={e => setRubric(e.target.value)}>
          {RUBRICS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
        <input className="input" placeholder="Пошук по ключових словах..." value={q} onChange={e => setQ(e.target.value)} />
        <button className="button" type="submit">Знайти</button>
        <button className="button" type="button" onClick={()=>{ setQ(""); setArticles([]); setPage(1); setHasMore(true); loadList(true); }}>Скинути</button>
      </form>

      {loading && <div className="card" style={{ padding: 16, marginTop: 12 }}>Завантаження...</div>}
      {error && <div className="card" style={{ padding: 16, color: '#fca5a5', marginTop: 12 }}>{error}</div>}

      {!loading && !error && (
        <div className="grid">
          {articles.map((a, i) => <NewsCard key={i} article={a} onOpen={setSelected} />)}
        </div>
      )}

      {!loading && hasMore && !q && (
        <div style={{ display: "flex", justifyContent: "center", margin: 24 }}>
          <button className="button" onClick={() => loadList(false)}>Завантажити ще</button>
        </div>
      )}

      <Modal open={!!selected} article={selected} onClose={() => setSelected(null)} />
    </div>
  );
}


