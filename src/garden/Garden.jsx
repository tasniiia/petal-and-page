import { useEffect, useMemo, useState } from 'react';
import { isBookCached, prefetchLibraryMetadata } from '../lib/bookMetadata';
import { Sprout, Flower2 } from '../components/ui/icons';
import { classifyAll, sortBook, manualGenre, clearManualGenre, GENRES, GENRE_BY_ID } from '../lib/genres';
import { bucketForPages, FlowerIcon, useFlowerArt } from './FlowerDefs';
import { SPECIES } from './flowerArt.meta';
import FlowerSettings from './FlowerSettings';
import { Shelf } from './Bouquets';
import { Seed, Tappable, bloomDelay, plural } from './parts';

const W = 720;
const H = 400;
const SOIL_Y = 350;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEASON = ['#E3EDF1', '#E3EDF1', '#E4F1E6', '#E4F1E6', '#E4F1E6', '#F4F0D6', '#F4F0D6', '#F4F0D6', '#F3E5D5', '#F3E5D5', '#F3E5D5', '#E3EDF1'];
// Four rows from back to front: baseline y and scale.
const ROWS = [[306, 0.74], [320, 0.82], [334, 0.92], [347, 1.0]];
const GROUND_Y = 294; // where the grass starts; every row is planted below this line
const EDGE = 50; // keeps wide blooms inside the picture
// Plants further back sit a little softer, like a garden seen with some depth.
const ROW_OPACITY = [0.88, 0.94, 0.98, 1];
const GAP = 38; // room between neighbours in a row, so stems and leaves don't pile up
const jig = (title, salt) => {
  let h = 2166136261;
  for (const c of `${title}${salt}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296 - 0.5;
};
const STEMS = [88, 128, 168, 204];

const PLURAL = {
  poppy: 'poppies', sunflower: 'sunflowers', daffodil: 'daffodils', rose: 'roses', daisy: 'daisies',
  dahlia: 'dahlias', tulip: 'tulips', peony: 'peonies', ranunculus: 'ranunculuses', marigold: 'marigolds',
  lily: 'lilies', cosmos: 'cosmos', zinnia: 'zinnias', orchid: 'orchids', lavender: 'lavender', cherry: 'cherry blossoms',
};

const fmtDate = (d) => (d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'date unknown');
const speciesName = (id) => (SPECIES.find((s) => s.id === id)?.name || id).toLowerCase();

/** Places each book on its month. Books crowd into the next free row instead of overlapping. */
function placeYear(list) {
  const last = [-99, -99, -99, -99];
  const out = [];
  [...list]
    .sort((a, b) => a.dateRead - b.dateRead)
    .forEach((book, n) => {
      const d = book.dateRead;
      const xt = EDGE + (d.getMonth() + (d.getDate() - 1) / 31) * ((W - 2 * EDGE) / 12);
      let r = -1;
      let x = xt;
      for (let k = 0; k < 4; k++) {
        const rr = (n + k) % 4;
        if (last[rr] <= xt - GAP * ROWS[rr][1]) {
          r = rr;
          break;
        }
      }
      if (r < 0) {
        r = last.indexOf(Math.min(...last));
        x = last[r] + GAP * ROWS[r][1];
      }
      x = Math.min(x, W - EDGE);
      last[r] = x;
      out.push({ book, x: Math.max(EDGE, Math.min(W - EDGE, x + jig(book.title, 'x') * 8)), r, lean: jig(book.title, 'l') * 3 });
    });
  return out.sort((a, b) => a.r - b.r);
}

/** One year, laid out left to right by the month each book was finished. */
function YearGarden({ books, genreOf, choices, picked, focus, onPick, growing, showGrowing, label }) {
  const placed = useMemo(() => placeYear(books.filter((b) => b.dateRead)), [books]);
  const bw = (W - 60) / 12;
  return (
    <div className="theme-light rounded-2xl overflow-hidden border border-line bg-tint">
      <div className="overflow-x-auto [scrollbar-width:thin]">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full h-auto min-w-[640px]" role="group" aria-label={`${label}: ${placed.length} books as flowers, left to right by month`}>
          {SEASON.map((c, m) => (
            <rect key={m} x={30 + m * bw} y="0" width={bw + 0.5} height={SOIL_Y} fill={c} />
          ))}
          <rect width="30" height={SOIL_Y} fill={SEASON[0]} />
          <rect x={W - 30} width="30" height={SOIL_Y} fill={SEASON[11]} />
          <path d={`M0 ${GROUND_Y} C120 ${GROUND_Y - 9} 250 ${GROUND_Y + 5} 380 ${GROUND_Y - 3} S620 ${GROUND_Y + 7} ${W} ${GROUND_Y - 5} V${SOIL_Y} H0Z`} fill="#CFE5D2" />
          <path d={`M0 ${GROUND_Y + 18} C140 ${GROUND_Y + 10} 260 ${GROUND_Y + 24} 400 ${GROUND_Y + 15} S640 ${GROUND_Y + 24} ${W} ${GROUND_Y + 14} V${SOIL_Y} H0Z`} fill="#BBDAC4" />
          <path d={`M0 ${GROUND_Y + 36} C150 ${GROUND_Y + 30} 300 ${GROUND_Y + 42} 440 ${GROUND_Y + 34} S650 ${GROUND_Y + 40} ${W} ${GROUND_Y + 32} V${SOIL_Y} H0Z`} fill="#A8CDB3" />
          {[['Winter', 1.5], ['Spring', 4], ['Summer', 7], ['Autumn', 10]].map(([n, m]) => (
            <text key={n} x={30 + m * bw} y="20" textAnchor="middle" fontSize="12" fontWeight="600" fill="#566E66">{n}</text>
          ))}
          {placed.map(({ book, x, r, lean }, i) => {
            const R = ROWS[r];
            const s = R[1] * (0.9 + 0.04 * (book.myRating || 3));
            const g = genreOf(book);
            const dim = (picked && picked !== book) || (focus && g !== focus);
            const bucket = bucketForPages(book.pages);
            return (
              <Tappable
                key={`${book.title}-${i}`}
                label={`${book.title} by ${book.author}`}
                onPick={() => onPick(book)}
                transform={`translate(${x.toFixed(1)} ${R[0]})`}
                opacity={dim ? 0.4 : ROW_OPACITY[r]}
              >
                {g ? (
                  <g className="pp-bloom" style={bloomDelay(i)}>
                    <g transform={`rotate(${lean.toFixed(1)}) scale(${s.toFixed(3)})`}>
                      <use href={`#pp-${choices[g]}-${bucket}`} />
                    </g>
                  </g>
                ) : (
                  <Seed s={1.15 * R[1] + 0.2} unsure />
                )}
                <rect x="-14" y={-STEMS[bucket] * s - 34} width="28" height={STEMS[bucket] * s + 36} fill="transparent" />
              </Tappable>
            );
          })}
          {showGrowing &&
            Array.from({ length: Math.min(growing, 4) }).map((_, i) => (
              <g key={i} transform={`translate(${W - 44 - i * 18} ${SOIL_Y})`}>
                <Seed />
              </g>
            ))}
          <rect y={SOIL_Y} width={W} height={H - SOIL_Y} fill="#4A3F36" />
          {MONTHS.map((m, i) => (
            <text key={m} x={30 + (i + 0.5) * bw} y={SOIL_Y + 25} textAnchor="middle" fontSize="13" fontWeight="600" fill="#E9DFD2">{m}</text>
          ))}
        </svg>
      </div>
    </div>
  );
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
  const [focus, setFocus] = useState(null);
  // Bumped when a lookup finishes or you sort a seed, so genres are worked out again.
  const [tick, setTick] = useState(0);
  const [sorting, setSorting] = useState(null);

  // Instant: built-in list, shelves, title words, author and series.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const classes = useMemo(() => classifyAll(library.read), [library.read, tick]);
  const genreOf = (b) => classes.get(b) || null;

  // Only books the instant pass could not place need a web lookup, newest first.
  useEffect(() => {
    const todo = library.read
      .filter((b) => !classes.get(b) && !isBookCached(b))
      .sort((a, b) => (b.dateRead?.getTime() ?? 0) - (a.dateRead?.getTime() ?? 0));
    if (!todo.length) return undefined;
    let live = true;
    setSorting({ done: 0, total: todo.length });
    prefetchLibraryMetadata(todo, {
      concurrency: 6,
      onProgress: (done, total) => live && setSorting({ done, total }),
    })
      .catch(() => {})
      .finally(() => {
        if (!live) return;
        setSorting(null);
        setTick((n) => n + 1);
      });
    return () => {
      live = false;
    };
    // Runs when the library changes, not on every re-sort.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [library.read]);

  const books = useMemo(() => {
    const list = year === 'all' ? library.read : library.read.filter((b) => b.dateRead && b.dateRead.getFullYear() === year);
    return [...list].sort((a, b) => (a.dateRead?.getTime() ?? 0) - (b.dateRead?.getTime() ?? 0));
  }, [library.read, year]);

  const counts = useMemo(() => {
    const c = {};
    books.forEach((b) => {
      const g = classes.get(b) || 'seed';
      c[g] = (c[g] || 0) + 1;
    });
    return GENRES.map((g) => ({ ...g, n: c[g.id] || 0, flower: choices[g.id] })).filter((g) => g.n > 0).sort((a, b) => b.n - a.n);
  }, [books, classes, choices]);

  const seeds = useMemo(() => books.filter((b) => !classes.get(b)), [books, classes]);
  const top = counts[0];
  const growing = library.currentlyReading.length;
  const label = year === 'all' ? 'All your reading' : String(year);
  const selected = picked && books.includes(picked) ? picked : null;
  const selectedGenre = selected ? genreOf(selected) : null;
  const onPick = (b) => setPicked((p) => (p === b ? null : b));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-4 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-6">
        <div className="min-w-0">
          <h1 className="text-[32px] sm:text-[44px] leading-[1.05]">
            {books.length === 0
              ? year === 'all'
                ? 'Nothing planted yet.'
                : `${year} is still bare soil.`
              : year === 'all'
                ? 'Every bouquet so far.'
                : `${year} was a garden.`}
          </h1>
          <p className="mt-2 text-[16px] text-ink/75">
            {books.length === 0
              ? 'Finish a book and the first flower comes up.'
              : `${plural(books.length - seeds.length, 'book', 'books')} in bloom${
                  top ? `, mostly ${top.label.toLowerCase()} (${PLURAL[top.flower] || top.flower})` : ''
                }${seeds.length ? `, ${plural(seeds.length, 'seed', 'seeds')} waiting to be sorted` : ''}${growing ? `, ${growing} still growing` : ''}.`}
          </p>
          {sorting && (
            <p className="mt-1 text-[13px] text-ink/60" role="status">
              Looking up {sorting.total} more {sorting.total === 1 ? 'genre' : 'genres'}… {sorting.done} found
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
                setFocus(null);
              }}
              aria-pressed={year === y}
              className={`shrink-0 font-display font-semibold text-[14px] px-3.5 py-1.5 rounded-full border transition-colors ${
                year === y ? 'bg-ink text-paper border-ink' : 'border-line bg-surface text-ink/80 hover:border-ink/50'
              }`}
            >
              {y === 'all' ? 'All time' : y}
            </button>
          ))}
        </div>
      </div>

      {art &&
        (year === 'all' ? (
          <Shelf key="shelf" books={books} genreOf={genreOf} choices={choices} />
        ) : (
          <YearGarden
            key={`y${year}`}
            books={books}
            genreOf={genreOf}
            choices={choices}
            picked={selected}
            focus={focus}
            onPick={onPick}
            growing={growing}
            showGrowing={year === years[0]}
            label={label}
          />
        ))}
      <p className="mt-2 text-[13px] text-ink/65 leading-snug">
        {year === 'all'
          ? 'One bunch for each season, with a bud vase when there are only one or two. Bigger blooms are higher ratings. Tap a bouquet to see its books.'
          : 'Left to right is the calendar. Taller stems are longer books and bigger blooms are higher ratings. Tap a flower to see its book and genre.'}
        {year !== 'all' && <span className="sm:hidden"> Swipe sideways to walk through the year.</span>}
      </p>

      <section className="mt-5 min-w-0" aria-labelledby="key-h">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-3">
          <div className="min-w-0">
            <h2 id="key-h" className="text-[22px]">Key to the garden</h2>
            <p className="text-[14px] text-ink/70 leading-snug">
              {editing
                ? 'Pick a genre, then pick the flower you want for it.'
                : 'Each genre has its own flower.' + (year !== 'all' && counts.length > 0 ? ' Tap one to find it in the garden.' : '')}
            </p>
          </div>
          <button
            onClick={() => setEditing((v) => !v)}
            aria-expanded={editing}
            className="inline-flex items-center gap-1.5 font-display font-semibold text-[14px] text-ink/80 hover:text-ink underline underline-offset-4 decoration-line hover:decoration-ink"
          >
            <Flower2 className="w-4 h-4" aria-hidden="true" /> {editing ? 'Done' : 'Change flowers'}
          </button>
        </div>

        {editing ? (
          <div className="max-w-4xl">
            <FlowerSettings choices={choices} onChange={onChoicesChange} />
          </div>
        ) : counts.length === 0 ? (
          <p className="flex items-center gap-2 text-[15px] text-ink/70">
            <Sprout className="w-5 h-5 text-moss shrink-0" aria-hidden="true" /> No flowers yet.
          </p>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {counts.map((g) => {
              const on = focus === g.id;
              const canFocus = year !== 'all';
              const body = (
                <>
                  <FlowerIcon id={g.flower} size={48} className="shrink-0 bg-tint rounded-lg" />
                  <span className="min-w-0 flex-1 text-left">
                    <span className="flex justify-between items-baseline gap-3">
                      <span className="font-display font-semibold text-[15px] leading-tight break-words min-w-0">{g.label}</span>
                      <span className="font-display font-bold text-[15px] shrink-0">{g.n}</span>
                    </span>
                    <span className="block text-[13px] text-ink/65 leading-tight">{speciesName(g.flower)}</span>
                    <span className="block h-1.5 rounded-full bg-tint overflow-hidden mt-1.5">
                      <span className="block h-full rounded-full bg-moss" style={{ width: `${(g.n / counts[0].n) * 100}%` }} />
                    </span>
                  </span>
                </>
              );
              const cls = `w-full flex items-center gap-3 rounded-xl border p-2.5 min-w-0 transition-colors ${
                on ? 'border-ink bg-surface shadow-sm' : 'border-line bg-surface'
              }`;
              return (
                <li key={g.id} className="min-w-0">
                  {canFocus ? (
                    <button type="button" aria-pressed={on} onClick={() => setFocus(on ? null : g.id)} className={`${cls} hover:border-ink/50`}>
                      {body}
                    </button>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
            {seeds.length > 0 && (
              <li className="min-w-0">
                <div className="w-full flex items-center gap-3 rounded-xl border border-dashed border-line bg-surface p-2.5">
                  <span className="shrink-0 w-[38px] h-12 rounded-lg bg-tint grid place-items-center text-moss">
                    <Sprout className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-display font-semibold text-[15px] leading-tight">Seeds</span>
                    <span className="block text-[13px] text-ink/65 leading-tight">Genre not found yet</span>
                  </span>
                  <span className="font-display font-bold text-[15px]">{seeds.length}</span>
                </div>
              </li>
            )}
          </ul>
        )}
      </section>

      {selected && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-4 flex gap-4 items-start" role="status">
          {selectedGenre ? (
            <FlowerIcon id={choices[selectedGenre]} size={64} className="shrink-0 bg-tint rounded-lg" />
          ) : (
            <span className="shrink-0 w-[51px] h-16 rounded-lg bg-tint grid place-items-center text-moss">
              <Sprout className="w-7 h-7" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p className="font-display font-bold text-[17px] leading-snug break-words">{selected.title}</p>
            <p className="text-[15px] text-ink/75 break-words">{selected.author}</p>
            <p className="text-[13px] text-ink/65 mt-1.5 leading-snug">
              {selectedGenre ? (
                <>
                  {GENRE_BY_ID[selectedGenre].label} · grows as a {speciesName(choices[selectedGenre])}
                </>
              ) : (
                'Still a seed. Choose its genre below and it blooms.'
              )}
              <br />
              {selected.dateRead ? `Finished ${fmtDate(selected.dateRead)}` : 'No finish date'}
              {selected.pages ? ` · ${selected.pages} pages` : ''}
              {selected.myRating ? ` · ${selected.myRating} of 5` : ''}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <label className="flex items-center gap-2 text-[13px] font-display font-semibold">
                Genre
                <select
                  value={selectedGenre || ''}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    sortBook(selected, e.target.value, { authorToo: false });
                    setTick((n) => n + 1);
                  }}
                  className="rounded-lg border border-line bg-paper px-2 py-1 text-[14px] font-normal max-w-[11rem]"
                >
                  {!selectedGenre && <option value="">Choose a genre</option>}
                  {GENRES.map((g) => (
                    <option key={g.id} value={g.id}>{g.label}</option>
                  ))}
                </select>
              </label>
              {manualGenre(selected) && (
                <button
                  onClick={() => {
                    clearManualGenre(selected);
                    setTick((n) => n + 1);
                  }}
                  className="text-[13px] font-display font-semibold text-moss underline underline-offset-4"
                >
                  Back to automatic
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {seeds.length > 0 && (
        <section className="mt-8" aria-labelledby="seeds-h">
          <h2 id="seeds-h" className="text-[22px]">Sort your seeds</h2>
          <p className="text-[14px] text-ink/70 mt-1 mb-3 max-w-prose leading-snug">
            {sorting ? 'These are still being looked up. ' : 'These could not be matched. '}
            Pick a genre and it blooms. Other books by the same author follow.
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {seeds.map((b, i) => (
              <li key={`${b.title}-${i}`} className="rounded-xl border border-dashed border-line bg-surface p-3 min-w-0">
                <p className="font-display font-semibold text-[15px] leading-snug break-words">{b.title}</p>
                <p className="text-[13px] text-ink/65 break-words mb-2">{b.author}</p>
                <select
                  value=""
                  aria-label={`Genre for ${b.title}`}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    sortBook(b, e.target.value);
                    setTick((n) => n + 1);
                  }}
                  className="w-full rounded-lg border border-line bg-paper px-2 py-1.5 text-[14px]"
                >
                  <option value="">Choose a genre</option>
                  {GENRES.map((g) => (
                    <option key={g.id} value={g.id}>{g.label}</option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export { YearGarden };
