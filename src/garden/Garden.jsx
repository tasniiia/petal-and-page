import { useEffect, useMemo, useState } from 'react';
import { isBookCached, prefetchLibraryMetadata } from '../lib/bookMetadata';
import { Sprout, Flower2 } from 'lucide-react';
import { classifyBook, GENRES, GENRE_BY_ID } from '../lib/genres';
import { bucketForPages, FlowerIcon, useFlowerArt } from './FlowerDefs';
import FlowerSettings from './FlowerSettings';

const W = 360;
const H = 340;
const SOIL_Y = 308;

const PLURAL = {
  poppy: 'poppies', sunflower: 'sunflowers', lavender: 'lavender', rose: 'roses', daisy: 'daisies',
  dahlia: 'dahlias', tulip: 'tulips', peony: 'peonies', forgetmenot: 'forget-me-nots', marigold: 'marigolds',
  lily: 'lilies', cosmos: 'cosmos', zinnia: 'zinnias', orchid: 'orchids', bluebell: 'bluebells',
};

function rand(str, salt = '') {
  let h = 2166136261;
  const s = str + salt;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const fmtDate = (d) => (d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'date unknown');

/** Lays every finished book out as a flower, back rows first. */
function layout(books) {
  const n = books.length;
  const rows = n <= 10 ? 2 : n <= 26 ? 3 : n <= 48 ? 4 : n <= 90 ? 5 : 6;
  const f0 = Math.max(0.42, 1.06 - 0.11 * rows);
  const buckets = Array.from({ length: rows }, () => []);
  books.forEach((b, i) => buckets[i % rows].push(b)); // each row spans the whole year
  const out = [];
  buckets.forEach((list, r) => {
    const t = rows === 1 ? 1 : r / (rows - 1);
    const by = 222 + t * (SOIL_Y - 4 - 222);
    const f = f0 + (1.04 - f0) * t;
    list.forEach((book, j) => {
      const x = ((j + 0.5) / list.length) * (W - 20) + 10 + (rand(book.title, 'x') - 0.5) * 8;
      out.push({ book, x, by, f, row: r, tilt: (rand(book.title, 't') - 0.5) * 8, bucket: bucketForPages(book.pages) });
    });
  });
  return out;
}

export default function Garden({ library, choices, onChoicesChange }) {
  const art = useFlowerArt();
  const years = useMemo(() => {
    const ys = new Set(library.read.filter((b) => b.dateRead).map((b) => b.dateRead.getFullYear()));
    return [...ys].sort((a, b) => b - a);
  }, [library.read]);
  const [year, setYear] = useState(years[0] ?? 'all');
  const [picked, setPicked] = useState(null);
  const [editing, setEditing] = useState(false);

  const books = useMemo(() => {
    const list = year === 'all' ? library.read : library.read.filter((b) => b.dateRead && b.dateRead.getFullYear() === year);
    return [...list].sort((a, b) => (a.dateRead?.getTime() ?? 0) - (b.dateRead?.getTime() ?? 0));
  }, [library.read, year]);

  // Genres come from each book's subjects, which have to be looked up once.
  // Until that finishes, unknown books grow as "everything else".
  const [lookups, setLookups] = useState(0);
  const [sorting, setSorting] = useState(null);
  useEffect(() => {
    const todo = books.filter((b) => !isBookCached(b));
    if (!todo.length) return undefined;
    let live = true;
    setSorting({ done: 0, total: todo.length });
    prefetchLibraryMetadata(todo, {
      concurrency: 3,
      onProgress: (done, total) => live && setSorting({ done, total }),
    })
      .catch(() => {})
      .finally(() => {
        if (!live) return;
        setSorting(null);
        setLookups((n) => n + 1);
      });
    return () => {
      live = false;
    };
  }, [books]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const planted = useMemo(() => layout(books).map((p) => ({ ...p, genre: classifyBook(p.book) })), [books, lookups]);

  const counts = useMemo(() => {
    const c = {};
    planted.forEach((p) => (c[p.genre] = (c[p.genre] || 0) + 1));
    return GENRES.map((g) => ({ ...g, n: c[g.id] || 0, flower: choices[g.id] })).filter((g) => g.n > 0).sort((a, b) => b.n - a.n);
  }, [planted, choices]);

  const top = counts[0];
  const growing = library.currentlyReading.length;
  const selected = picked && planted.find((p) => p.book === picked);
  const label = year === 'all' ? 'All your reading' : String(year);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-4 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-6">
        <div className="min-w-0">
          <h1 className="text-[32px] sm:text-[44px] leading-[1.05]">
            {planted.length === 0
              ? year === 'all'
                ? 'Nothing planted yet.'
                : `${year} is still bare soil.`
              : year === 'all'
                ? 'The whole meadow.'
                : `${year} was a garden.`}
          </h1>
          <p className="mt-2 text-[16px] text-ink/75">
            {planted.length === 0
              ? 'Finish a book and the first flower comes up.'
              : `${planted.length} ${planted.length === 1 ? 'book' : 'books'} in bloom${
                  top ? `, mostly ${PLURAL[top.flower] || top.flower}` : ''
                }${growing ? `, ${growing} still growing` : ''}.`}
          </p>
          {sorting && (
            <p className="mt-1 text-[13px] text-ink/60" role="status">
              Sorting genres: {sorting.done} of {sorting.total} books looked up…
            </p>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto max-w-full pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Choose a year">
          {[...years, 'all'].map((y) => (
            <button
              key={y}
              onClick={() => {
                setYear(y);
                setPicked(null);
              }}
              aria-pressed={year === y}
              className={`shrink-0 font-display font-semibold text-[14px] px-3.5 py-1.5 rounded-full border transition-colors ${
                year === y ? 'bg-ink text-white border-ink' : 'border-line bg-white text-ink/80 hover:border-ink/50'
              }`}
            >
              {y === 'all' ? 'All time' : y}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-6 lg:gap-8 items-start">
        <div>
          <div className="rounded-2xl overflow-hidden border border-line bg-mint">
            <svg viewBox={`0 0 ${W} ${H}`} className="block w-full h-auto" role="group" aria-label={`${label}: ${planted.length} books as flowers`}>
              <rect width={W} height={H} fill="#DDEAE2" />
              <ellipse cx="90" cy="268" rx="200" ry="44" fill="#BFDCC8" opacity=".7" />
              <ellipse cx="300" cy="278" rx="190" ry="40" fill="#B3D5BE" />
              {art &&
                planted.map((p, i) => {
                  const sp = choices[p.genre];
                  const dim = selected && selected.book !== p.book;
                  return (
                    <g
                      key={`${p.book.title}-${i}`}
                      transform={`translate(${p.x.toFixed(1)} ${p.by.toFixed(1)}) scale(${p.f.toFixed(3)}) rotate(${p.tilt.toFixed(1)})`}
                      opacity={dim ? 0.4 : 1}
                      className="cursor-pointer outline-none"
                      role="button"
                      tabIndex={0}
                      aria-label={`${p.book.title} by ${p.book.author}`}
                      onClick={() => setPicked(p.book === picked ? null : p.book)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setPicked(p.book === picked ? null : p.book);
                        }
                      }}
                    >
                      <use href={`#pp-${sp}-${p.bucket}`} />
                      <rect x="-14" y={-[88, 128, 168, 204][p.bucket] - 34} width="28" height={[88, 128, 168, 204][p.bucket] + 36} fill="transparent" />
                    </g>
                  );
                })}
              {/* books still being read: seedlings at the front */}
              {Array.from({ length: Math.min(growing, 4) }).map((_, i) => (
                <g key={i} transform={`translate(${W - 22 - i * 18} ${SOIL_Y})`} fill="none" stroke="#3F7D58" strokeWidth="2" strokeLinecap="round">
                  <path d="M0 0V-14" />
                  <path d="M0 -9C-7 -9 -9 -14 -9 -17C-3 -17 0 -14 0 -9Z" fill="#5FA06F" stroke="none" />
                  <path d="M0 -12C6 -12 8 -17 8 -20C2 -20 0 -17 0 -12Z" fill="#7DBB89" stroke="none" />
                </g>
              ))}
              <rect y={SOIL_Y} width={W} height={H - SOIL_Y} fill="#4A3F36" />
              <path d={`M0 ${SOIL_Y}h${W}`} stroke="#3A322B" strokeWidth="2" />
            </svg>
          </div>
          <p className="mt-2 text-[13px] text-ink/65 leading-snug">
            Taller stems are longer books. Tap a flower to see which book it is.
          </p>

          {selected && (
            <div className="mt-4 rounded-xl border border-line bg-white p-4 flex gap-4 items-start" role="status">
              <FlowerIcon id={choices[selected.genre]} size={64} className="shrink-0 bg-mint rounded-lg" />
              <div className="min-w-0">
                <p className="font-display font-bold text-[17px] leading-snug break-words">{selected.book.title}</p>
                <p className="text-[15px] text-ink/75 break-words">{selected.book.author}</p>
                <p className="text-[13px] text-ink/65 mt-1.5 leading-snug">
                  {GENRE_BY_ID[selected.genre].label} · grows as a {choices[selected.genre] === 'forgetmenot' ? 'forget-me-not' : choices[selected.genre]}
                  <br />
                  Finished {fmtDate(selected.book.dateRead)}
                  {selected.book.pages ? ` · ${selected.book.pages} pages` : ''}
                  {selected.book.myRating ? ` · ${selected.book.myRating} of 5` : ''}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-[22px]">What grew</h2>
            <button
              onClick={() => setEditing((v) => !v)}
              aria-expanded={editing}
              className="inline-flex items-center gap-1.5 font-display font-semibold text-[14px] text-ink/80 hover:text-ink underline underline-offset-4 decoration-line hover:decoration-ink"
            >
              <Flower2 className="w-4 h-4" aria-hidden="true" /> {editing ? 'Done' : 'Change flowers'}
            </button>
          </div>

          {editing ? (
            <FlowerSettings choices={choices} onChange={onChoicesChange} />
          ) : counts.length === 0 ? (
            <p className="flex items-center gap-2 text-[15px] text-ink/70">
              <Sprout className="w-5 h-5 text-moss shrink-0" aria-hidden="true" /> No flowers yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {counts.map((g) => (
                <li key={g.id} className="flex items-center gap-3">
                  <FlowerIcon id={g.flower} size={44} className="shrink-0 bg-mint rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between items-baseline gap-3">
                      <span className="font-display font-semibold text-[15px] break-words min-w-0">{g.label}</span>
                      <span className="font-display font-bold text-[15px] shrink-0">{g.n}</span>
                    </div>
                    <div className="h-2 rounded-full bg-mint overflow-hidden mt-1">
                      <div className="h-full rounded-full bg-moss" style={{ width: `${(g.n / counts[0].n) * 100}%` }} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
