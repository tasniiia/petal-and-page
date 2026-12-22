// Cross-feature insights connecting Pressed Words data back into Shelf
// Awareness. Kept separate from vocabulary.js since these functions need
// both a VocabularyEntry array AND the parsed library (for cross-
// referencing), whereas vocabulary.js's functions only ever need one or
// the other.

// Standard English Scrabble tile point values.
const SCRABBLE_VALUES = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

export function scrabbleScoreForWord(word) {
  return String(word)
    .toLowerCase()
    .split('')
    .reduce((sum, ch) => sum + (SCRABBLE_VALUES[ch] || 0), 0);
}

/**
 * Filters entries to a year scope the same way the rest of Year in Bloom
 * does — 'all' or a specific year — using dateLearned as the anchor, since
 * that's the one date every entry always has (inheritedReadDate is only
 * present for tracked books on the read shelf).
 */
function filterEntriesByScope(entries, yearScope) {
  if (yearScope === 'all') return entries;
  return entries.filter((e) => e.dateLearned && new Date(e.dateLearned).getFullYear() === yearScope);
}

const MIN_WORDS_FOR_SCRABBLE = 3;

/**
 * "Scrabble Power" — a purely gamified, deliberately arbitrary score. Not
 * trying to measure anything real about vocabulary quality, just fun and
 * shareable, same spirit as everything else in the free-form insight deck.
 */
export function computeScrabblePower(entries, yearScope) {
  const scoped = filterEntriesByScope(entries, yearScope);
  if (scoped.length < MIN_WORDS_FOR_SCRABBLE) return null;

  let totalScore = 0;
  let topWord = null;
  for (const entry of scoped) {
    const score = scrabbleScoreForWord(entry.word);
    totalScore += score;
    if (!topWord || score > topWord.score) topWord = { word: entry.word, score };
  }
  return { totalScore, topWord, wordCount: scoped.length };
}

const MIN_WORDS_FOR_ERA = 3;

/**
 * Cross-references an entry's first linked source book against the
 * CURRENT library to find that book's Original Publication Year —
 * deliberately not stored on the entry itself at save time, so this
 * works retroactively for every existing entry rather than only ones
 * saved after this feature shipped, and doesn't need a schema migration.
 * Uses the first linked book specifically when a word has more than one
 * (from being logged again for a different book) — a reasonable
 * simplification rather than trying to average or otherwise combine
 * multiple books' eras into one word's contribution.
 *
 * Real limitation worth being upfront about: this only works for entries
 * whose source book is still findable in your current library. Untracked
 * words ("Not from a tracked book") have no book to look up at all, and if
 * you've since uploaded a different CSV where that title/author no longer
 * appears, that entry's era can't be determined either. Both are excluded
 * from this calculation rather than guessed at.
 */
function findPublicationYear(entry, library) {
  const firstBook = entry.sourceBooks?.[0];
  if (!firstBook) return null;
  const match = (library.all || []).find(
    (b) => b.title === firstBook.title && (!firstBook.author || b.author === firstBook.author)
  );
  return match?.originalPublicationYear || null;
}

function eraLabelForYear(year) {
  if (year < 1900) {
    const century = Math.floor(year / 100) + 1;
    const ordinal = century === 19 ? '19th' : century === 18 ? '18th' : `${century}th`;
    return `${ordinal}-Century`;
  }
  if (year < 2000) return '20th-Century';
  return 'Modern-Era';
}

export function computeLinguisticEra(entries, library, yearScope) {
  const scoped = filterEntriesByScope(entries, yearScope);
  const withYears = scoped
    .map((e) => ({ entry: e, year: findPublicationYear(e, library) }))
    .filter((x) => x.year != null);

  if (withYears.length < MIN_WORDS_FOR_ERA) return null;

  const counts = {};
  withYears.forEach(({ year }) => {
    const label = eraLabelForYear(year);
    counts[label] = (counts[label] || 0) + 1;
  });

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const [dominantEra, dominantCount] = sorted[0];
  const pct = Math.round((dominantCount / withYears.length) * 100);
  const modernCount = counts['Modern-Era'] || 0;

  return {
    era: dominantEra,
    pct,
    dominantCount,
    totalWithYear: withYears.length,
    modernCount,
    persona: `${dominantEra} Reader`,
  };
}


/** The best-scoring words in the vault, for the Year in Bloom Scrabble card. */
export function computeScrabbleWords(entries, yearScope, n = 5) {
  const scoped = filterEntriesByScope(entries, yearScope);
  if (scoped.length < MIN_WORDS_FOR_SCRABBLE) return null;
  const seen = new Set();
  const words = [];
  let total = 0;
  for (const entry of scoped) {
    const score = scrabbleScoreForWord(entry.word);
    total += score;
    const key = String(entry.word).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    words.push({ word: entry.word, score });
  }
  words.sort((a, b) => b.score - a.score || a.word.localeCompare(b.word));
  return { total, count: scoped.length, words: words.slice(0, n) };
}

/** How many vault words came from books of each decade, for the Year in Bloom era hill. */
export function computeEraDecades(entries, library, yearScope) {
  const scoped = filterEntriesByScope(entries, yearScope);
  const years = scoped.map((e) => findPublicationYear(e, library)).filter((y) => y != null && y > 1000);
  if (years.length < MIN_WORDS_FOR_ERA) return null;
  const counts = new Map();
  years.forEach((y) => counts.set(Math.floor(y / 10) * 10, (counts.get(Math.floor(y / 10) * 10) || 0) + 1));
  const keys = [...counts.keys()];
  const lo = Math.min(...keys);
  const hi = Math.max(...keys);
  const decades = [];
  for (let d = lo; d <= hi; d += 10) decades.push([d, counts.get(d) || 0]);
  if (decades.length < 3) {
    // Pad with empty decades either side so the hill has room to rise.
    decades.unshift([lo - 10, 0]);
    decades.push([hi + 10, 0]);
  }
  const before = years.filter((y) => y < 2000).length;
  return { decades, before, since: years.length - before, total: years.length };
}

/**
 * Converts whichever insights actually had enough data into slide objects
 * matching the shape every other Year in Bloom card already uses — so
 * they render through the exact same FlipCard/Slide
 * components with zero new UI code.
 * "Pressed Words premium metrics" request.
 */
export function buildVocabInsightSlides({ scrabblePower, linguisticEra, scopeLabel, deep = [] }) {
  const slides = [];
  const periodWord = scopeLabel === 'All Time' ? 'all-time' : `${scopeLabel}`;

  if (scrabblePower) {
    const { totalScore, topWord, wordCount } = scrabblePower;
    slides.push({
      id: 'scrabblePower',
      kind: 'stat',
      eyebrow: 'Vocabulary power score',
      headline: 'Your Scrabble Power',
      stat: String(totalScore),
      statLabel: `across ${wordCount} logged word${wordCount === 1 ? '' : 's'}`,
      body: `Your ${periodWord} vocabulary growth is worth ${totalScore} Scrabble points. Your highest-value word was "${topWord.word}" (${topWord.score} points).`,
    });
  }

  if (linguisticEra) {
    const { era, pct, dominantCount, totalWithYear, modernCount, persona } = linguisticEra;
    const eraPhrase = era.replace('-', ' ').toLowerCase();
    slides.push({
      id: 'linguisticEra',
      kind: 'stat',
      eyebrow: 'Your reading era',
      headline: persona,
      stat: `${pct}%`,
      statLabel: `of ${totalWithYear} traceable words came from books published in the ${eraPhrase}`,
      body: `Every word in your vault is tied to the book you learned it from, so this isn't about the words' own age. ${dominantCount} of ${totalWithYear} traceable words came from books published in the ${eraPhrase}.${
        modernCount ? ` Only ${modernCount} came from a book published in the modern era.` : ''
      }`,
    });
  }

  return [...slides, ...deep];
}

// ---------------------------------------------------------------------------
// Deeper looks at the vault. These connect the words you saved to the books,
// genres and months they came from. Each returns a ready-made card, or null
// when there isn't enough in the vault to say anything real.
// ---------------------------------------------------------------------------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const cleanTitle = (t) => String(t || '').replace(/\s*\(.*?\)\s*/g, '').split(':')[0].trim();
const listWords = (arr) => (arr.length <= 1 ? arr[0] || '' : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`);

function wordiestBook(entries) {
  const by = {};
  entries.forEach((e) =>
    (e.sourceBooks || []).forEach((b) => {
      const k = `${b.title}|${b.author || ''}`;
      const r = (by[k] = by[k] || { title: cleanTitle(b.title), author: b.author, words: [] });
      r.words.push(e.word);
    })
  );
  const rows = Object.values(by).sort((a, b) => b.words.length - a.words.length);
  if (!rows.length || rows[0].words.length < 2 || entries.length < 4) return null;
  const top = rows[0];
  return {
    id: 'wordiestBook',
    kind: 'bookList',
    flower: 'hibiscus',
    eyebrow: 'Most word-rich book',
    headline: `"${top.title}" taught you ${top.words.length} words`,
    bookList: rows.slice(0, 3).map((r) => ({ title: r.title, author: r.author || '', sublabel: `${r.words.length} word${r.words.length === 1 ? '' : 's'}` })),
    body: `Words you saved from it: ${listWords(top.words.slice(0, 4))}.`,
    notability: 0.6,
  };
}

function wordShape(entries) {
  const words = entries.map((e) => String(e.word || '').trim()).filter((w) => /[a-z]/i.test(w));
  if (words.length < 8) return null;
  const letters = (w) => w.replace(/[^a-z]/gi, '').length;
  const sorted = [...words].sort((a, b) => letters(b) - letters(a));
  const longest = sorted[0];
  const shortest = sorted[sorted.length - 1];
  const avg = words.reduce((n, w) => n + letters(w), 0) / words.length;
  return {
    id: 'wordShape',
    kind: 'stat',
    flower: 'sunflower',
    eyebrow: 'The longest word',
    headline: `${letters(longest)} letters long`,
    stat: longest,
    statLabel: 'the longest word in your vault',
    body: `Your words average ${avg.toFixed(1)} letters. The shortest is "${shortest}" at ${letters(shortest)}.`,
    notability: 0.5,
  };
}

const PLURAL = { noun: 'nouns', verb: 'verbs', adjective: 'adjectives', adverb: 'adverbs' };

function partsOfSpeech(entries) {
  const counts = {};
  let n = 0;
  entries.forEach((e) => {
    const p = String(e.partOfSpeech || '').toLowerCase().trim();
    if (!p) return;
    counts[p] = (counts[p] || 0) + 1;
    n++;
  });
  if (n < 8) return null;
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const [top, topN] = rows[0];
  return {
    id: 'partsOfSpeech',
    kind: 'rankedBars',
    flower: 'daisy',
    eyebrow: 'What you collect',
    headline: `You collect ${PLURAL[top] || `${top}s`}`,
    rankedBars: rows.map(([p, c]) => ({ label: p.charAt(0).toUpperCase() + p.slice(1), count: `${c} (${Math.round((c / n) * 100)}%)`, pct: Math.round((c / topN) * 100) })),
    body: `${Math.round((topN / n) * 100)}% of the ${n} words in your vault with a part of speech are ${PLURAL[top] || `${top}s`}.`,
    notability: 0.45,
  };
}

function vocabByGenre(entries, library, genreOf, labelOf, flowerOf) {
  if (!genreOf) return null;
  const readTitles = {};
  (library.read || []).forEach((b) => {
    const g = genreOf(b.title);
    if (g) readTitles[b.title] = g;
  });
  const booksIn = {};
  Object.values(readTitles).forEach((g) => (booksIn[g] = (booksIn[g] || 0) + 1));
  const wordsIn = {};
  entries.forEach((e) =>
    (e.sourceBooks || []).forEach((b) => {
      const g = readTitles[b.title];
      if (g) wordsIn[g] = (wordsIn[g] || 0) + 1;
    })
  );
  const rows = Object.keys(booksIn)
    .filter((g) => booksIn[g] >= 3)
    .map((g) => ({ id: g, label: labelOf(g), per: (wordsIn[g] || 0) / booksIn[g], words: wordsIn[g] || 0, books: booksIn[g] }))
    .sort((a, b) => b.per - a.per);
  const total = Object.values(wordsIn).reduce((a, b) => a + b, 0);
  if (rows.length < 3 || total < 6 || rows[0].per <= 0) return null;
  const top = rows[0];
  const max = top.per;
  return {
    id: 'vocabByGenre',
    kind: 'rankedBars',
    flower: 'orchid',
    eyebrow: 'Where your words come from',
    headline: `${top.label} gives you the most words`,
    rankedBars: rows.slice(0, 5).map((r) => ({ label: r.label, count: `${r.per.toFixed(1)} per book`, pct: Math.max(3, Math.round((r.per / max) * 100)), flower: flowerOf(r.id) })),
    body: `Words saved per finished book, by genre. ${top.label} gave you ${top.words} words across ${top.books} books.`,
    notability: 0.65,
  };
}

function vocabRhythm(entries) {
  const dated = entries.filter((e) => e.dateLearned);
  const counts = Array(12).fill(0);
  dated.forEach((e) => counts[new Date(e.dateLearned).getMonth()]++);
  if (dated.length < 10 || counts.filter(Boolean).length < 3) return null;
  const peak = counts.indexOf(Math.max(...counts));
  return {
    id: 'vocabRhythm',
    kind: 'histogram',
    flower: 'daffodil',
    eyebrow: 'When you learn words',
    headline: `${MONTH_NAMES[peak]} is your word month`,
    histogram: MONTHS.map((label, i) => ({ label, count: counts[i] })),
    body: `${counts[peak]} of your ${dated.length} words were saved in ${MONTH_NAMES[peak]}.`,
    notability: 0.4,
  };
}

/** All the deeper vault cards that have enough data, for the given scope. */
export function computeVocabDeepSlides(entries, library, yearScope, { genreOf, labelOf, flowerOf } = {}) {
  const scoped = filterEntriesByScope(entries, yearScope);
  return [
    wordiestBook(scoped),
    vocabByGenre(scoped, library, genreOf, labelOf || ((x) => x), flowerOf || (() => 'dahlia')),
    partsOfSpeech(scoped),
    wordShape(scoped),
    vocabRhythm(scoped),
  ].filter(Boolean);
}
