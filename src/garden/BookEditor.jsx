import { useState } from 'react';
import { toInputDate } from '../lib/bookEdits';

const thisYear = new Date().getFullYear();

/**
 * A small form for the details an export can leave blank. Empty fields leave the book as it is;
 * "Undo my changes" returns it to what Goodreads said.
 */
export default function BookEditor({ book, onSave, onCancel, onReset }) {
  const [date, setDate] = useState(toInputDate(book.dateRead));
  const [pages, setPages] = useState(book.pages ? String(book.pages) : '');
  const [rating, setRating] = useState(book.myRating ? String(book.myRating) : '');
  const [year, setYear] = useState(book.originalPublicationYear ? String(book.originalPublicationYear) : '');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    const patch = {};
    if (date && date !== toInputDate(book.dateRead)) {
      const d = new Date(`${date}T12:00:00`);
      if (Number.isNaN(d.getTime()) || d.getTime() > Date.now() + 86400000) return setError('Pick a finish date that is today or earlier.');
      patch.dateRead = date;
    }
    if (pages && Number(pages) !== book.pages) {
      const n = Number(pages);
      if (!Number.isInteger(n) || n < 1 || n > 10000) return setError('Pages should be a whole number between 1 and 10,000.');
      patch.pages = n;
    }
    if (rating && Number(rating) !== book.myRating) patch.myRating = Number(rating);
    if (year && Number(year) !== book.originalPublicationYear) {
      const n = Number(year);
      if (!Number.isInteger(n) || n < -3000 || n > thisYear) return setError(`Enter a publication year up to ${thisYear}.`);
      patch.originalPublicationYear = n;
    }
    if (!Object.keys(patch).length) return onCancel();
    setError('');
    return onSave(patch);
  }

  const label = 'block font-display font-semibold text-[13px] mb-1';
  return (
    <form onSubmit={submit} className="mt-3 rounded-xl border border-line bg-paper p-3.5" aria-label={`Edit details for ${book.title}`}>
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
        <label>
          <span className={label}>Finished on</span>
          <input type="date" value={date} max={toInputDate(new Date())} onChange={(e) => setDate(e.target.value)} className="field !py-2 !text-[15px]" />
        </label>
        <label>
          <span className={label}>Pages</span>
          <input type="number" inputMode="numeric" min="1" max="10000" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="e.g. 320" className="field !py-2 !text-[15px]" />
        </label>
        <label>
          <span className={label}>Your rating, out of 5</span>
          <select value={rating} onChange={(e) => setRating(e.target.value)} className="field !py-2 !text-[15px]">
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n} of 5</option>
            ))}
          </select>
        </label>
        <label>
          <span className={label}>First published (year)</span>
          <input type="number" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} placeholder="e.g. 1998" className="field !py-2 !text-[15px]" />
        </label>
      </div>
      {error && <p className="mt-2 text-[13px] font-semibold text-tomato" role="alert">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" className="font-display font-bold text-[14px] rounded-full bg-moss text-paper hover:bg-fern px-4 py-2">Save details</button>
        <button type="button" onClick={onCancel} className="font-display font-semibold text-[14px] text-ink/75 hover:text-ink underline underline-offset-4">Cancel</button>
        {book.edited && onReset && (
          <button type="button" onClick={onReset} className="font-display font-semibold text-[14px] text-moss underline underline-offset-4 sm:ml-auto">
            Undo my changes
          </button>
        )}
      </div>
    </form>
  );
}
