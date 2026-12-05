import { useEffect, useMemo, useState } from 'react';
import CurrentlyReadingCard from './CurrentlyReadingCard';
import { sortByDateAddedDescending } from '../../lib/currentlyReading';
import { computeReadingVelocity } from '../../lib/metrics';
import { bookProgressKey } from '../../lib/readingProgress';
import { getAllProgress, setProgress } from '../../lib/progressDb';

export default function CurrentlyReadingHero({ library, onMarkFinished }) {
  const books = useMemo(
    () => sortByDateAddedDescending(library.currentlyReading || []),
    [library.currentlyReading]
  );
  const readingVelocity = useMemo(() => computeReadingVelocity(library.read), [library.read]);

  // Loaded once for the whole widget rather than per-card, so a handful
  // of currently-reading books don't each independently hit IndexedDB.
  const [progressByKey, setProgressByKey] = useState({});
  useEffect(() => {
    let cancelled = false;
    getAllProgress()
      .then((entries) => {
        if (cancelled) return;
        const map = {};
        entries.forEach((e) => {
          map[e.bookKey] = e.pct;
        });
        setProgressByKey(map);
      })
      .catch((err) => {
        console.warn('[Petal & Page] Could not load reading progress:', err.message || err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleProgressChange(book, pct) {
    const bookKey = bookProgressKey(book);
    setProgressByKey((prev) => ({ ...prev, [bookKey]: pct }));
    setProgress({ bookKey, pct, updatedAt: new Date().toISOString() }).catch((err) => {
      console.warn('[Petal & Page] Could not save reading progress:', err.message || err);
    });
  }

  function handleMarkFinished(book) {
    if (
      !window.confirm(
        `Mark "${book.title}" as finished? It'll move to your read shelf here in Petal & Page. This won't change anything on Goodreads.`
      )
    ) {
      return;
    }
    onMarkFinished(book);
  }

  if (books.length === 0) return null;

  const hasMultiple = books.length > 1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
      <h2 className="font-serif text-2xl mb-1">
        Currently reading
      </h2>
      <p className="text-ink/75 mb-5">Still growing. Mark one finished and it blooms.</p>
      <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {books.map((book) => {
          const bookKey = bookProgressKey(book);
          return (
            <CurrentlyReadingCard
              key={bookKey}
              book={book}
              readingVelocity={readingVelocity}
              peek={hasMultiple}
              progress={progressByKey[bookKey]}
              onProgressChange={(pct) => handleProgressChange(book, pct)}
              onMarkFinished={() => handleMarkFinished(book)}
            />
          );
        })}
      </div>
    </div>
  );
}
