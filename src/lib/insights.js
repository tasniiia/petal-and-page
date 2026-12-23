// "Connect the dots" insights: findings that only show up when you lay two
// parts of your reading next to each other (ratings against order, genres
// against seasons, shelf time against genre). All of it runs on the parsed
// CSV in the browser. Every function returns null unless there is enough
// data for the finding to mean something, so a card only appears when it has
// something real to say.

import { reviewTone } from './reviewTone';
import { normalizeBinding, parseSeriesInfo } from './metrics';
import { ADAPTATIONS, ADAPTED_SERIES } from './adaptations';
import { titleKey, seriesKey, authorKey } from './genres';

const DAY = 86400000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn'];

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const r1 = (n) => Math.round(n * 10) / 10;
const seasonOf = (d) => {
  const m = d.getMonth();
  return m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3;
};
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;

/** Finished books in the order you finished them (dated books only). */
function ordered(read) {
  return read
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.dateRead)
    .sort((x, y) => x.b.dateRead - y.b.dateRead || x.i - y.i)
    .map(({ b }) => b);
}

// 1. After a five-star book, is the next one worse (a hangover) or better?
function hangover(seq) {
  const after5 = [];
  const other = [];
  for (let i = 1; i < seq.length; i++) {
    if (!seq[i - 1].myRating || !seq[i].myRating) continue;
    (seq[i - 1].myRating === 5 ? after5 : other).push(seq[i].myRating);
  }
  if (after5.length < 4 || other.length < 4) return null;
  const a = mean(after5);
  const o = mean(other);
  const diff = a - o;
  if (Math.abs(diff) < 0.25) return null;
  return { afterFive: r1(a), otherwise: r1(o), diff, n: after5.length, kind: diff < 0 ? 'hangover' : 'afterglow' };
}

// 2. Which genre do you reach for after another one?
function palateCleanser(seq, genreOf, labelOf) {
  const pairs = {};
  let same = 0;
  let total = 0;
  for (let i = 1; i < seq.length; i++) {
    const from = genreOf(seq[i - 1]);
    const to = genreOf(seq[i]);
    if (!from || !to) continue;
    total++;
    if (from === to) {
      same++;
      continue;
    }
    const k = `${from}>${to}`;
    pairs[k] = (pairs[k] || 0) + 1;
  }
  if (total < 8) return null;
  const top = Object.entries(pairs)
    .map(([k, n]) => {
      const [from, to] = k.split('>');
      return { from, to, fromLabel: labelOf(from), toLabel: labelOf(to), n };
    })
    .filter((p) => p.n >= 3)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4);
  if (!top.length) return null;
  return { top, stickiness: Math.round((same / total) * 100), total };
}

// 3. Do books you finish in a streak get better stars than ones after a gap?
function momentum(seq) {
  const fast = [];
  const slow = [];
  for (let i = 1; i < seq.length; i++) {
    if (!seq[i].myRating) continue;
    const gap = Math.round((seq[i].dateRead - seq[i - 1].dateRead) / DAY);
    if (gap <= 2) fast.push(seq[i].myRating);
    else if (gap >= 7) slow.push(seq[i].myRating);
  }
  if (fast.length < 4 || slow.length < 4) return null;
  const f = mean(fast);
  const s = mean(slow);
  if (Math.abs(f - s) < 0.3) return null;
  return { fast: r1(f), slow: r1(s), nFast: fast.length, nSlow: slow.length, kind: f > s ? 'streak' : 'slowburn' };
}

// 4. Which day of the week do you actually finish books on?
function weekday(seq) {
  if (seq.length < 8) return null;
  const counts = Array(7).fill(0);
  seq.forEach((b) => counts[b.dateRead.getDay()]++);
  const peak = counts.indexOf(Math.max(...counts));
  const weekend = counts[0] + counts[6];
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  return {
    buckets: order.map((d) => ({ label: WEEKDAYS[d].slice(0, 3), count: counts[d], day: d })),
    peakDay: WEEKDAYS[peak],
    peakShare: Math.round((counts[peak] / seq.length) * 100),
    weekendShare: Math.round((weekend / seq.length) * 100),
    total: seq.length,
  };
}

// 5. Your busiest stretch, and what filled it.
function sprint(seq, genreOf, labelOf) {
  if (seq.length < 6) return null;
  const WINDOW = 21;
  let best = null;
  for (let i = 0; i < seq.length; i++) {
    let j = i;
    while (j + 1 < seq.length && (seq[j + 1].dateRead - seq[i].dateRead) / DAY <= WINDOW) j++;
    const n = j - i + 1;
    if (!best || n > best.n) best = { i, j, n };
  }
  if (best.n < 4) return null;
  const books = seq.slice(best.i, best.j + 1);
  const days = Math.max(1, Math.round((books[books.length - 1].dateRead - books[0].dateRead) / DAY) + 1);
  const pages = books.reduce((s, b) => s + (b.pages || 0), 0);
  const tally = (keyFn) => {
    const c = {};
    books.forEach((b) => {
      const k = keyFn(b);
      if (k) c[k] = (c[k] || 0) + 1;
    });
    const e = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    return e ? { key: e[0], n: e[1] } : null;
  };
  const byAuthor = tally((b) => b.author);
  const byGenre = tally((b) => genreOf(b));
  let theme = null;
  if (byAuthor && byAuthor.n / books.length >= 0.6) theme = { type: 'author', label: byAuthor.key, share: byAuthor.n / books.length };
  else if (byGenre && byGenre.n / books.length >= 0.6) theme = { type: 'genre', label: labelOf(byGenre.key), id: byGenre.key, share: byGenre.n / books.length };
  // Group the stretch by series so a Harry Potter run reads as one thing, not seven.
  // A box set is one Goodreads entry that holds several books ("#1-7", "Books 1-7", "7-Book Set"),
  // so each entry carries how many books it really is.
  const volumesOf = (title) => {
    const t = String(title || '');
    let m = /#\s*(\d+)\s*[-\u2013\u2014]\s*#?\s*(\d+)/.exec(t) || /\bbooks?\s+(\d+)\s*(?:-|\u2013|to|through)\s*(\d+)/i.exec(t);
    if (m) {
      const v = Number(m[2]) - Number(m[1]) + 1;
      if (v > 1 && v <= 60) return v;
    }
    m = /\b(\d{1,2})[\s-]*(?:book|volume|novel)s?\b/i.exec(t);
    if (m && Number(m[1]) > 1) return Number(m[1]);
    return 1;
  };
  // Titles without a "(Series, #n)" tag still group when one author's books open with the same two words
  // ("Harry Potter and the ...", "Harry Potter and the ..."), as long as at least three of them are in the stretch.
  const stemOf = (b) => {
    const w = String(b.title || '').replace(/\s*\(.*$/, '').replace(/[:,\u2013\u2014-].*$/, '').trim().split(/\s+/);
    while (w.length > 2 && /^(the|a|an)$/i.test(w[0])) w.shift();
    return w.length >= 2 ? w.slice(0, 2).join(' ') : '';
  };
  const stemCount = new Map();
  books.forEach((b) => {
    if (/\([^()]*#\s*\d/.test(String(b.title || ''))) return;
    const k = `${b.author}|${stemOf(b).toLowerCase()}`;
    stemCount.set(k, (stemCount.get(k) || 0) + 1);
  });
  const groups = [];
  const bySeries = new Map();
  let total = 0;
  books.forEach((b) => {
    const title = String(b.title || '');
    const vols = volumesOf(title);
    total += vols;
    const m = /\(([^()]*?),?\s*#\s*\d+[^()]*\)/.exec(title);
    let name = m ? m[1].trim() : '';
    if (!name && stemOf(b) && stemCount.get(`${b.author}|${stemOf(b).toLowerCase()}`) >= 3) name = stemOf(b);
    const whole = vols === 1 && /\b(complete|collection|box(ed)?\s*set|omnibus|saga|trilogy|series)\b/i.test(title.replace(/\([^()]*#\s*\d+\s*\)/, ''));
    if (!name && (vols > 1 || whole)) name = title.replace(/\s*[(:,].*$/, '').replace(/\s*\b(box(ed)?\s*set|collection|complete.*)$/i, '').trim();
    if (name) {
      let g = bySeries.get(name);
      if (!g) {
        g = { label: name, series: true, n: 0, genre: genreOf(b), from: b.dateRead };
        bySeries.set(name, g);
        groups.push(g);
      }
      g.n += vols;
      if (whole) g.whole = true;
    } else {
      groups.push({ label: title.replace(/\s*\(.*$/, '').trim(), series: false, n: 1, genre: genreOf(b), from: b.dateRead });
    }
  });
  const seriesRun = groups.filter((g) => g.series && g.n >= 3).sort((a, b) => b.n - a.n)[0] || null;
  return {
    groups,
    seriesRun,
    n: total,
    days,
    pages,
    from: books[0].dateRead,
    to: books[books.length - 1].dateRead,
    theme,
    perDay: days ? Math.round(pages / days) : null,
    books,
    volumes: books.map((b) => volumesOf(b.title)),
    genres: books.map((b) => genreOf(b)),
  };
}

// 6. Authors whose ratings fade (or grow) the more of them you read.
function authorArc(seq) {
  const by = {};
  seq.forEach((b) => {
    if (!b.author || !b.myRating) return;
    (by[b.author] = by[b.author] || []).push(b);
  });
  const arcs = Object.entries(by)
    .filter(([, list]) => list.length >= 3)
    .map(([author, list]) => {
      const ratings = list.map((b) => b.myRating);
      const half = Math.floor(ratings.length / 2);
      const first = mean(ratings.slice(0, Math.max(1, half)));
      const last = mean(ratings.slice(-Math.max(1, half)));
      return { author, ratings, titles: list.map((b) => b.title), change: last - first };
    });
  if (!arcs.length) return null;
  const fade = [...arcs].sort((a, b) => a.change - b.change)[0];
  const grow = [...arcs].sort((a, b) => b.change - a.change)[0];
  const rows = [];
  if (fade.change <= -0.7) rows.push({ ...fade, kind: 'fade' });
  if (grow.change >= 0.7 && grow.author !== fade.author) rows.push({ ...grow, kind: 'grow' });
  if (!rows.length) return null;
  rows.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  return { rows };
}

// 7. Do you like the openers more than the sequels?
function seriesSlump(read) {
  const by = {};
  read.forEach((b) => {
    if (!b.myRating) return;
    const info = parseSeriesInfo(b.title);
    if (!info) return;
    (by[info.seriesName] = by[info.seriesName] || []).push({ n: info.entryNumber, r: b.myRating });
  });
  const opener = [];
  const later = [];
  let seriesCount = 0;
  Object.values(by).forEach((list) => {
    if (list.length < 2) return;
    const min = Math.min(...list.map((x) => x.n));
    const first = list.filter((x) => x.n === min);
    const rest = list.filter((x) => x.n > min);
    if (!first.length || !rest.length) return;
    seriesCount++;
    opener.push(mean(first.map((x) => x.r)));
    later.push(mean(rest.map((x) => x.r)));
  });
  if (seriesCount < 3) return null;
  const o = mean(opener);
  const l = mean(later);
  if (Math.abs(o - l) < 0.25) return null;
  return { opener: r1(o), later: r1(l), seriesCount, kind: l < o ? 'slump' : 'payoff' };
}

// 8. Paper, pixels or audio: does the format change what you give it?
function paperVsPixels(read) {
  const by = {};
  read.forEach((b) => {
    if (!b.binding || !b.myRating) return;
    const f = normalizeBinding(b.binding);
    if (f === 'Other') return;
    (by[f] = by[f] || []).push(b);
  });
  const groups = Object.entries(by)
    .filter(([, list]) => list.length >= 4)
    .map(([label, list]) => ({
      label,
      n: list.length,
      avg: mean(list.map((b) => b.myRating)),
      pages: Math.round(mean(list.filter((b) => b.pages).map((b) => b.pages)) || 0),
    }))
    .sort((a, b) => b.avg - a.avg);
  if (groups.length < 2) return null;
  const gap = groups[0].avg - groups[groups.length - 1].avg;
  if (gap < 0.3) return null;
  return { groups: groups.map((g) => ({ ...g, avg: r1(g.avg) })), best: groups[0], worst: groups[groups.length - 1], gap: r1(gap) };
}

// 9. Do you write more when a book lets you down?
function reviewTemper(read) {
  const low = [];
  const high = [];
  read.forEach((b) => {
    if (!b.review) return;
    const w = words(b.review);
    const tone = reviewTone(b.myRating, b.review);
    if (tone === 'low') low.push(w);
    else if (tone === 'love') high.push(w);
  });
  if (low.length < 3 || high.length < 3) return null;
  const l = mean(low);
  const h = mean(high);
  const ratio = l > h ? l / h : h / l;
  if (ratio < 1.4) return null;
  return { lowWords: Math.round(l), highWords: Math.round(h), ratio: Math.round(ratio * 10) / 10, kind: l > h ? 'grumble' : 'gush', nLow: low.length, nHigh: high.length };
}

// 10. The genre that's tied to a season.
function genreSeason(seq, genreOf, labelOf) {
  const by = {};
  seq.forEach((b) => {
    const g = genreOf(b);
    if (!g) return;
    (by[g] = by[g] || []).push(seasonOf(b.dateRead));
  });
  let best = null;
  Object.entries(by).forEach(([g, list]) => {
    if (list.length < 6) return;
    const c = [0, 0, 0, 0];
    list.forEach((s) => c[s]++);
    const peak = c.indexOf(Math.max(...c));
    const share = c[peak] / list.length;
    if (!best || share > best.share) best = { genre: g, label: labelOf(g), counts: c, peak, share, n: list.length };
  });
  if (!best || best.share < 0.5) return null;
  return {
    ...best,
    season: SEASONS[best.peak],
    buckets: SEASONS.map((s, i) => ({ label: s, count: best.counts[i] })),
    pct: Math.round(best.share * 100),
  };
}

// 11. How long each kind of book waits on your shelf before you read it.
function shelfLag(read, genreOf, labelOf) {
  const by = {};
  read.forEach((b) => {
    const g = genreOf(b);
    if (!g || !b.dateAdded || !b.dateRead) return;
    const d = Math.round((b.dateRead - b.dateAdded) / DAY);
    if (d < 0) return;
    (by[g] = by[g] || []).push(d);
  });
  const rows = Object.entries(by)
    .filter(([, l]) => l.length >= 3)
    .map(([g, l]) => ({ id: g, label: labelOf(g), days: Math.round(median(l)), n: l.length }))
    .sort((a, b) => a.days - b.days);
  if (rows.length < 3) return null;
  const fastest = rows[0];
  const slowest = rows[rows.length - 1];
  if (slowest.days - fastest.days < 14) return null;
  return { rows, fastest, slowest };
}

// 12. Books that have been on a screen.
function adapted(read, extra) {
  const hits = [];
  read.forEach((b) => {
    const a = ADAPTATIONS[titleKey(b.title)] || ADAPTED_SERIES[seriesKey(b.title)] || extra?.get(titleKey(b.title));
    if (a) hits.push({ book: b, ...a });
  });
  if (hits.length < 3) return null;
  const groups = {};
  hits.forEach((h) => {
    const g = (groups[h.g] = groups[h.g] || { name: h.g, note: h.note, books: 0, y: h.y });
    g.books++;
    if (h.y < g.y) {
      g.y = h.y;
      g.note = h.note;
    }
  });
  const rows = Object.values(groups).sort((a, b) => b.books - a.books || a.y - b.y);
  // Did you read it after the screen version was out?
  const dated = hits.filter((h) => h.book.dateRead);
  const after = dated.filter((h) => h.book.dateRead.getFullYear() >= h.y).length;
  const rate = (list) => list.filter((b) => b.myRating).map((b) => b.myRating);
  const hitSet = new Set(hits.map((h) => h.book));
  const withR = mean(rate(hits.map((h) => h.book)));
  const without = mean(rate(read.filter((b) => !hitSet.has(b))));
  const gap = withR != null && without != null && hits.length >= 5 && read.length - hits.length >= 5 ? withR - without : 0;
  return {
    count: hits.length,
    total: read.length,
    pct: Math.round((hits.length / read.length) * 100),
    rows,
    datedCount: dated.length,
    after,
    ratingWith: withR != null ? r1(withR) : null,
    ratingWithout: without != null ? r1(without) : null,
    ratingGap: Math.abs(gap) >= 0.2 ? gap : 0,
  };
}

// 13. Which letters of the alphabet your authors cover.
function alphabet(read) {
  const SUFFIX = /^(jr|sr|ii|iii|iv|md|phd)\.?$/i;
  const counts = {};
  const authors = new Set();
  read.forEach((b) => {
    if (!b.author || authors.has(b.author)) return;
    authors.add(b.author);
    const parts = b.author.replace(/,.*$/, '').trim().split(/\s+/).filter((p) => !SUFFIX.test(p));
    const surname = parts[parts.length - 1] || '';
    const ch = surname.normalize('NFKD').replace(/[^A-Za-z]/g, '').charAt(0).toUpperCase();
    if (ch) counts[ch] = (counts[ch] || 0) + 1;
  });
  if (authors.size < 8) return null;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => ({ letter: l, n: counts[l] || 0 }));
  const covered = letters.filter((l) => l.n).length;
  const missing = letters.filter((l) => !l.n).map((l) => l.letter);
  const busiest = [...letters].sort((a, b) => b.n - a.n)[0];
  return { letters, covered, missing, busiest, authors: authors.size };
}

// 14. Title length vs stars.
function titleLength(read) {
  const groups = { short: [], mid: [], long: [] };
  read.forEach((b) => {
    if (!b.myRating) return;
    const w = words(String(b.title).replace(/\s*\(.*?\)\s*/g, '').split(':')[0]);
    if (!w) return;
    (w <= 2 ? groups.short : w <= 4 ? groups.mid : groups.long).push(b.myRating);
  });
  const defs = [
    { key: 'short', label: 'Short titles', sub: 'one or two words', list: groups.short },
    { key: 'mid', label: 'Medium titles', sub: 'three or four words', list: groups.mid },
    { key: 'long', label: 'Long titles', sub: 'five or more words', list: groups.long },
  ]
    .filter((g) => g.list.length >= 4)
    .map((g) => ({ key: g.key, label: g.label, sub: g.sub, n: g.list.length, avg: mean(g.list) }));
  if (defs.length < 2) return null;
  const sorted = [...defs].sort((a, b) => b.avg - a.avg);
  const gap = sorted[0].avg - sorted[sorted.length - 1].avg;
  if (gap < 0.3) return null;
  const fix = (g) => ({ ...g, avg: r1(g.avg) });
  return { groups: defs.map(fix), best: fix(sorted[0]), worst: fix(sorted[sorted.length - 1]), gap: r1(gap) };
}

const COUNTRY_ALIAS = {
  'United Kingdom of Great Britain and Ireland': 'United Kingdom',
  'Kingdom of Great Britain': 'United Kingdom',
  'Kingdom of England': 'United Kingdom',
  England: 'United Kingdom',
  Scotland: 'United Kingdom',
  Wales: 'United Kingdom',
  'Northern Ireland': 'United Kingdom',
  'German Empire': 'Germany',
  'Nazi Germany': 'Germany',
  'Weimar Republic': 'Germany',
  'West Germany': 'Germany',
  'East Germany': 'Germany',
  'Russian Empire': 'Russia',
  'Soviet Union': 'Russia',
  'Russian Soviet Federative Socialist Republic': 'Russia',
  'Austria-Hungary': 'Austria',
  'Austrian Empire': 'Austria',
  'Ottoman Empire': 'Turkey',
  'Kingdom of Italy': 'Italy',
  'French Third Republic': 'France',
  'Kingdom of France': 'France',
  'French Empire': 'France',
  'Czechoslovakia': 'Czechia',
  'Colony of New Zealand': 'New Zealand',
  'British India': 'India',
  'Dominion of India': 'India',
  'Empire of Japan': 'Japan',
  'Spanish Empire': 'Spain',
  'Kingdom of Ireland': 'Ireland',
  'Irish Free State': 'Ireland',
  "People's Republic of China": 'China',
  'Qing dynasty': 'China',
};
const cleanCountry = (c) => COUNTRY_ALIAS[c] || c;

// 15. Where your authors are from (Wikidata).
function authorCountries(read, authors) {
  if (!authors?.size) return null;
  const seen = new Set();
  const byCountry = {};
  let known = 0;
  let total = 0;
  read.forEach((b) => {
    const k = authorKey(b.author);
    if (!k || seen.has(k)) return;
    seen.add(k);
    total++;
    const a = authors.get(k);
    if (!a || !a.countries?.length) return;
    known++;
    new Set(a.countries.map(cleanCountry)).forEach((c) => (byCountry[c] = (byCountry[c] || 0) + 1));
  });
  const rows = Object.entries(byCountry).map(([country, n]) => ({ country, n })).sort((a, b) => b.n - a.n || a.country.localeCompare(b.country));
  if (known < 6 || rows.length < 3) return null;
  return { rows, countries: rows.length, known, total };
}

// 16. The generations on your shelf, and who is still alive.
function authorGenerations(read, authors) {
  if (!authors?.size) return null;
  const seen = new Set();
  const people = [];
  read.forEach((b) => {
    const k = authorKey(b.author);
    if (!k || seen.has(k)) return;
    seen.add(k);
    const a = authors.get(k);
    if (a && a.born) people.push({ name: b.author, born: a.born, died: a.died });
  });
  if (people.length < 8) return null;
  const sorted = [...people].sort((a, b) => a.born - b.born);
  const edges = [
    { label: 'Before 1900', test: (y) => y < 1900 },
    { label: '1900s', test: (y) => y >= 1900 && y < 1940 },
    { label: '1940s', test: (y) => y >= 1940 && y < 1960 },
    { label: '1960s', test: (y) => y >= 1960 && y < 1980 },
    { label: '1980+', test: (y) => y >= 1980 },
  ];
  const buckets = edges.map((e) => ({ label: e.label, count: people.filter((p) => e.test(p.born)).length }));
  const gone = people.filter((p) => p.died).length;
  return {
    buckets,
    oldest: sorted[0],
    youngest: sorted[sorted.length - 1],
    median: sorted[Math.floor(sorted.length / 2)].born,
    span: sorted[sorted.length - 1].born - sorted[0].born,
    gone,
    total: people.length,
  };
}

// 17. How old the author was when the book first came out.
function authorAges(read, authors) {
  if (!authors?.size) return null;
  const rows = [];
  read.forEach((b) => {
    const a = authors.get(authorKey(b.author));
    if (!a || !a.born || !b.originalPublicationYear) return;
    const age = b.originalPublicationYear - a.born;
    if (age < 14 || age > 100) return;
    if (a.died && b.originalPublicationYear > a.died) return;
    rows.push({ title: String(b.title).replace(/\s*\(.*?\)\s*/g, '').split(':')[0].trim(), author: b.author, age });
  });
  if (rows.length < 8) return null;
  const sorted = [...rows].sort((a, b) => a.age - b.age);
  const med = median(rows.map((r) => r.age));
  return { median: Math.round(med), youngest: sorted.slice(0, 3), oldest: sorted.slice(-3).reverse(), n: rows.length };
}

// Hype vs. hidden gems: how many people have shelved each book.
const HYPE_TIERS = [
  { id: 'hype', label: 'Everywhere', min: 5000 },
  { id: 'known', label: 'Well known', min: 1000 },
  { id: 'quiet', label: 'Under the radar', min: 200 },
  { id: 'gem', label: 'Hidden gem', min: 0 },
];
function hypeGems(read, pop) {
  if (!pop?.size) return null;
  const rows = [];
  read.forEach((b) => {
    const n = pop.get(titleKey(b.title));
    if (n == null || n <= 0) return;
    rows.push({ title: String(b.title).replace(/\s*\(.*?\)\s*/g, '').split(':')[0].trim(), author: b.author, n });
  });
  if (rows.length < 12) return null;
  const tiers = HYPE_TIERS.map((t) => ({ ...t, count: 0 }));
  rows.forEach((r) => {
    r.tier = tiers.find((t) => r.n >= t.min);
    r.tier.count++;
  });
  const sorted = [...rows].sort((a, b) => b.n - a.n);
  const top = sorted[0];
  const bottom = sorted[sorted.length - 1];
  if (top.n < bottom.n * 5) return null;
  const share = (ids) => Math.round((tiers.filter((t) => ids.includes(t.id)).reduce((s, t) => s + t.count, 0) / rows.length) * 100);
  return { n: rows.length, tiers, top, bottom, mainstream: share(['hype', 'known']), gems: share(['gem']), median: Math.round(median(rows.map((r) => r.n))) };
}

// 18. Who wrote your books.
function voices(read, authors) {
  if (!authors?.size) return null;
  const counts = {};
  let known = 0;
  read.forEach((b) => {
    const g = authors.get(authorKey(b.author))?.gender;
    if (!g) return;
    known++;
    const label = /^female$/i.test(g) ? 'Women' : /^male$/i.test(g) ? 'Men' : 'Another gender';
    counts[label] = (counts[label] || 0) + 1;
  });
  if (known < 10 || known < read.length * 0.7) return null;
  const rows = ['Women', 'Men', 'Another gender'].filter((l) => counts[l]).map((l) => ({ label: l, n: counts[l], pct: Math.round((counts[l] / known) * 100) }));
  return { rows, known, total: read.length };
}

// 21. Which era of publishing you rate highest.
function eraRating(read) {
  const eras = [
    { label: 'Before 2000', test: (y) => y < 2000 },
    { label: '2000s', test: (y) => y >= 2000 && y < 2010 },
    { label: '2010s', test: (y) => y >= 2010 && y < 2020 },
    { label: '2020s', test: (y) => y >= 2020 },
  ];
  const groups = eras
    .map((e) => {
      const l = read.filter((b) => b.myRating && b.originalPublicationYear && e.test(b.originalPublicationYear)).map((b) => b.myRating);
      return { label: e.label, n: l.length, avg: l.length ? mean(l) : null };
    })
    .filter((g) => g.n >= 4);
  if (groups.length < 3) return null;
  const sorted = [...groups].sort((a, b) => b.avg - a.avg);
  const gap = sorted[0].avg - sorted[sorted.length - 1].avg;
  if (gap < 0.3) return null;
  const fix = (g) => ({ ...g, avg: r1(g.avg) });
  return { groups: groups.map(fix), best: fix(sorted[0]), worst: fix(sorted[sorted.length - 1]) };
}

/**
 * genreOf(book) -> genre id or null; labelOf(id) -> display name.
 */
export function computeInsights(library, genreOf = () => null, labelOf = (x) => x, extra = {}) {
  const read = library.read;
  const seq = ordered(read);
  return {
    hangover: hangover(seq),
    palateCleanser: palateCleanser(seq, genreOf, labelOf),
    momentum: momentum(seq),
    weekday: weekday(seq),
    sprint: sprint(seq, genreOf, labelOf),
    authorArc: authorArc(seq),
    seriesSlump: seriesSlump(read),
    paperVsPixels: paperVsPixels(read),
    reviewTemper: reviewTemper(read),
    genreSeason: genreSeason(seq, genreOf, labelOf),
    shelfLag: shelfLag(read, genreOf, labelOf),
    adapted: adapted(read, extra.adaptations),
    authorCountries: authorCountries(read, extra.authors),
    authorGenerations: authorGenerations(read, extra.authors),
    authorAges: authorAges(read, extra.authors),
    voices: voices(read, extra.authors),
    hypeGems: hypeGems(read, extra.popularity),
    eraRating: eraRating(read),
    alphabet: alphabet(read),
    titleLength: titleLength(read),
  };
}
