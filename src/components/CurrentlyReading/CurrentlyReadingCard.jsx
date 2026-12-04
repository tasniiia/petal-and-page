import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, CheckCircle2 } from 'lucide-react';
import { coverUrlForBook, getBookMetadata } from '../../lib/bookMetadata';
import { daysOnShelfLabel } from '../../lib/currentlyReading';
import { goodreadsUrl } from '../../lib/metadataMatcher';
import { percentToPage, estimateDaysRemaining } from '../../lib/readingProgress';
import { classifyAll, loadFlowerChoices } from '../../lib/genres';
import GrowthPlot from './GrowthPlot';

export default function CurrentlyReadingCard({ book, readingVelocity, peek, progress, onProgressChange, onMarkFinished }) {
  // Not every Goodreads entry has an ISBN — Kindle editions especially
  // often don't — so this needs the same graceful placeholder fallback
  // used everywhere else covers are shown in this app, not an assumption
  // that a cover URL always resolves to something real.
  const [coverFailed, setCoverFailed] = useState(false);
  const [fallbackCover, setFallbackCover] = useState(null);
  const isbnCoverUrl = coverUrlForBook(book, 'L');

  // This widget doesn't go through the Deep Match pipeline the way What's
  // Next candidates do, so it never gets Google Books/Open Library's
  // title-matched cover fallback unless it's fetched here directly. Only
  // bothers with the lookup when the direct ISBN guess isn't available or
  // fails to load — most currently-reading shelves are a handful of books
  // at most, so this is a trivial number of requests, and getBookMetadata
  // already caches results persistently across sessions.
  useEffect(() => {
    if (isbnCoverUrl && !coverFailed) return;
    let cancelled = false;
    getBookMetadata(book).then((meta) => {
      if (!cancelled && meta?.coverUrl) setFallbackCover(meta.coverUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [book, isbnCoverUrl, coverFailed]);

  // The plant opens into the flower this book's genre grows in the garden.
  const flower = (() => {
    try {
      const genre = classifyAll([book]).get(book);
      return (genre && loadFlowerChoices()[genre]) || 'tulip';
    } catch {
      return 'tulip';
    }
  })();

  const coverUrl = coverFailed || !isbnCoverUrl ? fallbackCover : isbnCoverUrl;
  const shelfLabel = daysOnShelfLabel(book.dateAdded);

  // Live slider value, separate from the persisted `progress` prop, so
  // dragging feels instant rather than waiting on a round-trip to
  // IndexedDB on every tick. Falls back to 0 if nothing's been entered
  // yet — the slider itself always needs *some* numeric position, even
  // though the time estimate below treats "never set" differently from
  // "explicitly set to 0%" (see the null-check in estimateDaysRemaining).
  const [sliderValue, setSliderValue] = useState(progress ?? 0);
  useEffect(() => setSliderValue(progress ?? 0), [progress]);

  const saveTimeout = useRef(null);
  function handleSliderChange(pct) {
    setSliderValue(pct);
    clearTimeout(saveTimeout.current);
    // Debounced rather than saving on every drag tick — keyboard arrow
    // presses and pointer drags can both fire many onChange events per
    // second, and there's no need to hit IndexedDB that often for a value
    // that's just going to keep changing for the next moment anyway.
    saveTimeout.current = setTimeout(() => onProgressChange(pct), 400);
  }

  const hasProgress = progress != null;
  const remainingDays = hasProgress ? estimateDaysRemaining(book, progress, readingVelocity) : null;
  const wholeBookDays =
    readingVelocity && book.pages ? Math.max(1, Math.ceil(book.pages / readingVelocity)) : null;
  const pageEquivalent = book.pages ? percentToPage(sliderValue, book.pages) : null;

  // How long is left at the reader's own pace (no due date, just a rough guide).
  const daysToGo = remainingDays != null ? remainingDays : wholeBookDays;
  const dueNote =
    daysToGo == null
      ? null
      : daysToGo === 0
        ? 'Less than a day left at your pace'
        : `About ${daysToGo} ${daysToGo === 1 ? 'day' : 'days'} ${remainingDays != null ? 'left' : 'to read'} at your pace`;

  return (
    <div
      className={`spined spine-home shrink-0 panel p-5 pt-7 flex flex-col gap-4 snap-start ${peek ? 'w-[88%] sm:w-[26rem]' : 'w-full sm:w-[26rem]'}`}
    >
      <div className="flex gap-4">
      <div className="w-20 h-[7.5rem] shrink-0 rounded-md bg-line overflow-hidden flex items-center justify-center">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt=""
            loading="lazy"
            onError={() => setCoverFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <BookOpen className="w-7 h-7 text-ink/30" />
        )}
      </div>
      <div className="min-w-0 flex-1 flex flex-col">
        <h3 className="font-serif text-base leading-snug break-words">{book.title}</h3>
        <p className="text-[15px] text-ink/70 leading-snug break-words">{book.author}</p>
        {shelfLabel && <p className="text-[13px] text-ink/55 mt-1">{shelfLabel}</p>}
        {dueNote && <p className="text-[13px] text-ink/70 leading-snug mt-2">{dueNote}</p>}
      </div>
      </div>

      <GrowthPlot progress={sliderValue} flower={flower} title={book.title} />

      <div className="min-w-0 flex flex-col">
        <div className="mb-1">
          <p className="font-display text-[13px] font-semibold text-ink/75 mb-0.5 leading-snug">
            {sliderValue}% done{pageEquivalent ? `, page ${pageEquivalent} of ${book.pages}` : ''}
          </p>
          <div className="relative h-7 flex items-center">
            {/* Visual track + fill behind the (invisible) native input, which
                still handles all drag and keyboard interaction. */}
            <div className="absolute inset-x-0 h-2.5 bg-line rounded-full overflow-hidden pointer-events-none">
              <div className="h-full bg-moss rounded-full transition-all" style={{ width: `${sliderValue}%` }} />
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={sliderValue}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              className="relative w-full appearance-none bg-transparent cursor-pointer
                [&::-webkit-slider-runnable-track]:bg-transparent
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6
                [&::-webkit-slider-thumb]:bg-transparent [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow-none
                [&::-webkit-slider-thumb]:cursor-pointer
                [&::-moz-range-track]:bg-transparent
                [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:h-6
                [&::-moz-range-thumb]:bg-transparent [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-none
                [&::-moz-range-thumb]:cursor-pointer"
              aria-label={`Reading progress for ${book.title}`}
            />
            {/* A small leaf rides where the invisible native thumb sits. */}
            <svg
              viewBox="0 0 24 24"
              className="absolute w-6 h-6 pointer-events-none transition-all"
              style={{ left: `calc(${sliderValue}% - 12px)` }}
              aria-hidden="true"
            >
              <path d="M5 19C5 10 10 5 20 4C19 14 14 19 5 19Z" fill="#5FA06F" stroke="#3F7D58" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M5 19C9 14 12 11 16 8" fill="none" stroke="#3F7D58" strokeWidth="1" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
          {onMarkFinished && (
            <button
              onClick={onMarkFinished}
              className="inline-flex items-center gap-1.5 font-display text-[13px] font-bold bg-ink text-card rounded-sm px-3 py-2 hover:bg-fern transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" /> Mark as finished
            </button>
          )}
          <a
            href={goodreadsUrl(book)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-display text-[13px] font-semibold text-moss underline underline-offset-4 decoration-2 decoration-moss/30 hover:decoration-moss"
          >
            Goodreads <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
