import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import ErrorBoundary from './components/Layout/ErrorBoundary';
import Header from './components/Layout/Header';
import CsvUpload from './components/Upload/CsvUpload';
import Garden from './garden/Garden';
import FlowerDefs from './garden/FlowerDefs';
import CurrentlyReadingHero from './components/CurrentlyReading/CurrentlyReadingHero';
import { loadFlowerChoices } from './lib/genres';
import { clearMetadataCache } from './lib/bookMetadata';
import { saveLibraryToStorage, loadLibraryFromStorage, clearStoredLibrary } from './lib/libraryStorage';
import { applyCompletedOverrides, reconcileOverrides } from './lib/libraryOverrides';
import { bookProgressKey } from './lib/readingProgress';
import { addOverride, getAllOverrides, deleteOverride } from './lib/completedOverridesDb';
import { applyBookEdits, loadEdits, saveEdits, withEdit, withoutEdit } from './lib/bookEdits';

// The garden opens first; the other tabs load the first time you visit them.
const ShelfAwareness = lazy(() => import('./components/ShelfAwareness/ShelfAwareness'));
const VocabularyVault = lazy(() => import('./components/VocabularyVault/VocabularyVault'));

export default function App() {
  const [rawLibrary, setRawLibrary] = useState(() => loadLibraryFromStorage());
  const [overrides, setOverrides] = useState([]);
  const [edits, setEdits] = useState(() => loadEdits());
  const [view, setView] = useState('garden');
  const [flowers, setFlowers] = useState(() => loadFlowerChoices());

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
    () => (rawLibrary ? applyBookEdits(applyCompletedOverrides(rawLibrary, overrides), edits) : null),
    [rawLibrary, overrides, edits]
  );

  // Details you fill in by hand (finish date, pages, rating, year). patch = null undoes them.
  function handleEditBook(book, patch) {
    setEdits((prev) => {
      const next = patch ? withEdit(prev, book, patch) : withoutEdit(prev, book);
      saveEdits(next);
      return next;
    });
  }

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

  function handleNewUpload() {
    if (library?.sample) {
      setRawLibrary(null);
      clearStoredLibrary();
      return;
    }
    if (!window.confirm('Upload a different CSV? This removes your current library from this browser. Your saved words stay.')) {
      return;
    }
    setRawLibrary(null);
    clearStoredLibrary();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <FlowerDefs />
      <Header view={view} onChangeView={setView} hasLibrary={!!library} onNewUpload={handleNewUpload} />

      {library?.sample && (
        <div className="bg-tint border-b border-line">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="text-[14px] leading-snug">This is a sample garden. Add your own Goodreads file to plant your real books.</p>
            <button onClick={handleNewUpload} className="font-display font-bold text-[14px] text-moss underline underline-offset-4">
              Use my own file
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <ErrorBoundary key={view}>
          <Suspense fallback={<p className="text-center text-[15px] text-ink/60 py-16" role="status">Loading…</p>}>
            {!library && <CsvUpload onLibraryParsed={handleLibraryParsed} />}

            {library && view === 'garden' && (
              <>
                <Garden library={library} choices={flowers} onChoicesChange={setFlowers} onEditBook={handleEditBook} />
                <CurrentlyReadingHero library={library} onMarkFinished={handleMarkFinished} />
              </>
            )}

            {library && view === 'awareness' && <ShelfAwareness library={library} />}
            {library && view === 'vocab' && <VocabularyVault library={library} />}
          </Suspense>
        </ErrorBoundary>
      </main>

      {library && (
        <footer className="mt-10 border-t-2 border-dashed border-ink/40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-3 text-[14px] leading-relaxed">
            <p>
              Your library stays in this browser and is saved automatically, so a refresh won't ask for the file again.
              Only book titles and author names are sent out, to Open Library, Google Books and Wikidata, to look up genres and authors.
            </p>
            <p className="flex flex-wrap gap-x-5 gap-y-2 font-display font-bold">
              <button onClick={handleNewUpload} className="underline underline-offset-4 decoration-2 decoration-ink/30 hover:decoration-ink">
                Upload a different CSV
              </button>
              <button
                onClick={clearMetadataCache}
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
