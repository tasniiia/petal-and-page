import { useEffect, useMemo, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Shuffle, RotateCw } from '../ui/icons';

const SWIPE_THRESHOLD = 50; // pixels — below this, treat it as a tap, not a swipe

// A fresh shuffle each time flashcard mode opens, not re-shuffled on every
// render — otherwise the card order would scramble mid-review whenever
// something unrelated causes a re-render.
function shuffled(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function FlashcardMode({ entries, onClose }) {
  // Reviewing a word with a blank definition isn't very useful — nothing
  // to actually quiz yourself on — so flashcard mode only draws from
  // words that got a real definition back.
  const reviewable = useMemo(() => entries.filter((e) => e.definition), [entries]);
  const [deck, setDeck] = useState(() => shuffled(reviewable));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Touch-swipe navigation. A swipe also fires a click event on release in
  // most mobile browsers, which would otherwise also toggle the flip at
  // the same time — wasSwipe suppresses exactly that one click, and only
  // that one, rather than needing to fight the browser's event order.
  const goNextRef = useRef(() => {});
  const goPrevRef = useRef(() => {});
  const touchStartX = useRef(null);
  const wasSwipe = useRef(false);

  // Keyboard: arrows move, space or enter flips, escape closes.
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goNextRef.current();
      else if (e.key === 'ArrowLeft') goPrevRef.current();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (reviewable.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0F1A14] flex items-center justify-center p-4">
        <div className="panel max-w-sm p-8 text-center relative">
          <button onClick={onClose} className="absolute top-3 right-3 text-ink/50 hover:text-ink p-1.5" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
          <p className="text-[16px] text-ink/80 leading-relaxed">
            Flashcards need at least one word with a definition. Add one to the vault first.
          </p>
        </div>
      </div>
    );
  }

  const card = deck[index];

  function goNext() {
    setFlipped(false);
    setIndex((i) => (i + 1) % deck.length);
  }

  function goPrev() {
    setFlipped(false);
    setIndex((i) => (i - 1 + deck.length) % deck.length);
  }

  goNextRef.current = goNext;
  goPrevRef.current = goPrev;

  function reshuffle() {
    setDeck(shuffled(reviewable));
    setIndex(0);
    setFlipped(false);
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
    wasSwipe.current = false;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current == null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(deltaX) > SWIPE_THRESHOLD) {
      wasSwipe.current = true;
      if (deltaX < 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  }

  function handleCardClick() {
    if (wasSwipe.current) {
      wasSwipe.current = false; // consume it — this click was really the tail end of a swipe
      return;
    }
    setFlipped((f) => !f);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Word flashcards" className="fixed inset-0 z-50 bg-[#0F1A14]/95 flex flex-col items-center justify-center p-4 sm:p-8">
      <button onClick={onClose} className="absolute top-5 right-4 sm:right-8 text-white/80 hover:text-white p-1" aria-label="Close">
        <X className="w-6 h-6" />
      </button>

      <p className="text-white/70 text-[15px] mb-5 font-display font-semibold">
        Word {index + 1} of {deck.length}
      </p>

      <button
        onClick={handleCardClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="panel w-full max-w-sm min-h-[24rem] max-h-[70vh] overflow-y-auto p-7 flex flex-col text-center text-ink"
        aria-label={flipped ? 'Definition. Press to show the word.' : 'Word. Press to show the definition.'}
      >
        <div className="my-auto w-full">
          {!flipped ? (
            <>
              <p className="font-display text-3xl font-bold leading-tight break-words pb-3 border-b-2 border-petal">{card.word}</p>
              {card.phonetic && <p className="text-ink/75 italic mt-3 text-[15px]">{card.phonetic}</p>}
              <p className="font-display text-[13px] font-bold text-ink/70 mt-6 inline-flex items-center gap-1.5">
                <RotateCw className="w-4 h-4" /> Tap to see the definition
              </p>
            </>
          ) : (
            <>
              {card.partOfSpeech && (
                <p className="font-display text-[14px] font-bold text-ink/65 italic mb-2">{card.partOfSpeech}</p>
              )}
              <p className="text-[16px] text-ink/90 leading-relaxed">{card.definition}</p>
              {card.sourceBooks?.length > 0 && (
                <p className="text-[14px] text-ink/65 mt-5 leading-snug">
                  From {card.sourceBooks.map((b) => b.title).join(', ')}
                </p>
              )}
            </>
          )}
        </div>
      </button>

      <div className="flex items-center gap-3 mt-7">
        <button onClick={goPrev} className="text-white/80 hover:text-white p-2.5 bg-white/10 rounded" aria-label="Previous word">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={reshuffle}
          className="flex items-center gap-2 font-display text-[15px] font-semibold text-white/90 hover:text-white bg-white/10 px-4 py-3 rounded"
        >
          <Shuffle className="w-4 h-4" /> Shuffle
        </button>
        <button onClick={goNext} className="text-white/80 hover:text-white p-2.5 bg-white/10 rounded" aria-label="Next word">
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
