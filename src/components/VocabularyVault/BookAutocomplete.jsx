import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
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

  function handleSelect(book) {
    onChange(book);
    setQuery('');
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <label className="block font-display text-[14px] font-bold mb-1" htmlFor="vocab-source-book">
        Which book was it in? <span className="font-normal text-ink/65">(optional)</span>
      </label>

      {value && !open ? (
        <div className="flex items-center justify-between gap-2 border-b-2 border-ink/60 px-1 py-2 bg-transparent">
          <div className="min-w-0">
            <p className="text-[15px] leading-snug break-words">{value.title}</p>
            {value.author && <p className="text-[13px] text-ink/65 leading-snug break-words">{value.author}</p>}
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="shrink-0 text-ink/50 hover:text-ink p-1.5"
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
            placeholder="Search by title or author"
            className="field !pl-9"
          />
        </div>
      )}

      {open && !value && (
        <div className="absolute z-10 mt-1 w-full max-h-60 overflow-y-auto border-2 border-ink rounded-sm bg-card">
          {results.map((book) => (
            <button
              key={book.isTrackedOption ? 'not-tracked' : book.isbn || book.title}
              type="button"
              onClick={() => handleSelect(book)}
              className="w-full text-left px-3.5 py-2.5 hover:bg-poppy/10 transition-colors border-b border-line last:border-b-0"
            >
              <p className={`text-[15px] leading-snug ${book.isTrackedOption ? 'text-ink/65 italic' : ''}`}>{book.title}</p>
              {book.author && <p className="text-[13px] text-ink/65 leading-snug">{book.author}</p>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
