import { reviewTone, wordTone, tellingWord } from '../../../lib/reviewTone';
// The garden-scene cards' own numbers. Each function returns null when a shelf doesn't have enough to say.
const DAY = 86400000;
const BIRTH_KEY = 'pp-birth-year';

export function loadBirthYear() {
  try {
    const y = Number(localStorage.getItem(BIRTH_KEY));
    return validBirthYear(y) ? y : null;
  } catch {
    return null;
  }
}
export function saveBirthYear(y) {
  try {
    localStorage.setItem(BIRTH_KEY, String(y));
  } catch {
    /* it still works for this visit */
  }
}
export const validBirthYear = (y) => Number.isInteger(y) && y >= 1900 && y <= new Date().getFullYear();

const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const fmtYear = (y) => (y < 0 ? `${-y} BC` : String(y));

/** How the book after a 5 out of 5 is rated, against every other book. */
export function bookHangover(sorted, clean) {
  const after = [];
  const rest = [];
  sorted.forEach((b, i) => {
    if (!b.myRating) return;
    const prev = sorted[i - 1];
    if (prev?.myRating === 5) after.push({ first: prev, next: b });
    else rest.push(b.myRating);
  });
  if (after.length < 4 || rest.length < 4) return null;
  const drop = Math.round((mean(rest) - mean(after.map((x) => x.next.myRating))) * 10) / 10;
  if (drop < 0.2) return null;
  const worst = after.filter((x) => x.next.myRating < 5).sort((a, b) => a.next.myRating - b.next.myRating || b.next.dateRead - a.next.dateRead)[0];
  if (!worst) return null;
  return { drop, book: worst.first, first: clean(worst.first.title), next: clean(worst.next.title), nextRating: worst.next.myRating };
}

/** The longest gap between two finishes, and the book that ended it. */
export function comebackBook(sorted, clean) {
  if (sorted.length < 5) return null;
  let best = null;
  for (let i = 1; i < sorted.length; i++) {
    const days = Math.round((sorted[i].dateRead - sorted[i - 1].dateRead) / DAY);
    if (!best || days > best.days) best = { days, i };
  }
  if (!best || best.days < 28) return null;
  const b = sorted[best.i];
  const after = sorted.slice(best.i + 1).filter((x) => x.dateRead - b.dateRead <= 92 * DAY).length;
  const years = best.days / 365.25;
  return {
    big: years >= 2 ? String(Math.round(years)) : String(best.days),
    unit: years >= 2 ? 'years underground' : 'days underground',
    book: b,
    title: clean(b.title),
    date: b.dateRead.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    month: b.dateRead.getMonth(),
    year: b.dateRead.getFullYear(),
    after,
  };
}

/** Which share of the shelf was published before the reader was born. */
export function olderThanYou(read, birth, clean) {
  const dated = read.filter((b) => Number.isFinite(b.originalPublicationYear));
  if (dated.length < 8) return null;
  if (!birth) return { ask: true };
  const by = [...dated].sort((a, b) => a.originalPublicationYear - b.originalPublicationYear);
  const older = by.filter((b) => b.originalPublicationYear < birth).length;
  const near = [...by].sort((a, b) => Math.abs(a.originalPublicationYear - birth) - Math.abs(b.originalPublicationYear - birth) || (b.myRating || 0) - (a.myRating || 0))[0];
  const gap = Math.abs(near.originalPublicationYear - birth);
  const pct = Math.round((older / by.length) * 100);
  return {
    birth,
    pct,
    share: older / by.length,
    oldest: fmtYear(by[0].originalPublicationYear),
    newest: fmtYear(by[by.length - 1].originalPublicationYear),
    headline: pct >= 50 ? 'Most of your shelf is older than you' : pct >= 15 ? 'Some of your shelf is older than you' : 'You\u2019re older than most of your shelf',
    stat: `${pct >= 15 ? pct : 100 - pct}%`,
    statLabel: pct >= 15 ? 'of your books were here before you were' : 'of your books are younger than you',
    body: gap === 0 ? `${clean(near.title)} arrived the same year you did.` : `Nearest in age: ${clean(near.title)}, ${fmtYear(near.originalPublicationYear)}.`,
  };
}

/** Books by the decade they were first published. Anything early shares one station. */
export function tuner(read) {
  const years = read.map((b) => b.originalPublicationYear).filter(Number.isFinite);
  if (years.length < 8) return null;
  const top = Math.floor(Math.max(...years) / 10) * 10;
  const cut = top - 40;
  const bins = [{ label: `Before ${cut}`, short: 'earlier', n: years.filter((y) => y < cut).length }];
  for (let d = cut; d <= top; d += 10) bins.push({ label: `the ${d}s`, short: `${d}s`, n: years.filter((y) => y >= d && y < d + 10).length });
  if (!bins[0].n) bins.shift();
  while (bins.length > 3 && !bins[0].n) bins.shift();
  if (bins.filter((b) => b.n).length < 2) return null;
  const peak = bins.reduce((m, b) => (b.n >= m.n ? b : m), bins[0]);
  const early = peak.short === 'earlier';
  const second = bins.filter((b) => b !== peak && b.n).sort((a, b) => b.n - a.n)[0];
  const say = (l) => l.charAt(0).toLowerCase() + l.slice(1);
  return {
    bins,
    peak: bins.indexOf(peak),
    headline: early ? 'You read the classics most' : `You read ${peak.label} most`,
    stat: `${peak.n} of ${years.length}`,
    statLabel: `books came out ${early ? `before ${cut}` : `in ${peak.label}`}`,
    body: `Next is ${say(second.label)}, with ${second.n}.`,
  };
}

const strip = (t) => String(t || '').replace(/<[^>]*>/g, ' ').replace(/&\w+;/g, ' ').replace(/\s+/g, ' ').trim();
/**
 * Two real reviews to draw: a long one from the group that gets more words, a short one from the other.
 * Length decides how many leaves a pot has. Tone decides whether they're alive.
 */
export function reviewPair(read, kind, clean) {
  const all = read
    .filter((b) => b.review)
    .map((b) => ({ title: clean(b.title), tone: reviewTone(b.myRating, b.review), says: wordTone(b.review), words: strip(b.review).split(' ').filter(Boolean) }))
    .filter((x) => x.tone && x.words.length);
  // A 2 star "terrific" may well be a joke, so it's only drawn when there's nothing clearer.
  const clash = (x) => (x.tone === 'love' ? x.says < 0 : x.says > 0) ? 1 : 0;
  const pick = (tone, dir) => all.filter((x) => x.tone === tone).sort((a, b) => clash(a) - clash(b) || dir * (a.words.length - b.words.length))[0];
  const long = pick(kind === 'grumble' ? 'low' : 'love', -1);
  const short = pick(kind === 'grumble' ? 'love' : 'low', 1);
  if (!long || !short || long.words.length <= short.words.length) return null;
  return { long, short: { ...short, word: tellingWord(short.words, short.tone) } };
}
