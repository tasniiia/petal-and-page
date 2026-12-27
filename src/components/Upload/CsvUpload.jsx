import { useCallback, useRef, useState } from 'react';
import { Loader2 } from '../ui/icons';
import { parseGoodreadsCsv } from '../../lib/csv';
import { sampleCsv } from '../../lib/sampleLibrary';
import Button from '../ui/Button';
import BedPeek from '../../garden/BedPeek';

export default function CsvUpload({ onLibraryParsed }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      setError(null);
      setIsLoading(true);
      try {
        const text = await file.text();
        const library = parseGoodreadsCsv(text);
        if (!library.all.length) {
          throw new Error('There were no books in that file. Is it the one Goodreads gave you?');
        }
        onLibraryParsed(library);
      } catch (e) {
        setError(e.message || 'Could not read that file.');
      } finally {
        setIsLoading(false);
      }
    },
    [onLibraryParsed]
  );

  function loadSample() {
    onLibraryParsed({ ...parseGoodreadsCsv(sampleCsv()), sample: true });
  }

  return (
    <div className="max-w-xl mx-auto px-4 pt-10 pb-16 sm:pt-16">
      <BedPeek />
      <h1 className="text-[32px] sm:text-[40px] leading-[1.08] mb-4">Every book you finish becomes a flower.</h1>
      <p className="text-[16px] text-ink/80 mb-8 leading-[1.65]">
        Upload your Goodreads export to see each year of reading as a garden, with a different flower for each
        genre. Your file stays in this browser. Only book titles and authors are sent out, to look up genres.
      </p>

      <div className="mb-8 rounded-2xl bg-tint p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-display font-semibold text-[15px] leading-snug min-w-0">Don't have the file yet?</p>
        <Button variant="secondary" size="md" type="button" onClick={loadSample}>
          See a sample garden
        </Button>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label="Choose your Goodreads CSV file"
        className={`rounded-2xl border-2 border-dashed px-6 py-8 text-center cursor-pointer transition-colors ${
          isDragging ? 'border-moss bg-tint' : 'border-ink/30 bg-card hover:border-moss'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {isLoading && <Loader2 className="w-7 h-7 mx-auto mb-3 animate-spin text-moss" />}
        <p className="font-display text-lg font-bold mb-1 break-words">
          {isLoading ? 'Reading your file…' : 'Drop your Goodreads file here'}
        </p>
        <p className="text-[15px] text-ink/65 mb-5">or choose it from your files</p>
        <Button variant="primary" size="md" type="button" tabIndex={-1}>
          Choose file
        </Button>
      </div>

      {error && (
        <p className="mt-4 text-[15px] font-medium text-tomato" role="alert">
          {error}
        </p>
      )}

      <section className="mt-12">
        <h2 className="font-serif text-lg card-title mb-4">Where do I get the file?</h2>
        <ol className="space-y-3 text-[15px] leading-relaxed">
          <li className="flex gap-3">
            <span className="font-display font-bold text-moss w-6 shrink-0">1.</span>
            <span>
              Open{' '}
              <a
                href="https://www.goodreads.com/review/import"
                target="_blank"
                rel="noreferrer"
                className="font-medium underline underline-offset-4 decoration-2 decoration-moss/50 hover:decoration-moss"
              >
                Goodreads' import and export page
              </a>
              .
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-display font-bold text-moss w-6 shrink-0">2.</span>
            <span>Press Export Library. Goodreads takes a minute or two to prepare it. This only works in a web browser, not the Goodreads app, so on a phone open the site in Safari or Chrome.</span>
          </li>
          <li className="flex gap-3">
            <span className="font-display font-bold text-moss w-6 shrink-0">3.</span>
            <span>Download the file it gives you, then drop it in the box above or choose it from your files.</span>
          </li>
        </ol>
      </section>
    </div>
  );
}
