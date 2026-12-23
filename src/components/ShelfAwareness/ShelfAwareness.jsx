import { useEffect, useMemo, useState } from 'react';
import { Sparkles, Share2 } from '../ui/icons';
import Button from '../ui/Button';
import { computeAllMetrics, getAvailableYears, filterLibraryByYear } from '../../lib/metrics';
import { buildSlides } from '../../lib/slides';
import { computeInsights } from '../../lib/insights';
import { lookupAuthors, lookupAdaptations } from '../../lib/wikidata';
import { lookupPopularity } from '../../lib/openlibrary';
import { classifyAll, GENRE_BY_ID } from '../../lib/genres';
import { SceneBand } from '../ui/TabHeader';
import Packet from './Packet';
import { getAllVocabEntries } from '../../lib/vocabularyDb';
import { computeScrabbleWords } from '../../lib/vocabularyInsights';
import StoryCut from './story/StoryCut';
import { buildStory } from './story/buildStory';
import { loadBirthYear, saveBirthYear } from './story/gardenStats';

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

  // The word vault lives in IndexedDB, so its Scrabble card arrives a moment after the rest.
  const [vocab, setVocab] = useState({});
  useEffect(() => {
    let cancelled = false;
    getAllVocabEntries()
      .then((entries) => {
        if (cancelled || !entries.length) return;
        const scrabble = computeScrabbleWords(entries, scope);
        setVocab({ scrabble });
      })
      .catch((err) => {
        console.warn('[Petal & Page] Could not load vocabulary insights:', err.message || err);
      });
    return () => {
      cancelled = true;
    };
  }, [library, scope]);

  // Asked once, on the "Older than you" card, and kept on this device.
  const [birthYear, setBirthYear] = useState(loadBirthYear);
  function changeBirthYear(y) {
    if (y) saveBirthYear(y);
    setBirthYear(y);
  }

  // Everything the story cards draw, counted from your own export.
  const story = useMemo(
    () => buildStory({ library: scopedLibrary, metrics, insights, slides: coreSlides, authors: wd.authors, vocab, scope, birthYear }),
    [scopedLibrary, metrics, insights, coreSlides, wd.authors, vocab, scope, birthYear]
  );
  const cardCount = ['binge', 'shelf', 'fastest', 'hangover', 'comeback', 'bookends', 'jump', 'fan', 'screen', 'hype', 'places', 'voices', 'scrabble', 'era', 'review', 'type'].filter((k) => story[k]).length;

  const [error, setError] = useState(null);
  const [playing, setPlaying] = useState(null); // null, or { end: boolean }

  function handleGenerate(end = false) {
    setError(null);
    if (cardCount < 1) {
      // nothing beyond the opening and closing cards, so there is not enough on the shelf to say anything interesting
      setError(
        scope === 'all'
          ? "Finish and rate a few more books first. Right now there's not enough on your shelf to judge."
          : `Not enough finished books in ${scope} for a recap. Try "All time" or a different year.`
      );
      return;
    }
    setPlaying({ end });
  }

  if (!playing) {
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
            <Button onClick={() => handleGenerate(false)} size="lg" variant="dark">
              <Sparkles className="w-4 h-4 shrink-0" /> Start my recap
            </Button>
            <Button
              onClick={() => handleGenerate(true)}
              size="lg"
              variant="secondary"
              className=""
            >
              <Share2 className="w-4 h-4 shrink-0" /> Jump to my summary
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

      </div>
    );
  }

  return <StoryCut onBirthYear={changeBirthYear} data={story} startAtEnd={playing.end} onClose={() => setPlaying(null)} />;
}
