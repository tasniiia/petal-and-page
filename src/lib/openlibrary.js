// How many people have shelved each book, from Open Library (free, no key,
// allows browser requests). Only the book title and author are sent. Answers
// are cached in this browser, so each book is looked up once.

import { authorKey, titleKey } from './genres';

const SEARCH = 'https://openlibrary.org/search.json';
const CACHE_KEY = 'petalpage.openlibrary.v1';
const TIMEOUT = 12000;
const PARALLEL = 4;

let cache = null;
function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    cache = {};
  }
  return cache;
}
function save() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* storage full or private mode: results last for this visit */
  }
}
export function clearOpenLibraryCache() {
  cache = {};
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignore */
  }
}

const cleanTitle = (t) => String(t).replace(/\s*\([^()]*\)\s*$/, '').split(':')[0].trim();

async function fetchJson(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Total shelvings (want to read + reading + read) for the best matching work, or null. */
async function popularityOf(book) {
  const title = cleanTitle(book.title);
  const url =
    `${SEARCH}?title=${encodeURIComponent(title)}&author=${encodeURIComponent(book.author || '')}` +
    '&fields=title,author_name,readinglog_count,ratings_count&limit=5';
  const data = await fetchJson(url);
  const want = titleKey(title);
  const au = authorKey(book.author || '');
  const docs = data.docs || [];
  const match =
    docs.find((d) => titleKey(d.title || '') === want && (d.author_name || []).some((n) => authorKey(n) === au)) ||
    docs.find((d) => titleKey(d.title || '') === want);
  if (!match) return null;
  const n = match.readinglog_count ?? match.ratings_count ?? null;
  return n == null ? null : Number(n);
}

/** Returns Map titleKey -> number of shelvings, for the books Open Library recognises. */
export async function lookupPopularity(books, onProgress) {
  const c = load();
  const out = new Map();
  const todo = [];
  const seen = new Set();
  books.forEach((b) => {
    const k = titleKey(cleanTitle(b.title)) + '|' + authorKey(b.author || '');
    if (seen.has(k)) return;
    seen.add(k);
    if (k in c) {
      if (c[k] != null) out.set(titleKey(b.title), c[k]);
    } else todo.push({ b, k });
  });
  let done = 0;
  let next = 0;
  let failures = 0;
  async function worker() {
    while (next < todo.length) {
      const { b, k } = todo[next++];
      try {
        const n = await popularityOf(b);
        c[k] = n;
        if (n != null) out.set(titleKey(b.title), n);
      } catch {
        failures++; // network hiccup: leave uncached so it is retried next time
      }
      done++;
      onProgress?.(done, todo.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, todo.length) }, worker));
  save();
  if (failures && failures === todo.length && todo.length) throw new Error('Open Library unreachable');
  return out;
}
