// Genres and the flower each one grows. The genres follow the reading sheet
// ("Becoming literate"): its first genre column is the one that counts.
//
// A book's genre comes from, in order of trust:
//   1. a genre you picked for it yourself ("Sort your seeds")
//   2. the built-in list (your sheet's titles), then strong hints: shelves and title words
//   3. the author, from the built-in list or from a genre you gave that author
//   4. weak hints: subjects from Open Library / Google Books
//   5. another book in the same series or by the same author
// A book nothing matches stays a seed instead of being dumped into "Everything else".

import { getCachedGenres } from './bookMetadata';
import { KNOWN_TITLES, KNOWN_AUTHORS } from './knownBooks';

export const GENRES = [
  { id: 'fiction', label: 'Fiction', flower: 'poppy', match: /\b(fiction|novel|literary|contemporary|general-fiction|book-club)\b/ },
  { id: 'memoir', label: 'Memoir & biography', flower: 'sunflower', match: /\b(memoirs?|biograph\w*|autobiograph\w*|true-story)\b/ },
  { id: 'poetry', label: 'Poetry', flower: 'daffodil', match: /\b(poetry|poems?|verse|haiku)\b/ },
  {
    id: 'ideas',
    label: 'Ideas & culture',
    flower: 'rose',
    match: /\b(non-?fiction|psychology|sociology|social-science|philosophy|science|economics|culture|cultural|politics|history|feminism|race|current-affairs|sexuality|linguistics|religion|spirituality|business|money)\b/,
  },
  { id: 'romance', label: 'Romance', flower: 'peony', match: /\b(romance|romantic|rom-com|romcom|love-stories|chick-lit|contemporary-romance)\b/ },
  { id: 'historical-fiction', label: 'Historical fiction', flower: 'lily', match: /\b(historical-fiction|historical-romance|historical-novel)\b/ },
  { id: 'fantasy', label: 'Fantasy', flower: 'pansy', match: /\b(fantasy|magic|dragons?|urban-fantasy|paranormal|fae|mythology|fairy-tales?)\b/ },
  { id: 'scifi', label: 'Science fiction', flower: 'cosmos', match: /\b(sci-fi|scifi|science-fiction|speculative|space-opera|cyberpunk)\b/ },
  { id: 'dystopian', label: 'Dystopian', flower: 'cherry', match: /\b(dystopi\w*|post-apocalyptic|apocalyptic)\b/ },
  { id: 'thriller', label: 'Mystery & thriller', flower: 'orchid', match: /\b(thrillers?|mystery|mysteries|crime|suspense|detective|noir|murder|true-crime|psychological)\b/ },
  { id: 'self-help', label: 'Self-help', flower: 'marigold', match: /\b(self-help|selfhelp|self-improvement|personal-development|productivity|habits|motivation|mindfulness)\b/ },
  { id: 'classics', label: 'Classics', flower: 'cornflower', match: /\b(classics?|literature-classics|victorian)\b/ },
  { id: 'magical', label: 'Magical realism', flower: 'hibiscus', match: /\b(magical-realism|magic-realism)\b/ },
  { id: 'anthology', label: 'Anthologies & essays', flower: 'daisy', match: /\b(short-stories|short-story|essays?|anthology|anthologies)\b/ },
  { id: 'other', label: 'Everything else', flower: 'dahlia', match: null },
];

export const GENRE_BY_ID = Object.fromEntries(GENRES.map((g) => [g.id, g]));

// When two genres score the same, the more specific one wins.
const PRIORITY = [
  'historical-fiction', 'romance', 'thriller', 'dystopian', 'scifi', 'magical', 'fantasy',
  'self-help', 'poetry', 'anthology', 'memoir', 'classics', 'ideas', 'fiction',
];

const norm = (s) => String(s || '').toLowerCase().replace(/[_\s]+/g, '-');
const letters = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

// "The Duke and I (Bridgertons, #1): a novel" -> "theduke and i" style key, same recipe as knownBooks.js.
export function titleKey(title) {
  return letters(String(title || '').replace(/\s*\(.*?\)\s*/g, '').split(':')[0]);
}
export const authorKey = (author) => letters(author);

/** The series name from a Goodreads title: "Perfect (Pretty Little Liars, #3)" -> "prettylittleliars". */
export function seriesKey(title) {
  const m = /\(([^()]*?),?\s*#\s*\d+[^()]*\)/.exec(String(title || ''));
  return m ? letters(m[1]) : '';
}

// ---- genres you sorted yourself (kept in this browser) ----
const SORT_KEY = 'petalpage.sorted.v1';
let sorted = null;

function loadSorted() {
  if (sorted) return sorted;
  try {
    const raw = JSON.parse(localStorage.getItem(SORT_KEY) || '{}');
    sorted = { t: raw.t || {}, a: raw.a || {} };
  } catch {
    sorted = { t: {}, a: {} };
  }
  return sorted;
}

function saveSorted(s) {
  try {
    localStorage.setItem(SORT_KEY, JSON.stringify(s));
  } catch {
    /* private mode / storage full: the choice lasts for this visit only */
  }
}

/**
 * Remember a genre for one book. By default its author follows (handy when sorting a seed);
 * pass { authorToo: false } to change only this one book.
 */
export function sortBook(book, genreId, { authorToo = true } = {}) {
  const s = loadSorted();
  s.t[titleKey(book.title)] = genreId;
  const a = authorKey(book.author);
  if (authorToo && a) s.a[a] = genreId;
  saveSorted(s);
}

/** The genre you chose for this exact book, or null if it is still automatic. */
export function manualGenre(book) {
  return loadSorted().t[titleKey(book.title)] || null;
}

/** Hand this book back to automatic sorting. */
export function clearManualGenre(book) {
  const s = loadSorted();
  delete s.t[titleKey(book.title)];
  saveSorted(s);
}

function scoreBook(book) {
  const shelves = (book.bookshelves || '').split(',').map((x) => norm(x.trim())).filter(Boolean).join(' ');
  const title = String(book.title || '').toLowerCase().replace(/\s+/g, '-');
  const meta = getCachedGenres(book);
  const metaText = meta ? [...meta].join(' ') : '';
  const scores = {};
  for (const g of GENRES) {
    if (!g.match) continue;
    let n = 0;
    if (g.match.test(shelves)) n += 3;
    if (g.match.test(title)) n += 2;
    if (metaText && g.match.test(metaText)) n += 1;
    if (n) scores[g.id] = n;
  }
  // Historical fiction is "history" + "fiction" on most shelves; don't let the plain genres outvote it.
  if (scores['historical-fiction']) {
    delete scores.ideas;
    delete scores.fiction;
  }
  // Dystopias and sci-fi share shelves; a dystopian tag is the more specific one.
  if (scores.dystopian) delete scores.scifi;
  let best = null;
  for (const id of PRIORITY) {
    if (scores[id] && (!best || scores[id] > scores[best])) best = id;
  }
  return best ? { id: best, n: scores[best] } : null;
}

/** First pass for one book: { id, sure } or null. "sure" means we'd bet on it. */
function firstGuess(book) {
  const s = loadSorted();
  const t = titleKey(book.title);
  const a = authorKey(book.author);
  if (s.t[t]) return { id: s.t[t], sure: true };
  if (KNOWN_TITLES[t]) return { id: KNOWN_TITLES[t], sure: true };
  const sc = scoreBook(book);
  if (sc && sc.n >= 2) return { id: sc.id, sure: true };
  if (s.a[a]) return { id: s.a[a], sure: true };
  if (KNOWN_AUTHORS[a]) return { id: KNOWN_AUTHORS[a], sure: true };
  if (sc) return { id: sc.id, sure: false };
  return null;
}

/**
 * Sorts a whole shelf at once. Returns a Map from book to genre id, or null for
 * a book that is still a seed. Books nothing matches borrow the genre of a
 * sure book from the same series or by the same author.
 */
export function classifyAll(books) {
  const out = new Map();
  const guesses = books.map((b) => firstGuess(b));
  const bySeries = {};
  const byAuthor = {};
  books.forEach((b, i) => {
    const g = guesses[i];
    if (!g || !g.sure) return;
    const sk = seriesKey(b.title);
    if (sk) bySeries[sk] = bySeries[sk] || g.id;
    const ak = authorKey(b.author);
    if (ak) byAuthor[ak] = byAuthor[ak] || g.id;
  });
  books.forEach((b, i) => {
    const g = guesses[i];
    if (g) return out.set(b, g.id);
    const sk = seriesKey(b.title);
    const ak = authorKey(b.author);
    out.set(b, (sk && bySeries[sk]) || (ak && byAuthor[ak]) || null);
  });
  return out;
}

// ---- your flower choices (per-genre overrides, kept in this browser) ----
const KEY = 'petalpage.flowers.v5';

export function loadFlowerChoices() {
  const base = Object.fromEntries(GENRES.map((g) => [g.id, g.flower]));
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    const merged = { ...base };
    const ALIAS = { bluebell: 'cornflower', forgetmenot: 'hibiscus', tulip: 'pansy', lavender: 'cornflower', ranunculus: 'hibiscus' };
    for (const id of Object.keys(base)) if (saved[id]) merged[id] = ALIAS[saved[id]] || saved[id];
    // A saved set that repeats a flower falls back to the defaults.
    return new Set(Object.values(merged)).size === Object.keys(merged).length ? merged : base;
  } catch {
    return base;
  }
}

export function saveFlowerChoices(choices) {
  try {
    localStorage.setItem(KEY, JSON.stringify(choices));
  } catch {
    /* private mode / storage full: choices last for this visit only */
  }
}
