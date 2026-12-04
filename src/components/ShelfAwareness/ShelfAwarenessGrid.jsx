import { X, Share2 } from 'lucide-react';
import FlipCard from './FlipCard';
import { spineFor } from './spines';

export default function ShelfAwarenessGrid({ slides, onClose, onOpenSummary }) {
  const heroStats = slides.find((s) => s.id === 'intro')?.heroStats;

  // The intro and outro work as bookends on mobile's swipeable story. Here
  // the stats banner does the intro's job and the summary tile does the
  // outro's, so both are dropped from the grid.
  const contentSlides = slides.filter((s) => s.id !== 'intro' && s.id !== 'outro');

  return (
    <div className="fixed inset-0 z-40 bg-paper overflow-y-auto">
      <div className="max-w-6xl mx-auto px-8 py-10">
        <div className="flex items-start justify-between gap-6 mb-8">
          <div className="min-w-0">
            <h2 className="font-serif text-3xl text-ink mb-1">
              The card file is open.
            </h2>
            <p className="text-ink/75 text-[16px]">Click a card to turn it over.</p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-2 font-display text-[15px] font-bold text-ink border-2 border-ink/70 hover:bg-ink hover:text-card rounded-sm px-4 py-2.5 transition-colors shrink-0"
          >
            <X className="w-5 h-5" /> Close
          </button>
        </div>

        {heroStats && heroStats.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-10">
            {heroStats.map((s, i) => {
              const spine = spineFor(i);
              return (
                <div key={s.label} className="panel px-4 py-4 min-w-0">
                  <p className="font-display text-2xl font-bold leading-none break-words" style={{ color: spine.hex }}>
                    {s.value}
                  </p>
                  <p className="font-display text-[13px] font-bold mt-1.5 leading-snug text-ink/70">{s.label}</p>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 xl:grid-cols-3 gap-6">
          {contentSlides.map((slide, i) => (
            <FlipCard key={slide.id} slide={slide} index={i} />
          ))}

          {/* Closing tile: opens the same summary modal as the button on
              the landing screen. */}
          <button
            onClick={onOpenSummary}
            className="h-[30rem] rounded-md border-[3px] border-dashed border-ink/40 hover:border-lav text-ink flex flex-col items-center justify-center text-center gap-3 px-6 transition-colors"
          >
            <Share2 className="w-8 h-8 text-lav" />
            <div>
              <p className="font-display text-xl font-bold leading-snug mb-1">See your summary</p>
              <p className="text-[14px] text-ink/75">Download a card with your three best stats.</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
