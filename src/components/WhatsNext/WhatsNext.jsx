import { useMemo, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import BookPicker from './BookPicker';
import MatchCard from './MatchCard';
import Button from '../ui/Button';
import { matchBooksMetadata, filterSensibleCandidates } from '../../lib/metadataMatcher';
import { pickRandomSample } from '../../lib/csv';
import { computeReadingVelocity } from '../../lib/metrics';

const TBR_SAMPLE_SIZE = 18;

export default function WhatsNext({ library }) {
  const [finishedIdx, setFinishedIdx] = useState('');
  const [direction, setDirection] = useState('similar');
  const [matches, setMatches] = useState(null);
  const [isRefining, setIsRefining] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingNote, setLoadingNote] = useState('');
  const [error, setError] = useState(null);

  const finishedPool = useMemo(() => {
    const pool = library.read.length ? library.read : library.currentlyReading;
    // Goodreads' CSV row order reflects whatever internal order the export
    // used (not reading order), so sort by most recently finished first —
    // that's almost always what "I just finished..." means to someone
    // scanning the dropdown.
    return [...pool].sort((a, b) => (b.dateRead?.getTime() ?? 0) - (a.dateRead?.getTime() ?? 0));
  }, [library.read, library.currentlyReading]);
  const readingVelocity = useMemo(() => computeReadingVelocity(library.read), [library.read]);

  async function handleMatch() {
    setError(null);

    if (finishedIdx === '') {
      setError('Pick the book you just finished, then try again.');
      return;
    }
    if (!library.toRead.length) {
      setError('Your To Read shelf is empty. Add a few books on Goodreads, then re-upload your CSV.');
      return;
    }

    const finishedBook = finishedPool[Number(finishedIdx)];

    // Drop book 2+ (or a prequel) of any series the reader hasn't actually
    // started before sampling, so a "smart" match never suggests, say, a
    // Hunger Games prequel to someone who hasn't read The Hunger Games.
    const eligibleToRead = filterSensibleCandidates(library.toRead, library.read);
    const candidatePool = eligibleToRead.length ? eligibleToRead : library.toRead;

    if (!candidatePool.length) {
      setError("Your to-read shelf doesn't have any eligible books yet.");
      return;
    }

    const candidates = pickRandomSample(candidatePool, TBR_SAMPLE_SIZE);

    setIsLoading(true);
    setIsRefining(true);
    setLoadingNote('Checking your shelf…');
    setMatches(null);

    try {
      const { matches: result } = await matchBooksMetadata({
        finishedBook,
        candidates,
        direction,
        readingVelocity,
        onProgress: (done, total) => setLoadingNote(`Looked up ${done} of ${total} books…`),
        onPartialUpdate: (partialMatches, isComplete) => {
          setMatches(partialMatches);
          setIsLoading(false); // show results as soon as the first ones arrive
          setIsRefining(!isComplete);
        },
      });
      setMatches(result);
    } catch (e) {
      setError(e.message || 'Something went wrong finding your match.');
    } finally {
      setIsLoading(false);
      setIsRefining(false);
    }
  }

  return (
    <>
      <div className="max-w-2xl mx-auto px-4 py-10 sm:py-14">
        <section className="panel spined spine-home p-6 pt-8 sm:p-8 sm:pt-10">
          <h1 className="font-serif text-[26px] sm:text-3xl leading-[1.15] card-title mb-4">
            What should you read next?
          </h1>
          <p className="text-[15px] leading-[28px] mb-6">
            Pick a book you just finished and say whether you want more of the same or a clean break.
            We'll go through your to-read pile and pick the closest matches.
          </p>

          <div className="space-y-5">
            <BookPicker books={finishedPool} value={finishedIdx} onChange={setFinishedIdx} />

            <fieldset>
              <legend className="block font-display text-[14px] font-bold mb-2">I want something</legend>
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
                <ToggleButton active={direction === 'similar'} onClick={() => setDirection('similar')}>
                  Similar to it
                </ToggleButton>
                <ToggleButton active={direction === 'different'} onClick={() => setDirection('different')}>
                  Completely different
                </ToggleButton>
              </div>
            </fieldset>

            <Button onClick={handleMatch} disabled={isLoading} className="w-full" size="lg" variant="dark">
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" /> <span>{loadingNote}</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" /> Find matches
                </>
              )}
            </Button>
          </div>
        </section>

        {error && (
          <p className="text-[15px] font-medium text-tomato mt-4" role="alert">
            {error}
          </p>
        )}

        {matches && (
          <section className="mt-8">
            <div className="flex items-center gap-3 mb-4">
              <h2 className="font-serif text-xl">
                {direction === 'similar' ? 'Closest matches' : 'Polar opposites'}
              </h2>
              {isRefining && (
                <span className="flex items-center gap-1.5 font-display text-[13px] font-semibold text-ink/55">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Refining
                </span>
              )}
            </div>
            <div className="space-y-4">
              {matches.map((m, i) => (
                <MatchCard key={`${m.title}-${i}`} match={m} rank={i + 1} />
              ))}
            </div>
          </section>
        )}

      </div>
    </>
  );
}

function ToggleButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`font-display text-[14px] font-bold py-2.5 px-3 rounded-full border-2 leading-tight transition-colors ${
        active ? 'bg-ink text-white border-ink' : 'border-ink/30 text-ink/80 hover:border-ink'
      }`}
    >
      {children}
    </button>
  );
}
