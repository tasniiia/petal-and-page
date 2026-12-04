import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import ErrorBoundary from './components/Layout/ErrorBoundary';
import Header from './components/Layout/Header';
import CsvUpload from './components/Upload/CsvUpload';
import Garden from './garden/Garden';
import FlowerDefs from './garden/FlowerDefs';
import CurrentlyReadingHero from './components/CurrentlyReading/CurrentlyReadingHero';
import ReadingGoals from './components/ReadingGoals/ReadingGoals';
import { loadFlowerChoices } from './lib/genres';
import { prefetchLibraryMetadata, clearMetadataCache } from './lib/bookMetadata';
import { filterSensibleCandidates } from './lib/metadataMatcher';
import { saveLibraryToStorage, loadLibraryFromStorage, clearStoredLibrary } from './lib/libraryStorage';
import { applyCompletedOverrides, reconcileOverrides } from './lib/libraryOverrides';
import { bookProgressKey } from './lib/readingProgress';
import { addOverride, getAllOverrides, deleteOverride } from './lib/completedOverridesDb';

// The garden opens first; the other tabs load the first time you visit them.
const WhatsNext = lazy(() => import('./components/WhatsNext/WhatsNext'));
const ShelfAwareness = lazy(() => import('./components/ShelfAwareness/ShelfAwareness'));
const VocabularyVault = lazy(() => import('./components/VocabularyVault/VocabularyVault'));

export default function App() {
  const [rawLibrary, setRawLibrary] = useState(() => loadLibraryFromStorage());
  const [overrides, setOverrides] = useState([]);
  const [view, setView] = useState('garden');
  const [flowers, setFlowers] = useState(() => loadFlowerChoices());
  const [prefetchProgress, setPrefetchProgress] = useState(null); // { done, total } | null
  const prefetchStarted = useRef(false);

  // Loaded once on mount — if the raw library was itself restored from
  // localStorage above, this picks up whatever "marked finished" overrides
  // were saved in a previous session too.
  useEffect(() => {
    getAllOverrides()
      .then(setOverrides)
      .catch((err) => console.warn('[Petal & Page] Could not load completed-book overrides:', err.message || err));
  }, []);

  // The effective library every tab actually sees: the raw CSV-derived one
  // with every "marked finished" override applied on top. This is the
  // app's first local "write" that can genuinely contradict the uploaded
  // CSV rather than just supplementing it — see libraryOverrides.js for
  // why that needs its own reconciliation step whenever a fresh CSV
  // arrives, handled in handleLibraryParsed below.
  const library = useMemo(
    () => (rawLibrary ? applyCompletedOverrides(rawLibrary, overrides) : null),
    [rawLibrary, overrides]
  );

  async function handleMarkFinished(book) {
    const override = { bookKey: bookProgressKey(book), completedDate: new Date().toISOString() };
    try {
      await addOverride(override);
      setOverrides((prev) => [...prev.filter((o) => o.bookKey !== override.bookKey), override]);
    } catch (err) {
      console.warn('[Petal & Page] Could not save "marked finished" override:', err.message || err);
    }
  }

  async function handleLibraryParsed(parsedLibrary) {
    setRawLibrary(parsedLibrary);
    if (!saveLibraryToStorage(parsedLibrary)) {
      console.warn('[Petal & Page] Library could not be saved — it will need to be re-uploaded after a refresh.');
    }

    // A fresh upload might mean Goodreads has genuinely caught up to a
    // book you marked finished locally — if the new CSV itself now shows
    // it as read, the override is redundant and should retire quietly
    // rather than risk the book appearing twice or with two different
    // finish dates once the real data catches up.
    if (overrides.length) {
      try {
        const { stillNeeded, retired } = reconcileOverrides(parsedLibrary, overrides);
        await Promise.all(retired.map((o) => deleteOverride(o.bookKey)));
        setOverrides(stillNeeded);
      } catch (err) {
        console.warn('[Petal & Page] Could not reconcile completed-book overrides:', err.message || err);
      }
    }
  }

  useEffect(() => {
    if (!library || prefetchStarted.current) return;
    prefetchStarted.current = true;

    try {
      // Warm the metadata cache for the whole to-read shelf right after
      // upload, so by the time someone actually runs What's Next most of
      // their books are already resolved and the search feels instant. Only
      // pre-fetch books that could actually be recommended (skips unread
      // series sequels/prequels, same as an active search would).
      const eligible = filterSensibleCandidates(library.toRead, library.read);
      const target = eligible.length ? eligible : library.toRead;
      if (!target.length) return;

      setPrefetchProgress({ done: 0, total: target.length });
      prefetchLibraryMetadata(target, {
        onProgress: (done, total) => setPrefetchProgress({ done, total }),
      })
        .catch((err) => console.warn('[Petal & Page] Background prefetch failed:', err?.message || err))
        .finally(() => {
          // Leave the "done" state visible briefly rather than snapping away.
          setTimeout(() => setPrefetchProgress(null), 1500);
        });
    } catch (err) {
      console.warn('[Petal & Page] Could not start background prefetch:', err?.message || err);
    }
  }, [library]);

  function handleNewUpload() {
    if (!window.confirm('Upload a different CSV? This removes your current library from this browser. Your vocabulary words and goals stay.')) {
      return;
    }
    prefetchStarted.current = false;
    setPrefetchProgress(null);
    setRawLibrary(null);
    clearStoredLibrary();
  }

  const isPrefetching = prefetchProgress && prefetchProgress.done < prefetchProgress.total;

  return (
    <div className="min-h-screen flex flex-col">
      <FlowerDefs />
      <Header view={view} onChangeView={setView} hasLibrary={!!library} onNewUpload={handleNewUpload} />

      <main className="flex-1">
        <ErrorBoundary key={view}>
          <Suspense fallback={<p className="text-center text-[15px] text-ink/60 py-16" role="status">Loading…</p>}>
            {!library && <CsvUpload onLibraryParsed={handleLibraryParsed} />}

            {library && view === 'garden' && (
              <>
                <Garden library={library} choices={flowers} onChoicesChange={setFlowers} />
                <CurrentlyReadingHero library={library} onMarkFinished={handleMarkFinished} />
                <ReadingGoals library={library} />
              </>
            )}

            {library && view === 'next' && <WhatsNext library={library} />}
            {library && view === 'awareness' && <ShelfAwareness library={library} />}
            {library && view === 'vocab' && <VocabularyVault library={library} />}
          </Suspense>
        </ErrorBoundary>
      </main>

      {library && (
        <footer className="mt-10 border-t-2 border-dashed border-ink/40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-3 text-[14px] leading-relaxed">
            {prefetchProgress && (
              <p className={`font-display font-bold ${isPrefetching ? '' : 'text-fern'}`}>
                {isPrefetching
                  ? `Reading up on your books… ${prefetchProgress.done} of ${prefetchProgress.total} books`
                  : `Ready for ${prefetchProgress.total} books, so matches will be quick.`}
              </p>
            )}
            <p>
              Your library stays in this browser and is saved automatically, so a refresh won't ask for the file again.
              Only book titles and author names are sent out, to Open Library, Google Books and Wikidata, to look up genres and authors.
            </p>
            <p className="flex flex-wrap gap-x-5 gap-y-2 font-display font-bold">
              <button onClick={handleNewUpload} className="underline underline-offset-4 decoration-2 decoration-ink/30 hover:decoration-ink">
                Upload a different CSV
              </button>
              <button
                onClick={() => {
                  clearMetadataCache();
                  setPrefetchProgress(null);
                }}
                className="underline underline-offset-4 decoration-2 decoration-ink/30 hover:decoration-ink"
              >
                Clear cached genre data
              </button>
            </p>
          </div>
        </footer>
      )}
    </div>
  );
}
