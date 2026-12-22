// Details you fill in yourself when the Goodreads export left them blank: a finish date, page count,
// rating or first-publication year. Kept in this browser, keyed by title and author, so they survive
// re-uploading a newer export. Only the fields you set are stored; everything else stays as exported.

import { titleKey, authorKey } from './genres';

const KEY = 'petalpage.bookEdits.v1';

export const bookEditKey = (book) => `${titleKey(book.title)}|${authorKey(book.author)}`;

export function loadEdits() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function saveEdits(edits) {
  try {
    localStorage.setItem(KEY, JSON.stringify(edits));
    return true;
  } catch {
    return false; // private mode / storage full: the edits last for this visit only
  }
}

/** Merge a patch ({dateRead: 'YYYY-MM-DD', pages, myRating, originalPublicationYear}) into one book's edits. */
export function withEdit(edits, book, patch) {
  const k = bookEditKey(book);
  const next = { ...edits, [k]: { ...(edits[k] || {}), ...patch } };
  return next;
}

export function withoutEdit(edits, book) {
  const next = { ...edits };
  delete next[bookEditKey(book)];
  return next;
}

function patchBook(book, e) {
  if (!e) return book;
  const out = { ...book, edited: true };
  if (e.dateRead) {
    const d = new Date(`${e.dateRead}T12:00:00`);
    if (!Number.isNaN(d.getTime())) out.dateRead = d;
  }
  if (e.pages) out.pages = e.pages;
  if (e.myRating) out.myRating = e.myRating;
  if (e.originalPublicationYear) out.originalPublicationYear = e.originalPublicationYear;
  return out;
}

/** The library with your own details laid over the export. Untouched books keep their identity. */
export function applyBookEdits(library, edits) {
  if (!library || !Object.keys(edits).length) return library;
  const cache = new Map();
  const fix = (b) => {
    if (!cache.has(b)) cache.set(b, patchBook(b, edits[bookEditKey(b)]));
    return cache.get(b);
  };
  return {
    ...library,
    all: library.all.map(fix),
    read: library.read.map(fix),
    toRead: library.toRead.map(fix),
    currentlyReading: library.currentlyReading.map(fix),
    dnf: library.dnf.map(fix),
  };
}

/** What a finished book is missing, in the order that matters most to the garden. */
export function missingDetails(book) {
  const out = [];
  if (!book.dateRead) out.push('finish date');
  if (!book.pages) out.push('pages');
  if (!book.myRating) out.push('rating');
  return out;
}

/** "2024-03-09" for a date input, in local time. */
export function toInputDate(d) {
  if (!d) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
