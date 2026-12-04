// Pure logic for Reading Goals — period math, progress calculation, and
// the streak rollover check. Kept free of IndexedDB calls so it's fully
// unit-testable, same split as vocabulary.js / vocabularyDb.js.

/**
 * Computes the start/end bounds and a stable string key for the CURRENT
 * instance of a recurring period, as of `referenceDate`. Goals are
 * recurring by design — a "quarterly books goal" always tracks whichever
 * quarter it currently is, the way a fitness app's weekly step goal
 * resets every week, rather than being a one-off target for a single
 * fixed date range.
 */
export function getPeriodBounds(period, referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth(); // 0-11

  if (period === 'month') {
    return {
      start: new Date(year, month, 1),
      end: new Date(year, month + 1, 0, 23, 59, 59, 999),
      key: `${year}-${String(month + 1).padStart(2, '0')}`,
    };
  }
  if (period === 'quarter') {
    const q = Math.floor(month / 3); // 0-3
    return {
      start: new Date(year, q * 3, 1),
      end: new Date(year, q * 3 + 3, 0, 23, 59, 59, 999),
      key: `${year}-Q${q + 1}`,
    };
  }
  if (period === 'year') {
    return {
      start: new Date(year, 0, 1),
      end: new Date(year, 11, 31, 23, 59, 59, 999),
      key: `${year}`,
    };
  }
  // 'all' — no bound at all, tracks everything ever
  return { start: null, end: null, key: 'all' };
}

/** The book's place in its series, from a Goodreads title like "Dune (Dune, #1)". 0 when it isn't numbered. */
export function seriesNumber(title) {
  const m = /\([^()]*?,?\s*#\s*(\d+(?:\.\d+)?)[^()]*\)/.exec(String(title || ''));
  return m ? Number(m[1]) : 0;
}

function inRange(date, start, end) {
  if (!date) return false;
  if (start && date < start) return false;
  if (end && date > end) return false;
  return true;
}

const PERIOD_LABELS = {
  month: 'this month',
  quarter: 'this quarter',
  year: 'this year',
  all: 'all time',
};

export function periodLabel(period) {
  return PERIOD_LABELS[period] || period;
}

// The cut-offs behind the newer goals. Everything is counted from your own export.
export const SLOW_BURN_PAGES = 500;
export const CLASSIC_BEFORE = 1950;
export const BACKLOG_DAYS = 365;

const GOAL_TYPE_LABELS = {
  books: 'books read',
  pages: 'pages read',
  authors: 'new authors',
  vocab: 'words logged',
  slowburn: `slow burns (${SLOW_BURN_PAGES}+ pages)`,
  classics: `classics (published before ${CLASSIC_BEFORE})`,
  decades: 'decades of publication',
  sequels: 'sequels (books #2 and up in a series)',
  backlog: `backlog books (on your list ${BACKLOG_DAYS / 365}+ year)`,
};

export function goalTypeLabel(type) {
  return GOAL_TYPE_LABELS[type] || type;
}

/**
 * Progress for the 4 goal types that need no network data at all — books,
 * pages, and vocab words are straightforward period counts; "new authors"
 * compares the period's authors against every author read BEFORE the
 * period started, which is free since author name is already in the CSV
 * for every book, past or present.
 */
export function computeLocalGoalProgress(goal, library, vocabEntries) {
  const { start, end } = getPeriodBounds(goal.period);

  if (goal.type === 'books') {
    const periodBooks = library.read.filter((b) => inRange(b.dateRead, start, end));
    return { current: periodBooks.length, target: goal.target, items: periodBooks.map((b) => b.title) };
  }

  if (goal.type === 'pages') {
    const periodBooks = library.read.filter((b) => inRange(b.dateRead, start, end));
    const current = periodBooks.reduce((sum, b) => sum + (b.pages || 0), 0);
    return {
      current,
      target: goal.target,
      items: periodBooks.filter((b) => b.pages).map((b) => `${b.title} (${b.pages}pg)`),
    };
  }

  if (goal.type === 'vocab') {
    const periodEntries = vocabEntries.filter((e) =>
      inRange(e.dateLearned ? new Date(e.dateLearned) : null, start, end)
    );
    return { current: periodEntries.length, target: goal.target, items: periodEntries.map((e) => e.word) };
  }

  if (goal.type === 'authors') {
    const periodBooks = library.read.filter((b) => inRange(b.dateRead, start, end));
    const priorAuthors = new Set(
      library.read.filter((b) => b.dateRead && start && b.dateRead < start).map((b) => b.author)
    );
    const newAuthors = [...new Set(periodBooks.filter((b) => !priorAuthors.has(b.author)).map((b) => b.author))];
    return { current: newAuthors.length, target: goal.target, items: newAuthors };
  }

  if (goal.type === 'slowburn') {
    const hits = library.read.filter((b) => inRange(b.dateRead, start, end) && (b.pages || 0) >= SLOW_BURN_PAGES);
    return { current: hits.length, target: goal.target, items: hits.map((b) => `${b.title} (${b.pages}pg)`) };
  }

  if (goal.type === 'classics') {
    const hits = library.read.filter(
      (b) => inRange(b.dateRead, start, end) && b.originalPublicationYear && b.originalPublicationYear < CLASSIC_BEFORE
    );
    return { current: hits.length, target: goal.target, items: hits.map((b) => `${b.title} (${b.originalPublicationYear})`) };
  }

  if (goal.type === 'decades') {
    const byDecade = new Map();
    library.read
      .filter((b) => inRange(b.dateRead, start, end) && b.originalPublicationYear)
      .forEach((b) => {
        const d = Math.floor(b.originalPublicationYear / 10) * 10;
        if (!byDecade.has(d)) byDecade.set(d, []);
        byDecade.get(d).push(b);
      });
    const decades = [...byDecade.keys()].sort((x, y) => x - y);
    return { current: decades.length, target: goal.target, items: decades.map((d) => `${d}s (${byDecade.get(d).length})`) };
  }

  if (goal.type === 'sequels') {
    const hits = library.read.filter((b) => inRange(b.dateRead, start, end) && seriesNumber(b.title) > 1);
    return { current: hits.length, target: goal.target, items: hits.map((b) => b.title) };
  }

  if (goal.type === 'backlog') {
    const hits = library.read.filter(
      (b) => inRange(b.dateRead, start, end) && b.dateAdded && (b.dateRead - b.dateAdded) / 86400000 >= BACKLOG_DAYS
    );
    return {
      current: hits.length,
      target: goal.target,
      items: hits.map((b) => `${b.title} (waited ${Math.round(((b.dateRead - b.dateAdded) / 86400000 / 365) * 10) / 10} yrs)`),
    };
  }

  return null;
}

/**
 * Checks whether a goal's tracked period has rolled over since it was
 * last checked, and if so, updates its streak: +1 if the just-finished
 * period's target was met, reset to 0 if not. Returns the goal unchanged
 * if the period hasn't rolled over yet. This is what makes "3 quarters in
 * a row" possible without a separate history store — each goal just
 * remembers the last period it checked and its running streak.
 *
 * `getPastProgress` is a callback the caller provides to compute progress
 * for the *previous* period specifically (genre goals need their own
 * async fetch for that older period, so this can't be fully self-
 * contained the way the rest of this file is).
 */
export function checkStreakRollover(goal, currentPeriodKey, pastProgress) {
  if (goal.lastCheckedPeriodKey === currentPeriodKey) {
    return goal; // no rollover — still the same period as last check
  }
  if (!goal.lastCheckedPeriodKey) {
    // First time this goal has ever been checked — nothing to roll over yet.
    return { ...goal, lastCheckedPeriodKey: currentPeriodKey };
  }
  const met = pastProgress != null && pastProgress.current >= pastProgress.target;
  return {
    ...goal,
    streak: met ? (goal.streak || 0) + 1 : 0,
    lastCheckedPeriodKey: currentPeriodKey,
  };
}

export function buildGoal({ type, target, period, label }) {
  return {
    id: crypto.randomUUID(),
    type,
    target: Number(target),
    period,
    label: label?.trim() || '',
    createdAt: new Date().toISOString(),
    streak: 0,
    lastCheckedPeriodKey: null,
  };
}
