import { useEffect, useMemo, useRef, useState } from 'react';
import { isBookCached, prefetchLibraryMetadata } from '../lib/bookMetadata';
import { Sprout, Flower2 } from '../components/ui/icons';
import { classifyAll, sortBook, manualGenre, clearManualGenre, GENRES, GENRE_BY_ID } from '../lib/genres';
import { FlowerIcon, useFlowerArt } from './FlowerDefs';
import { SPECIES } from './flowerArt.meta';
import FlowerSettings from './FlowerSettings';
import { Shelf } from './Bouquets';
import TopGarden from './TopGarden';
import { plural } from './parts';
import BookEditor from './BookEditor';
import { bookEditKey, missingDetails } from '../lib/bookEdits';
import { useCover } from '../lib/covers';
import { coverUrlForBook } from '../lib/bookMetadata';

const PLURAL = {
  poppy: 'poppies', sunflower: 'sunflowers', daffodil: 'daffodils', rose: 'roses', daisy: 'daisies',
  dahlia: 'dahlias', pansy: 'pansies', peony: 'peonies', hibiscus: 'hibiscus', marigold: 'marigolds',
  lily: 'lilies', cosmos: 'cosmos', zinnia: 'zinnias', orchid: 'orchids', cornflower: 'cornflowers', cherry: 'cherry blossoms',
};

const fmtDate = (d) => (d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'date unknown');
const speciesName = (id) => (SPECIES.find((s) => s.id === id)?.name || id).toLowerCase();

const VaseIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M9 21h6c1.5-2 2.2-4 1.6-6.2C16 12.6 14.5 12 14.5 10h-5c0 2-1.5 2.6-2.1 4.8C6.800 17 7.5 19 9 21z" />
    <path d="M12 10V5M12 7.5C10 7.5 9 6 9 4.5 11 4.5 12 6 12 7.5zM12 6.5c0-1.5 1-3 3-3 0 1.5-1 3-3 3z" />
  </svg>
);

/** Two-way switch between the garden bed and the season bouquets. Light thumb, so it never competes with the dark period tabs. */
function ViewToggle({ view, onChange }) {
  return (
    <div className="inline-flex rounded-full bg-tint p-1" role="group" aria-label="Choose a view">
      {[['garden', 'Garden', Flower2], ['bouquets', 'Bouquets', VaseIcon]].map(([v, l, Icon]) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-display font-semibold text-[14px] transition-colors ${
            view === v ? 'bg-surface text-ink shadow-sm ring-1 ring-moss/60' : 'text-ink/60 hover:text-ink'
          }`}
        >
          <Icon className="w-4 h-4" aria-hidden="true" /> {l}
        </button>
      ))}
    </div>
  );
}

/** The picked book: its cover when there is one (with the genre's flower as a badge), else the flower on its own. */
function PickedMark({ book, flower }) {
  const data = useCover(book);
  const [bad, setBad] = useState(false);
  const direct = coverUrlForBook(book, 'M');
  const src = data || (!bad && direct) || null;
  useEffect(() => setBad(false), [book]);
  if (!src) {
    return flower ? (
      <FlowerIcon id={flower} size={64} className="shrink-0 bg-tint rounded-lg" />
    ) : (
      <span className="shrink-0 w-[51px] h-16 rounded-lg bg-tint grid place-items-center text-moss">
        <Sprout className="w-7 h-7" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="relative shrink-0 block" style={{ width: 64, height: 96 }}>
      <img
        src={src}
        alt=""
        onError={() => setBad(true)}
        onLoad={(e) => e.currentTarget.naturalWidth < 40 && setBad(true)}
        className="rounded-md bg-tint ring-1 ring-line"
        style={{ width: 64, height: 96, objectFit: 'cover', display: 'block', boxShadow: '0 2px 6px rgba(37,56,47,.25)' }}
      />
    </span>
  );
}

export default function Garden({ library, choices, onChoicesChange, onEditBook }) {
  const art = useFlowerArt();
  const years = useMemo(() => {
    const ys = new Set(library.read.filter((b) => b.dateRead).map((b) => b.dateRead.getFullYear()));
    return [...ys].sort((a, b) => b - a);
  }, [library.read]);
  const [year, setYear] = useState(years[0] ?? 'all');
  const [picked, setPicked] = useState(null);
  const [view, setView] = useState('garden'); // 'garden' | 'bouquets'
  const [editing, setEditing] = useState(false);
  const [focus, setFocus] = useState(null);
  const [editKey, setEditKey] = useState(null); // the book whose details are open for editing
  const [showAllGaps, setShowAllGaps] = useState(false);
  // A reading goal per period ('all' or a year). Optional, and only kept on this device.
  const [goals, setGoals] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pp-goals') || '{}') || {};
    } catch {
      return {};
    }
  });
  const setGoal = (v) =>
    setGoals((cur) => {
      const next = { ...cur };
      if (v) next[year] = v;
      else delete next[year];
      try {
        localStorage.setItem('pp-goals', JSON.stringify(next));
      } catch {
        /* storage can be blocked; the goal then lasts for this visit */
      }
      return next;
    });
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

  const focusGroup = counts.find((g) => g.id === focus) || null;
  const focusBooks = useMemo(() => (focusGroup ? books.filter((b) => (classes.get(b) || 'seed') === focusGroup.id) : []), [books, classes, focusGroup]);
  const seeds = useMemo(() => books.filter((b) => !classes.get(b)), [books, classes]);
  const top = counts[0];
  const growing = library.currentlyReading.length;
  const label = year === 'all' ? 'All your reading' : String(year);
  // Matched by title and author, so a book you just edited stays selected.
  const selected = picked ? books.find((b) => bookEditKey(b) === bookEditKey(picked)) || null : null;
  const gaps = useMemo(() => library.read.filter((b) => missingDetails(b).length), [library.read]);
  const undated = gaps.filter((b) => !b.dateRead).length;
  const selectedGenre = selected ? genreOf(selected) : null;
  // Bring the book's details into view if any part is off screen, so a pick never looks like nothing happened.
  const cardRef = useRef(null);
  const pickedKey = selected ? bookEditKey(selected) : null;
  useEffect(() => {
    if (!pickedKey || !cardRef.current) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    cardRef.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [pickedKey]);
  const toggle = <ViewToggle view={view} onChange={(v) => { setView(v); setPicked(null); }} />;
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
                ? view === 'bouquets' ? 'Every bouquet so far.' : 'Every flower so far.'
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
        <div
          className="flex w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-2xl border border-line bg-surface p-1 gap-1"
          role="group"
          aria-label="Choose a time period"
        >
          {[...years, 'all'].map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => {
                setYear(y);
                setPicked(null);
                setFocus(null);
              }}
              aria-pressed={year === y}
              className={`flex-1 sm:flex-none shrink-0 font-display font-semibold text-[15px] px-4 py-2 rounded-xl transition-colors ${
                year === y ? 'bg-ink text-paper shadow-sm' : 'text-ink/70 hover:text-ink hover:bg-tint'
              }`}
            >
              {y === 'all' ? 'All time' : y}
            </button>
          ))}
        </div>
      </div>

      {art &&
        (view === 'bouquets' ? (
          <>
            <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
              <p className="font-display font-extrabold text-[18px] leading-tight text-ink">{plural(books.length, 'book', 'books')} finished</p>
              {toggle}
            </div>
            <Shelf key={`shelf${year}`} books={books} genreOf={genreOf} choices={choices} />
          </>
        ) : (
          <TopGarden
            key={`y${year}`}
            books={books}
            genreOf={genreOf}
            choices={choices}
            picked={selected}
            focus={focus}
            onPick={onPick}
            label={label}
            scrub={year !== 'all'}
            right={toggle}
            goal={goals[year] || null}
            onGoal={setGoal}
          />
        ))}
      <p className="mt-2 text-[13px] text-ink/65 leading-snug">
        {view === 'bouquets'
          ? 'One bunch for each season, with a bud vase when there are only one or two. Bigger blooms are higher ratings, out of 5. Tap a bouquet to see its books.'
          : year === 'all'
            ? 'Every flower is a book you have finished, with the kinds mixed together. Bigger blooms are higher ratings, out of 5. Tap a flower to see its book.'
            : 'Every flower is a book you finished, with the kinds mixed together. Bigger blooms are higher ratings, out of 5. Slide the watering can to watch the year grow, and tap a flower to see its book.'}
      </p>

      {selected && (
        <div ref={cardRef} className="mt-4 rounded-xl border border-line bg-surface p-4 flex gap-4 items-start" style={{ scrollMarginTop: 132, scrollMarginBottom: 16 }} role="region" aria-label="The book you picked">
          <PickedMark book={selected} flower={selectedGenre ? choices[selectedGenre] : null} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <p className="font-display font-bold text-[17px] leading-snug break-words min-w-0" aria-live="polite">{selected.title}</p>
              <button onClick={() => setPicked(null)} className="text-[13px] font-display font-semibold text-moss underline underline-offset-4 shrink-0 mt-0.5">
                Close
              </button>
            </div>
            <p className="text-[15px] text-ink/75 break-words">{selected.author}</p>
            <p className="text-[13px] text-ink/65 mt-1.5 leading-snug">
              {selectedGenre ? (
                <>
                  {GENRE_BY_ID[selectedGenre].label} · grows as {/^[aeiou]/.test(speciesName(choices[selectedGenre])) ? 'an' : 'a'} {speciesName(choices[selectedGenre])}
                </>
              ) : (
                'Still a seed. Choose its genre below and it blooms.'
              )}
              <br />
              {selected.dateRead ? `Finished ${fmtDate(selected.dateRead)}` : 'No finish date'}
              {selected.pages ? <> · <span className="whitespace-nowrap">{selected.pages} pages</span></> : null}
              {selected.myRating ? <><br />You rated it {selected.myRating} out of 5</> : null}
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
              {onEditBook && (
                <button
                  onClick={() => setEditKey(editKey === bookEditKey(selected) ? null : bookEditKey(selected))}
                  aria-expanded={editKey === bookEditKey(selected)}
                  className="text-[13px] font-display font-semibold text-moss underline underline-offset-4"
                >
                  Edit details
                </button>
              )}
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
            {onEditBook && editKey === bookEditKey(selected) && (
              <BookEditor
                key={editKey}
                book={selected}
                onCancel={() => setEditKey(null)}
                onSave={(patch) => {
                  onEditBook(selected, patch);
                  setEditKey(null);
                }}
                onReset={() => {
                  onEditBook(selected, null);
                  setEditKey(null);
                }}
              />
            )}
          </div>
        </div>
      )}

      <section className="mt-5 min-w-0" aria-labelledby="key-h">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-3">
          <div className="min-w-0">
            <h2 id="key-h" className="text-[22px]">Key to the garden</h2>
            <p className="text-[14px] text-ink/70 leading-snug">
              {editing
                ? 'Pick a genre, then pick the flower you want for it.'
                : 'Each genre has its own flower.' + (year !== 'all' && counts.length > 0 ? ' Tap one to see its books' + (year !== 'all' ? ' and find them in the garden.' : '.') : '')}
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
                  <button type="button" aria-pressed={on} onClick={() => setFocus(on ? null : g.id)} className={`${cls} hover:border-ink/50`}>
                    {body}
                  </button>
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

        {!editing && focusGroup && (
          <div className="mt-3 rounded-xl border border-line bg-surface p-4" role="region" aria-label={`${focusGroup.label} books`}>
            <div className="flex items-center gap-3 mb-2">
              <FlowerIcon id={focusGroup.flower} size={40} className="shrink-0 bg-tint rounded-lg" />
              <p className="font-display font-bold text-[16px] leading-tight min-w-0 flex-1">
                {focusGroup.label}
                <span className="block font-normal text-[13px] text-ink/65">{plural(focusBooks.length, 'book', 'books')} {year === 'all' ? 'so far' : `in ${year}`}</span>
              </p>
              <button onClick={() => setFocus(null)} className="text-[13px] font-display font-semibold text-moss underline underline-offset-4 shrink-0">
                Close
              </button>
            </div>
            <ul className="divide-y divide-line">
              {focusBooks.map((b, i) => (
                <li key={`${b.title}-${i}`}>
                  <button
                    type="button"
                    onClick={() => onPick(b)}
                    className={`w-full text-left py-2 flex items-baseline justify-between gap-3 hover:text-moss`}
                  >
                    <span className="min-w-0">
                      <span className="block font-display font-semibold text-[15px] leading-snug break-words">{b.title}</span>
                      <span className="block text-[13px] text-ink/65 break-words">{b.author}</span>
                    </span>
                    <span className="shrink-0 text-right text-[13px] text-ink/65 leading-snug">
                      {b.dateRead ? fmtDate(b.dateRead) : 'No finish date'}
                      {b.myRating ? <span className="block">{b.myRating} of 5</span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {onEditBook && gaps.length > 0 && (
        <section className="mt-8" aria-labelledby="gaps-h">
          <h2 id="gaps-h" className="text-[22px]">Fill in the blanks</h2>
          <p className="text-[14px] text-ink/70 mt-1 mb-3 max-w-prose leading-snug">
            {undated > 0
              ? `${plural(undated, 'finished book has', 'finished books have')} no finish date, so ${undated === 1 ? 'it only appears' : 'they only appear'} under All time. `
              : ''}
            Add what you know and it grows in the right spot. Details stay in this browser.
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(showAllGaps ? gaps : gaps.slice(0, 6)).map((b) => {
              const k = bookEditKey(b);
              const open = editKey === `gap:${k}`;
              return (
                <li key={k} className="rounded-xl border border-dashed border-line bg-surface p-3 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-[15px] leading-snug break-words">{b.title}</p>
                      <p className="text-[13px] text-ink/65 break-words">{b.author}</p>
                      <p className="text-[13px] text-ink/65 mt-0.5">Missing: {missingDetails(b).join(', ')}</p>
                    </div>
                    <button
                      onClick={() => setEditKey(open ? null : `gap:${k}`)}
                      aria-expanded={open}
                      className="shrink-0 font-display font-semibold text-[13px] text-moss underline underline-offset-4"
                    >
                      {open ? 'Close' : 'Add details'}
                    </button>
                  </div>
                  {open && (
                    <BookEditor
                      key={k}
                      book={b}
                      onCancel={() => setEditKey(null)}
                      onSave={(patch) => {
                        onEditBook(b, patch);
                        setEditKey(null);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          {gaps.length > 6 && (
            <button
              onClick={() => setShowAllGaps((v) => !v)}
              className="mt-3 font-display font-semibold text-[14px] text-moss underline underline-offset-4"
            >
              {showAllGaps ? 'Show fewer' : `Show all ${gaps.length}`}
            </button>
          )}
        </section>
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

