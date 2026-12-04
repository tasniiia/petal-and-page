// Free, key-less author and adaptation lookups from Wikidata, the public
// knowledge base behind Wikipedia. Both endpoints allow browser requests:
//   - search:  https://www.wikidata.org/w/api.php (action=wbsearchentities)
//   - queries: https://query.wikidata.org/sparql
// Only author names (and book titles, matched locally) are ever involved; nothing from
// your reading history is sent. Results are cached in this browser so each author is
// looked up once.

import { authorKey, titleKey } from './genres';

const SEARCH = 'https://www.wikidata.org/w/api.php';
const SPARQL = 'https://query.wikidata.org/sparql';
const CACHE_KEY = 'petalpage.wikidata.v1';
const TIMEOUT = 15000;

let cache = null;
function load() {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    cache = { authors: raw.authors || {}, works: raw.works || {} };
  } catch {
    cache = { authors: {}, works: {} };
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
export function clearWikidataCache() {
  cache = { authors: {}, works: {} };
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignore */
  }
}

async function timed(url, init) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

async function sparql(query) {
  const json = await timed(SPARQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json' },
    body: `query=${encodeURIComponent(query)}`,
  });
  return json.results.bindings;
}

const qid = (uri) => (uri ? uri.value.split('/').pop() : null);
const yearOf = (lit) => {
  const m = lit && /^(-?\d{1,4})-/.exec(lit.value);
  return m ? Number(m[1]) : null;
};
const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

/** Up to 4 candidate Wikidata items for a name, best match first. */
async function candidatesFor(name) {
  const clean = name.replace(/\s+/g, ' ').trim();
  const url = `${SEARCH}?action=wbsearchentities&search=${encodeURIComponent(clean)}&language=en&limit=4&format=json&origin=*`;
  const json = await timed(url);
  return (json.search || []).map((s) => s.id);
}

async function pool(items, size, fn) {
  let i = 0;
  const run = async () => {
    while (i < items.length) {
      const mine = items[i++];
      try {
        await fn(mine);
      } catch {
        /* one failed lookup never stops the rest */
      }
    }
  };
  await Promise.all(Array.from({ length: size }, run));
}

/**
 * Looks up each distinct author. Returns a Map of authorKey -> { qid, born, died,
 * gender, countries[] } for the ones found. `onProgress(done, total)` is optional.
 */
export async function lookupAuthors(names, onProgress) {
  const c = load();
  const todo = [...new Set(names)].filter((n) => n && !(authorKey(n) in c.authors));
  const cand = {};
  let done = 0;
  await pool(todo, 5, async (name) => {
    cand[name] = await candidatesFor(name);
    onProgress?.(++done, todo.length * 2);
  });

  // Of each name's candidates, keep the first one that is a person.
  const allIds = [...new Set(Object.values(cand).flat())];
  const people = {};
  for (const ids of chunk(allIds, 120)) {
    const rows = await sparql(`
      SELECT ?a ?birth ?death ?genderLabel ?countryLabel WHERE {
        VALUES ?a { ${ids.map((i) => `wd:${i}`).join(' ')} }
        ?a wdt:P31 wd:Q5.
        OPTIONAL { ?a wdt:P569 ?birth. }
        OPTIONAL { ?a wdt:P570 ?death. }
        OPTIONAL { ?a wdt:P21 ?gender. }
        OPTIONAL { ?a wdt:P27 ?country. }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
      }`);
    rows.forEach((r) => {
      const id = qid(r.a);
      const p = (people[id] = people[id] || { qid: id, born: null, died: null, gender: null, countries: [] });
      p.born = p.born ?? yearOf(r.birth);
      p.died = p.died ?? yearOf(r.death);
      p.gender = p.gender || r.genderLabel?.value || null;
      const country = r.countryLabel?.value;
      if (country && !p.countries.includes(country)) p.countries.push(country);
    });
    onProgress?.(todo.length + Math.min(todo.length, done), todo.length * 2);
  }
  todo.forEach((name) => {
    const hit = (cand[name] || []).find((id) => people[id]);
    // A name with no match is remembered too, so it isn't searched again.
    c.authors[authorKey(name)] = hit ? people[hit] : { qid: null };
  });
  save();
  const out = new Map();
  names.forEach((n) => {
    const a = c.authors[authorKey(n)];
    if (a && a.qid) out.set(authorKey(n), a);
  });
  return out;
}

const KINDS = {
  Q11424: 'Film',
  Q24869: 'Film',
  Q202866: 'Animated film',
  Q5398426: 'TV series',
  Q1259759: 'TV miniseries',
};

/**
 * Films and TV based on any book by these authors. Returns a Map of
 * titleKey -> { g, note, y } for every adaptation whose source book title
 * matches (loosely) one of `books`.
 */
export async function lookupAdaptations(books, authorMap) {
  const c = load();
  const ids = [...new Set(books.map((b) => authorMap.get(authorKey(b.author))?.qid).filter(Boolean))];
  const todo = ids.filter((i) => !(i in c.works));
  for (const group of chunk(todo, 25)) {
    try {
      const rows = await sparql(`
        SELECT ?author ?bookLabel ?kind ?date WHERE {
          VALUES ?author { ${group.map((i) => `wd:${i}`).join(' ')} }
          VALUES ?kind { ${Object.keys(KINDS).map((k) => `wd:${k}`).join(' ')} }
          ?book wdt:P50 ?author.
          ?work wdt:P144 ?book.
          ?work wdt:P31 ?kind.
          OPTIONAL { ?work wdt:P577 ?pub. }
          OPTIONAL { ?work wdt:P580 ?start. }
          BIND(COALESCE(?pub, ?start) AS ?date)
          SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
        }`);
      group.forEach((i) => (c.works[i] = []));
      rows.forEach((r) => {
        const a = qid(r.author);
        c.works[a].push({ book: r.bookLabel?.value || '', kind: KINDS[qid(r.kind)], y: yearOf(r.date) });
      });
    } catch {
      /* try again next visit */
    }
  }
  save();

  const want = new Map(books.map((b) => [titleKey(b.title), b]));
  const out = new Map();
  ids.forEach((id) => {
    (c.works[id] || []).forEach((w) => {
      const k = titleKey(w.book);
      if (!want.has(k) || !w.kind || !w.y) return;
      const e = out.get(k) || { items: [] };
      if (!e.items.some((x) => x.kind === w.kind && x.y === w.y)) e.items.push(w);
      out.set(k, e);
    });
  });
  const result = new Map();
  out.forEach((e, k) => {
    e.items.sort((a, b) => a.y - b.y);
    const note = e.items.map((x) => `${x.kind} ${x.y}`).join(', ');
    result.set(k, { g: want.get(k).title.replace(/\s*\(.*?\)\s*/g, '').split(':')[0].trim(), note, y: e.items[0].y });
  });
  return result;
}
