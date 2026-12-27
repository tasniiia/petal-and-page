import { useEffect, useRef, useState } from 'react';
import { Search, X } from '../ui/icons';
import { searchBooksForAutocomplete } from '../../lib/vocabulary';

export default function BookAutocomplete({ library, value, onChange }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const results = searchBooksForAutocomplete(library, query);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // On a phone the keyboard takes half the screen, so bring the field up under the header to leave room for the list.
  useEffect(() => {
    if (!open || value || !window.matchMedia?.('(max-width: 640px)').matches) return undefined;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => containerRef.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }), 300);
    return () => clearTimeout(t);
  }, [open, value]);

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Enter' && open && query.trim() && results.length) {
      e.preventDefault(); // pick the top match instead of submitting the form
      if (results[1]) handleSelect(results[1]); // the first row is always "Not from a tracked book"
    }
  }

  function handleSelect(book) {
    onChange(book);
    setQuery('');
    setOpen(false);
  }

  return (
    <div ref={containerRef} style={{ scrollMarginTop: 124 }}>
      <label className="block font-display text-[14px] font-bold mb-1" htmlFor="vocab-source-book">
        Which book was it in? <span className="font-normal text-ink/65">(optional)</span>
      </label>

      {value && !open ? (
        <div className="flex items-center justify-between gap-2 field !py-2">
          <div className="min-w-0">
            <p className="text-[15px] leading-snug break-words">{value.title}</p>
            {value.author && <p className="text-[13px] text-ink/65 leading-snug break-words">{value.author}</p>}
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="shrink-0 text-ink/50 hover:text-ink p-2"
            aria-label="Clear selected book"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/45" />
          <input
            id="vocab-source-book"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded={open}
            aria-controls="vocab-book-list"
            autoComplete="off"
            placeholder="Search by title or author"
            className="field !pl-9"
          />
        </div>
      )}

      {open && !value && (
        // Part of the page, not floating over it: the card clips anything that hangs past its edge.
        <div
          id="vocab-book-list"
          role="listbox"
          aria-label="Your books"
          className="mt-1 w-full max-h-60 overflow-y-auto border border-ink/30 rounded-lg bg-surface"
          style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}
        >
          {results.map((book, i) => (
            <button
              key={book.isTrackedOption ? 'not-tracked' : `${book.title}-${i}`}
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => handleSelect(book)}
              className="w-full text-left px-3.5 py-2.5 hover:bg-tint transition-colors border-b border-line last:border-b-0"
            >
              <p className={`text-[15px] leading-snug break-words ${book.isTrackedOption ? 'text-ink/65 italic' : ''}`}>{book.title}</p>
              {book.author && <p className="text-[13px] text-ink/65 leading-snug">{book.author}</p>}
            </button>
          ))}
          {query.trim() && results.length === 1 && <p className="px-3.5 py-2.5 text-[14px] text-ink/65">No books on your shelf match that.</p>}
        </div>
      )}
    </div>
  );
}
