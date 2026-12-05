import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Sparkles, Download, X, ChevronLeft, ChevronRight, Share2 } from '../ui/icons';
import Button from '../ui/Button';
import Slide from './Slide';
import RecapModal from './RecapModal';
import { computeAllMetrics, getAvailableYears, filterLibraryByYear } from '../../lib/metrics';
import { buildSlides, buildHeroStats, trimSlides } from '../../lib/slides';
import { computeInsights } from '../../lib/insights';
import { lookupAuthors, lookupAdaptations } from '../../lib/wikidata';
import { lookupPopularity } from '../../lib/openlibrary';
import { classifyAll, GENRE_BY_ID } from '../../lib/genres';
import { SceneBand } from '../ui/TabHeader';
import Packet from './Packet';
import { getAllVocabEntries } from '../../lib/vocabularyDb';
import { computeScrabblePower, computeLinguisticEra, computeVocabDeepSlides, buildVocabInsightSlides } from '../../lib/vocabularyInsights';
import { loadFlowerChoices } from '../../lib/genres';
import { shareImage, canShareFiles } from '../../lib/share';

export default function ShelfAwareness({ library }) {
  const availableYears = useMemo(() => getAvailableYears(library), [library]);
  const [scope, setScope] = useState('all');

  const scopedLibrary = useMemo(() => filterLibraryByYear(library, scope), [library, scope]);
  const metrics = useMemo(() => computeAllMetrics(scopedLibrary), [scopedLibrary]);
  // Author facts and film/TV versions come from Wikidata (free, no key). Only
  // author names are sent, and answers are cached in this browser.
  const [lookups, setLookups] = useState(() => {
    try {
      return localStorage.getItem('petalpage.lookups') !== 'off';
    } catch {
      return true;
    }
  });
  const [wd, setWd] = useState({ authors: null, adaptations: null, status: 'idle' });
  const [ol, setOl] = useState({ pop: null, status: 'idle' });
  useEffect(() => {
    try {
      localStorage.setItem('petalpage.lookups', lookups ? 'on' : 'off');
    } catch {
      /* ignore */
    }
    if (!lookups) {
      setWd({ authors: null, adaptations: null, status: 'idle' });
      return undefined;
    }
    let live = true;
    setWd((w) => ({ ...w, status: 'loading' }));
    (async () => {
      try {
        const authors = await lookupAuthors(library.read.map((b) => b.author));
        if (live) setWd({ authors, adaptations: null, status: 'loading' });
        const adaptations = await lookupAdaptations(library.read, authors);
        if (live) setWd({ authors, adaptations, status: 'done' });
      } catch (err) {
        console.warn('[Petal & Page] Wikidata lookup failed:', err.message || err);
        if (live) setWd((w) => ({ ...w, status: 'error' }));
      }
    })();
    return () => {
      live = false;
    };
  }, [library, lookups]);

  useEffect(() => {
    if (!lookups) {
      setOl({ pop: null, status: 'idle' });
      return undefined;
    }
    let live = true;
    setOl((o) => ({ ...o, status: 'loading' }));
    lookupPopularity(library.read)
      .then((pop) => live && setOl({ pop, status: 'done' }))
      .catch(() => live && setOl((o) => ({ ...o, status: 'error' })));
    return () => {
      live = false;
    };
  }, [library, lookups]);

  const insights = useMemo(() => {
    const genres = classifyAll(scopedLibrary.read);
    return computeInsights(scopedLibrary, (b) => genres.get(b) || null, (id) => GENRE_BY_ID[id]?.label || id, {
      authors: wd.authors,
      adaptations: wd.adaptations,
      popularity: ol.pop,
    });
  }, [scopedLibrary, wd, ol]);
  const coreSlides = useMemo(() => buildSlides({ metrics, insights, library: scopedLibrary, year: scope }), [
    metrics,
    insights,
    scopedLibrary,
    scope,
  ]);

  // Pressed Words lives in IndexedDB, which is async, unlike the rest
  // of this deck (built synchronously from the CSV-derived library) — so
  // these cards necessarily arrive an instant after the rest of the deck
  // renders, once this resolves, rather than being part of the same
  // synchronous buildSlides() pass.
  const [vocabSlides, setVocabSlides] = useState([]);
  useEffect(() => {
    let cancelled = false;
    const scopeLabel = scope === 'all' ? 'All Time' : String(scope);

    getAllVocabEntries()
      .then((entries) => {
        if (cancelled || !entries.length) return;

        const scrabblePower = computeScrabblePower(entries, scope);
        const linguisticEra = computeLinguisticEra(entries, library, scope);

        const genres = classifyAll(library.read);
        const byTitle = new Map([...genres].map(([b, g]) => [b.title, g]));
        const choices = loadFlowerChoices();
        const deep = computeVocabDeepSlides(entries, library, scope, {
          genreOf: (title) => byTitle.get(title) || null,
          labelOf: (id) => GENRE_BY_ID[id]?.label || id,
          flowerOf: (id) => choices[id] || GENRE_BY_ID[id]?.flower || 'dahlia',
        });
        setVocabSlides(buildVocabInsightSlides({ scrabblePower, linguisticEra, scopeLabel, deep }));
      })
      .catch((err) => {
        console.warn('[Petal & Page] Could not load vocabulary insights:', err.message || err);
      });

    return () => {
      cancelled = true;
    };
  }, [library, scope]);

  // Vocab-derived cards slot in just before the closing "outro" card, which
  // buildSlides always places last.
  const slides = useMemo(() => {
    const all = vocabSlides.length
      ? [...coreSlides.slice(0, -1), ...vocabSlides.map((v) => ({ flower: 'ranunculus', notability: 0.5, ...v })), coreSlides[coreSlides.length - 1]]
      : coreSlides;
    return trimSlides(all);
  }, [coreSlides, vocabSlides]);

  // What grew, by genre: the reader's top genres with their flower and book count (the intro's one flower graphic).
  const genreMix = useMemo(() => {
    const choices = loadFlowerChoices();
    const genres = classifyAll(scopedLibrary.read);
    const counts = new Map();
    for (const g of genres.values()) if (g) counts.set(g, (counts.get(g) || 0) + 1);
    const top = [...counts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5);
    const max = top.length ? top[0][1] : 1;
    return top
      .map(([g, n]) => ({ flower: choices[g] || GENRE_BY_ID[g]?.flower, label: GENRE_BY_ID[g]?.label || g, count: n, share: n / max }))
      .filter((x) => x.flower);
  }, [scopedLibrary]);

  const heroStats = useMemo(() => buildHeroStats(metrics, scopedLibrary), [metrics, scopedLibrary]);
  const shareableSlides = slides;

  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [current, setCurrent] = useState(0);
  const slideRef = useRef(null);
  const canShare = useMemo(() => canShareFiles(), []);

  function handleGenerate() {
    setError(null);
    if (slides.length <= 2) {
      // just intro + outro — not enough read books to say anything interesting
      setError(
        scope === 'all'
          ? "Finish and rate a few more books first. Right now there's not enough on your shelf to judge."
          : `Not enough finished books in ${scope} for a recap. Try "All time" or a different year.`
      );
      return;
    }
    setCurrent(0);
    setIsPlaying(true);
  }

  const goNext = useCallback(() => {
    setCurrent((c) => Math.min(c + 1, slides.length - 1));
  }, [slides]);

  const goPrev = useCallback(() => {
    setCurrent((c) => Math.max(c - 1, 0));
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    function onKey(e) {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'Escape') setIsPlaying(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPlaying, goNext, goPrev]);

  async function handleDownload() {
    if (!slideRef.current) return;
    try {
      const dataUrl = await toPng(slideRef.current, { pixelRatio: 2 });
      await shareImage(dataUrl, `petal-and-page-${slides[current].id}.png`, 'My year in books');
    } catch (e) {
      setError('Could not export that slide as an image.');
    }
  }

  if (!isPlaying) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10 sm:py-14">
        <Packet className="rounded-2xl">
          <SceneBand scene="harvest" stat={`${scopedLibrary.read.length} finished books`} />
          <div className="px-6 pt-6 pb-8 sm:px-8">
            <h1 className="font-serif text-[28px] sm:text-[34px] leading-[1.08] mb-4">Year in Bloom</h1>
            <div>
              <p className="text-[15px] leading-[26px] mb-5">
                A few things your {scopedLibrary.read.length} finished books say about you that you probably never noticed, like which
                genre waits longest on your shelf or how many of your books have been on screen. All of it comes from your own CSV.
              </p>

          {availableYears.length > 0 && (
            <div className="mb-5">
              <label className="block font-display text-[14px] font-semibold mb-2" htmlFor="recap-scope">
                Recap for
              </label>
              <select
                id="recap-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                className="field"
              >
                <option value="all">All time</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y} annual recap
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-start gap-3 mb-5 cursor-pointer">
            <input
              type="checkbox"
              checked={lookups}
              onChange={(e) => setLookups(e.target.checked)}
              className="mt-1 w-4 h-4 accent-moss shrink-0"
            />
            <span className="text-[14px] leading-snug text-ink/85">
              <span className="font-bold">Look up extra details online.</span> Wikidata adds where your authors are from and which books became
              films or shows. Open Library adds how widely read each book is. Only author names and book titles are sent.{' '}
              <span className="font-display font-bold text-fern">
                {wd.status === 'loading' || ol.status === 'loading' ? 'Looking things up\u2026' : wd.status === 'done' && ol.status === 'done' ? 'Details ready.' : ''}
                {wd.status === 'error' ? "Couldn't reach Wikidata, so those cards are skipped for now." : ''}
              </span>
            </span>
          </label>

          <div className="flex flex-col gap-3">
            <Button onClick={handleGenerate} size="lg" variant="dark">
              <Sparkles className="w-4 h-4 shrink-0" /> Start my recap
            </Button>
            <Button
              onClick={() => setRecapOpen(true)}
              size="lg"
              variant="secondary"
              className=""
            >
              <Share2 className="w-4 h-4 shrink-0" /> Make a shareable summary
            </Button>
          </div>
          {error && (
            <p className="mt-4 text-[15px] font-bold text-tomato" role="alert">
              {error}
            </p>
          )}
            </div>
          </div>
        </Packet>

        {recapOpen && (
          <RecapModal
            heroStats={heroStats}
            genreMix={genreMix}
            shareableSlides={shareableSlides}
            scopeLabel={scope === 'all' ? 'All time' : `${scope} recap`}
            onClose={() => setRecapOpen(false)}
          />
        )}

      </div>
    );
  }

  const slide = slides[current];

  return (
    <>
      {/* One tap-through story on every screen size */}
      <div className="fixed inset-0 z-40 bg-[#0F1A14] flex items-center justify-center p-4 sm:p-8">
        {/* progress segments */}
        <div className="absolute top-4 left-4 right-4 flex gap-1.5 z-10">
          {slides.map((_, i) => (
            <div key={i} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full bg-white transition-all"
                style={{ width: i <= current ? '100%' : '0%' }}
              />
            </div>
          ))}
        </div>

        <div className="absolute top-8 right-4 sm:right-8 z-10 flex items-center gap-1">
          <button onClick={handleDownload} className="text-white/55 hover:text-white p-1.5" aria-label={canShare ? 'Share this card' : 'Save this card as an image'} title={canShare ? 'Share this card' : 'Save this card'}>
            {canShare ? <Share2 className="w-5 h-5" /> : <Download className="w-5 h-5" />}
          </button>
          <button onClick={() => setIsPlaying(false)} className="text-white/70 hover:text-white p-1.5" aria-label="Close">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="relative rounded-2xl overflow-hidden" style={{ aspectRatio: '9 / 16', height: 'min(100%, 46rem)', maxWidth: '100%' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0"
            >
              <Slide
                ref={slideRef}
                slide={slide}
                index={current}
                total={slides.length}
                genreMix={genreMix}
                onOpenSummary={() => setRecapOpen(true)}
              />
            </motion.div>
          </AnimatePresence>

          {/* tap zones */}
          <button
            className="absolute left-0 top-0 w-1/3 h-full z-10"
            aria-label="Previous slide"
            onClick={goPrev}
          />
          <button
            className="absolute right-0 top-0 w-1/3 h-full z-10"
            aria-label="Next slide"
            onClick={goNext}
          />
        </div>

        <button
          onClick={goPrev}
          disabled={current === 0}
          className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 text-white/70 hover:text-white disabled:opacity-20"
          aria-label="Previous"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <button
          onClick={goNext}
          disabled={current === slides.length - 1}
          className="hidden md:flex absolute right-8 top-1/2 -translate-y-1/2 text-white/70 hover:text-white disabled:opacity-20"
          aria-label="Next"
        >
          <ChevronRight className="w-8 h-8" />
        </button>

      </div>

      {recapOpen && (
        <RecapModal
          heroStats={heroStats}
          genreMix={genreMix}
          shareableSlides={shareableSlides}
          scopeLabel={scope === 'all' ? 'All time' : `${scope} recap`}
          onClose={() => setRecapOpen(false)}
        />
      )}

    </>
  );
}
