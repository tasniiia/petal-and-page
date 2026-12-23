import { useEffect, useState } from 'react';
import { coverUrlForBook } from './bookMetadata';

// Book covers, from Open Library (free, no key). A cover is fetched once, kept as an inline image, and reused:
// that keeps the picture steady, and lets a shared image include it (a picture loaded straight from another
// site can come out blank in an exported image). A book with no cover simply has none, and the app shows its flower.

const memo = new Map(); // key -> Promise<string | null>

export const coverKey = (b) => `${b.title}|${b.author}`;

async function toDataUrl(url) {
  try {
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) return null;
    const blob = await r.blob();
    if (!blob.type.startsWith('image/') || blob.size < 1500) return null; // tiny files are placeholders
    return await new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// Only Open Library is used here: its covers allow being copied into an inline image. Other sources
// (Google Books) block that, and often return a grey "image not available" tile, which we never want to show.
async function searchCover(book) {
  try {
    const t = String(book.title || '').replace(/\s*[(:].*$/, '').trim();
    const au = String(book.author || '').trim();
    if (!t) return null;
    const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(t)}${au ? `&author=${encodeURIComponent(au)}` : ''}&fields=cover_i&limit=5`;
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) return null;
    const j = await r.json();
    for (const doc of j.docs || []) {
      if (!doc.cover_i) continue;
      const d = await toDataUrl(`https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg?default=false`);
      if (d) return d;
    }
  } catch {
    /* no cover is fine */
  }
  return null;
}

/** Resolves to an inline image (data URL) for the book's cover, or null when there isn't one. */
export function loadCover(book) {
  if (!book) return Promise.resolve(null);
  const k = coverKey(book);
  if (!memo.has(k)) {
    memo.set(
      k,
      (async () => {
        const byIsbn = coverUrlForBook(book, 'M');
        let d = byIsbn ? await toDataUrl(byIsbn) : null;
        if (!d) d = await searchCover(book);
        return d;
      })(),
    );
  }
  return memo.get(k);
}

/** Loads covers for several books at once, giving up on slow ones. Returns { [coverKey]: dataUrl }. */
export async function loadCovers(books, timeoutMs = 10000) {
  const out = {};
  const seen = new Set();
  const list = books.filter((b) => b && !seen.has(coverKey(b)) && seen.add(coverKey(b)));
  await Promise.all(
    list.map((b) =>
      Promise.race([loadCover(b), new Promise((r) => setTimeout(() => r(null), timeoutMs))]).then((d) => {
        if (d) out[coverKey(b)] = d;
      }),
    ),
  );
  return out;
}

export function useCover(book) {
  const [src, setSrc] = useState(null);
  const key = book ? coverKey(book) : '';
  useEffect(() => {
    let live = true;
    setSrc(null);
    if (book) loadCover(book).then((d) => live && setSrc(d));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return src;
}
