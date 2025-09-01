import fetch from "node-fetch";
import * as cheerio from "cheerio";
import { XMLParser } from "fast-xml-parser";

const ORIGIN = "https://www.unian.ua";
const ORIGIN_SPORT = "https://sport.unian.ua";

export const RUBRICS = {
  world:   { url: `${ORIGIN}/detail/all_news/world`,    host: ORIGIN },
  techno:  { url: `${ORIGIN}/detail/all_news/techno`,   host: ORIGIN },
  health:  { url: `${ORIGIN}/detail/all_news/health`,   host: ORIGIN },
  science: { url: `${ORIGIN}/detail/all_news/science`,  host: ORIGIN },
  games:   { url: `${ORIGIN}/detail/all_news/games`,    host: ORIGIN },
  sport:   { url: `${ORIGIN_SPORT}/detail/all_news`,    host: ORIGIN_SPORT },
};

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Safari";
const abs = (host, href) => (href?.startsWith("http") ? href : `${host}${href || ""}`);
const ARTICLE_RE = /\/[a-z-]+\/[a-z0-9-]+-\d+\.html$/i;
const GENERIC_IMG_RE = /logo|sprite|placeholder|default|favicon|\/img\/unian|\/unian-logo/i;

function pickImgSrc($img, host) {
  if (!$img || !$img.length) return null;
  const src = $img.attr("src");
  const dataSrc = $img.attr("data-src") || $img.attr("data-original") || $img.attr("data-lazy-src");
  const srcset = $img.attr("srcset");
  let out = src || dataSrc || null;
  if (!out && srcset) {
    // take the first url in srcset
    out = String(srcset).split(",")[0].trim().split(" ")[0];
  }
  return out ? abs(host, out) : null;
}

async function fetchArticleImage(articleUrl) {
  try {
    const res = await fetch(articleUrl, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const html = await res.text();
    const $ = cheerio.load(html);
    const og = $('meta[property="og:image"]').attr("content");
    const tw = $('meta[name="twitter:image"]').attr("content");
    const linkImg = $('link[rel="image_src"]').attr("href");
    const figure = $("article img, .article img, figure img").first();
    const picked = og || tw || linkImg || pickImgSrc(figure, new URL(articleUrl).origin);
    return picked || null;
  } catch {
    return null;
  }
}

export async function fetchList({ rubric = "world", page = 1 } = {}) {
  const cfg = RUBRICS[rubric];
  if (!cfg) throw new Error(`Unknown rubric: ${rubric}`);
  const url = page > 1 ? `${cfg.url}?page=${page}` : cfg.url;

  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "uk,ru;q=0.8,en;q=0.7" } });
  if (!res.ok) throw new Error(`UNIAN list failed ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  const items = [];
  $("h3 a[href]").each((_, a) => {
    const $a = $(a);
    let href = $a.attr("href");
    if (!href) return;
    href = abs(cfg.host, href);
    if (!ARTICLE_RE.test(new URL(href).pathname)) return;

    const title = $a.text().trim();
    const container = $a.closest("article, li, .news-item, .list-item, .card, .row, .item");
    const img = pickImgSrc(container.find("img").first(), cfg.host);

    // date (optional)
    const textBlob = container.text();
    const tt = textBlob.match(/(\d{2}:\d{2},\s*\d{2}\.\d{2}\.\d{4})/);
    const publishedAt = tt ? tt[1] : null;

    items.push({
      title,
      url: href,
      image: img || null,
      publishedAt,
      source: "UNIAN",
      rubric,
    });
  });

  // Enrich images by fetching article page if needed
  for (const it of items) {
    if (!it.image || GENERIC_IMG_RE.test(it.image)) {
      const resolved = await fetchArticleImage(it.url);
      if (resolved) it.image = resolved;
    }
  }

  // dedupe
  const unique = [...new Map(items.map(i => [i.url, i])).values()];
  return { items: unique, page, nextPage: page + 1 };
}

async function searchViaSitemap({ q, limit = 50 }) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const siteMapUrl = `${ORIGIN}/sitemap.last.news.xml`;
  const res = await fetch(siteMapUrl, { headers: { "User-Agent": UA, "Accept": "application/xml,text/xml;q=0.9,*/*;q=0.8" } });
  if (!res.ok) return [];
  const xml = await res.text();
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "" });
  const j = parser.parse(xml);
  const urlset = Array.isArray(j?.urlset?.url) ? j.urlset.url : j?.urlset?.url ? [j.urlset.url] : [];

  const hits = [];
  for (const u of urlset) {
    const loc = u?.loc;
    const title = u?.["news:news"]?.["news:title"] || "";
    if (!loc || !title) continue;
    const t = String(title).toLowerCase();
    if (!terms.every(term => t.includes(term))) continue;
    hits.push({
      title: String(title).trim(),
      url: loc,
      image: u?.["image:image"]?.["image:loc"] || null,
      publishedAt: u?.["news:news"]?.["news:publication_date"] || null,
      source: "UNIAN",
      rubric: "mixed"
    });
    if (hits.length >= limit) break;
  }
  // Resolve missing images
  for (const it of hits) {
    if (!it.image || GENERIC_IMG_RE.test(it.image)) {
      const resolved = await fetchArticleImage(it.url);
      if (resolved) it.image = resolved;
    }
  }
  return hits;
}

async function searchViaRubrics({ q, rubric = null, pages = 2 }) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rubrics = rubric && RUBRICS[rubric] ? [rubric] : Object.keys(RUBRICS);
  const out = [];
  for (const r of rubrics) {
    for (let p = 1; p <= pages; p++) {
      const { items } = await fetchList({ rubric: r, page: p });
      for (const it of items) {
        const t = (it.title || "").toLowerCase();
        const path = new URL(it.url).pathname.toLowerCase();
        if (terms.every(term => t.includes(term) || path.includes(term))) {
          out.push(it);
        }
      }
    }
  }
  // dedupe by url
  return [...new Map(out.map(i => [i.url, i])).values()];
}

export async function searchSmart({ q, rubric = null, pages = 2, limit = 60 }) {
  if (!q || q.trim().length < 2) return { items: [] };
  // 1) Try sitemap
  let hits = await searchViaSitemap({ q, limit });
  // 2) If few results, expand via rubric lists
  if (hits.length < 8) {
    const extra = await searchViaRubrics({ q, rubric, pages });
    const merged = [...hits, ...extra];
    hits = [...new Map(merged.map(i => [i.url, i])).values()].slice(0, limit);
  }
  return { items: hits };
}
