// Genres and the flower each one grows. A book's genre comes from, in order
// of trust: the shelves you put it on in Goodreads, words in its title, and
// (when it has already been looked up) its Open Library / Google Books subjects.

import { getCachedGenres } from './bookMetadata';

export const GENRES = [
  { id: 'fiction', label: 'Fiction', flower: 'poppy', match: /\b(fiction|novel|literary|contemporary|general-fiction|book-club)\b/ },
  { id: 'memoir', label: 'Memoir & biography', flower: 'sunflower', match: /\b(memoirs?|biograph\w*|autobiograph\w*|true-story)\b/ },
  { id: 'poetry', label: 'Poetry', flower: 'lavender', match: /\b(poetry|poems?|verse|haiku)\b/ },
  { id: 'history', label: 'History', flower: 'rose', match: /\b(history|historical-nonfiction|war|politics|military|ancient)\b/ },
  { id: 'romance', label: 'Romance', flower: 'peony', match: /\b(romance|romantic|rom-com|romcom|love-stories|chick-lit|contemporary-romance)\b/ },
  { id: 'historical-fiction', label: 'Historical fiction', flower: 'lily', match: /\b(historical-fiction|historical-romance|historical-novel)\b/ },
  { id: 'fantasy', label: 'Fantasy', flower: 'tulip', match: /\b(fantasy|magic|dragons?|urban-fantasy|paranormal|fae|mythology|fairy-tales?)\b/ },
  { id: 'scifi', label: 'Sci-fi', flower: 'cosmos', match: /\b(sci-fi|scifi|science-fiction|dystopi\w*|speculative|space-opera|cyberpunk)\b/ },
  { id: 'thriller', label: 'Mystery & thriller', flower: 'orchid', match: /\b(thrillers?|mystery|mysteries|crime|suspense|detective|noir|murder|true-crime|psychological)\b/ },
  { id: 'self-help', label: 'Self-help', flower: 'marigold', match: /\b(self-help|selfhelp|self-improvement|personal-development|productivity|habits|motivation|mindfulness)\b/ },
  { id: 'ya', label: 'Young adult', flower: 'forgetmenot', match: /\b(young-adult|ya|teen|teens|coming-of-age)\b/ },
  { id: 'classics', label: 'Classics', flower: 'bluebell', match: /\b(classics?|literature-classics|victorian)\b/ },
  { id: 'essays', label: 'Short stories & essays', flower: 'daisy', match: /\b(short-stories|short-story|essays?|anthology|anthologies)\b/ },
  { id: 'graphic', label: 'Graphic novels', flower: 'zinnia', match: /\b(graphic-novels?|comics?|manga|graphic)\b/ },
  { id: 'other', label: 'Everything else', flower: 'dahlia', match: null },
];

export const GENRE_BY_ID = Object.fromEntries(GENRES.map((g) => [g.id, g]));

// When two genres score the same, the more specific one wins.
const PRIORITY = [
  'historical-fiction', 'romance', 'thriller', 'scifi', 'fantasy', 'ya', 'graphic',
  'self-help', 'poetry', 'essays', 'memoir', 'history', 'classics', 'fiction',
];

const norm = (s) => String(s || '').toLowerCase().replace(/[_\s]+/g, '-');

export function classifyBook(book) {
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
  // Historical fiction is "history" + "fiction" on most shelves; don't let
  // the two plain genres outvote the specific one.
  if (scores['historical-fiction']) {
    delete scores.history;
    delete scores.fiction;
  }
  // Any specific genre beats the general ones. "Classics" also beats plain fiction.
  let best = null;
  for (const id of PRIORITY) {
    if (scores[id] && (!best || scores[id] > scores[best])) best = id;
  }
  return best || 'other';
}

// ---- your flower choices (per-genre overrides, kept in this browser) ----
const KEY = 'petalpage.flowers.v3';

export function loadFlowerChoices() {
  const base = Object.fromEntries(GENRES.map((g) => [g.id, g.flower]));
  try {
    const merged = { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    // A saved set that repeats a flower (older versions allowed it) falls back to the defaults.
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
