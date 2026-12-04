import { X, Share2 } from 'lucide-react';
import FlipCard from './FlipCard';
import Bloom from './Bloom';

const STAT_FLOWERS = ['poppy', 'sunflower', 'daffodil', 'rose', 'cosmos'];

export default function ShelfAwarenessGrid({ slides, onClose, onOpenSummary }) {
  const heroStats = slides.find((s) => s.id === 'intro')?.heroStats;

  // The intro and outro bookend the mobile story. Here the stats row does the
  // intro's job and the summary tile the outro's, so both are dropped.
  const contentSlides = slides.filter((s) => s.id !== 'intro' && s.id !== 'outro');

  return (
    <div className="fixed inset-0 z-40 bg-paper overflow-y-auto">
      <div className="max-w-6xl mx-auto px-8 py-10">
        <div className="flex items-start justify-between gap-6 mb-8">
          <div className="min-w-0">
            <h2 className="font-serif text-3xl text-ink mb-1">Your reading, card by card.</h2>
            <p className="text-ink/75 text-[16px]">Click a card to turn it over.</p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-2 font-display text-[15px] font-bold text-ink border-2 border-ink/70 hover:bg-ink hover:text-card rounded-full px-4 py-2.5 transition-colors shrink-0"
          >
            <X className="w-5 h-5" /> Close
          </button>
        </div>

        {heroStats && heroStats.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
            {heroStats.map((s, i) => {
              const f = STAT_FLOWERS[i % STAT_FLOWERS.length];
              return (
                <div key={s.label} className="panel px-4 py-3.5 min-w-0 flex items-center gap-3">
                  <span className="w-11 h-11 rounded-lg bg-mint flex items-center justify-center shrink-0">
                    <Bloom id={f} size={32} head />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-2xl font-bold leading-none break-words text-fern">{s.value}</p>
                    <p className="font-display text-[13px] font-bold mt-1 leading-snug text-ink/70">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 xl:grid-cols-3 gap-6">
          {contentSlides.map((slide) => (
            <FlipCard key={slide.id} slide={slide} />
          ))}

          <button
            onClick={onOpenSummary}
            className="h-[31rem] rounded-2xl border-[3px] border-dashed border-ink/30 hover:border-ink/60 text-ink flex flex-col items-center justify-center text-center gap-3 px-6 transition-colors"
          >
            <Bloom id="sunflower" size={92} />
            <div>
              <p className="font-display text-xl font-bold leading-snug mb-1">Make your summary</p>
              <p className="text-[14px] text-ink/75">A shareable card with your best finds.</p>
            </div>
            <Share2 className="w-5 h-5 text-ink/60" />
          </button>
        </div>
      </div>
    </div>
  );
}
