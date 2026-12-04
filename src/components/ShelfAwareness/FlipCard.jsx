import { useState } from 'react';
import { RotateCw, BookOpen } from 'lucide-react';
import { Donut, Histogram, RankedBars } from '../ui/charts';
import { spineFor } from './spines';

// Fixed height so every card in the grid lines up. The back face scrolls
// as a safety net, so even unusually long copy is reachable, never cut off.
const CARD_HEIGHT = 'h-[30rem]';

export default function FlipCard({ slide, index }) {
  const [flipped, setFlipped] = useState(false);
  const spine = spineFor(index);

  const hasHiddenAnswer = slide.kind === 'book' || slide.id === 'devotedFan';

  return (
    <div
      className={`relative ${CARD_HEIGHT} [perspective:1400px] cursor-pointer group`}
      onClick={() => setFlipped((f) => !f)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      aria-label={`${slide.eyebrow}. Press to flip the card.`}
    >
      <div
        className="relative w-full h-full transition-transform duration-500 ease-out [transform-style:preserve-3d]"
        style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
      >
        {/* FRONT: a clean catalog card, the answer stamped in ink */}
        <div className="absolute inset-0 [backface-visibility:hidden] panel p-5 flex flex-col">
          <p className="font-display text-[14px] font-bold leading-tight card-title mb-4">{slide.eyebrow}</p>

          <div className="flex-1 flex flex-col justify-center min-h-0">
            {slide.kind === 'donut' ? (
              <div className="mb-4">
                <Donut segments={slide.donut.segments} centerLabel={slide.donut.centerLabel} size={72} strokeWidth={12} />
              </div>
            ) : slide.kind === 'histogram' ? (
              <div className="mb-4">
                <Histogram buckets={slide.histogram} color={slide.histogramColor} height={44} />
              </div>
            ) : slide.kind === 'timeline' ? (
              <p className="font-display text-3xl font-bold leading-tight mb-4 break-words" style={{ color: spine.hex }}>
                {slide.timeline.fromYear} to {slide.timeline.toYear}
              </p>
            ) : slide.stat ? (
              <div className="mb-4">
                <p
                  className="font-display text-4xl font-bold leading-[1.1] tracking-tight break-words"
                  style={{ color: spine.hex }}
                >
                  {slide.stat}
                </p>
                {slide.statLabel && (
                  <p className="font-display text-[14px] font-bold mt-1.5 leading-snug text-ink/70">
                    {slide.statLabel}
                  </p>
                )}
              </div>
            ) : slide.kind === 'book' ? (
              <div className="mb-4">
                <BookOpen className="w-9 h-9 mb-3" style={{ color: spine.hex }} />
              </div>
            ) : slide.kind === 'pageBars' ? (
              <div className="mb-4 space-y-2">
                {slide.pageBars.map((b, i) => (
                  <div key={i} className="h-3 bg-line/70 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${b.pct}%`, backgroundColor: spine.hex }} />
                  </div>
                ))}
              </div>
            ) : null}

            {hasHiddenAnswer ? (
              <h3 className="font-serif text-xl leading-tight">
                {slide.kind === 'book' ? 'The longest wait' : 'Your devoted fan'}
              </h3>
            ) : (
              <>
                <h3 className="font-serif text-lg leading-snug break-words">{slide.headline}</h3>
                {slide.author && <p className="text-[14px] mt-1 text-ink/70">{slide.author}</p>}
              </>
            )}
            {hasHiddenAnswer && (
              <p className="text-[14px] mt-1.5 text-ink/75 leading-snug">
                {slide.kind === 'book' ? 'Flip to find out which book.' : 'Flip to find out who.'}
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-between font-display text-[13px] font-bold text-ink/65">
            <span>Turn the card over</span>
            <RotateCw className="w-4 h-4" />
          </div>
        </div>

        {/* BACK: side of the card */}
        <div
          className="absolute inset-0 [backface-visibility:hidden] panel p-5 flex flex-col overflow-hidden"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <p className="font-display text-[14px] font-bold leading-tight card-title mb-3">{slide.eyebrow}</p>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col justify-center">
            {slide.kind === 'bars' && (
              <div className="space-y-3 mb-4">
                {slide.bars.map((bar) => (
                  <div key={bar.label}>
                    <div className="flex justify-between items-baseline gap-2 text-[13px] leading-snug mb-1">
                      <span className="font-bold break-words min-w-0">{bar.label}</span>
                      <span className="font-display font-bold shrink-0">{bar.pct}%</span>
                    </div>
                    <div className="h-2.5 bg-line/70 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${bar.pct}%`, backgroundColor: spine.hex }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {slide.kind === 'rankedBars' && (
              <div className="mb-4">
                <RankedBars items={slide.rankedBars} />
              </div>
            )}
            {slide.kind === 'histogram' && (
              <div className="mb-4">
                <Histogram buckets={slide.histogram} color={slide.histogramColor} height={56} />
              </div>
            )}
            {slide.kind === 'timeline' && (
              <div className="space-y-1.5 mb-4">
                <div className="panel-tint spine-home px-3 py-2">
                  <p className="font-display text-[13px] font-bold text-ink/65">{slide.timeline.fromYear}</p>
                  <p className="font-display text-[14px] font-bold leading-snug break-words">{slide.timeline.fromTitle}</p>
                </div>
                <div className="text-center text-ink/55 text-sm leading-none" aria-hidden="true">{'↓'}</div>
                <div className="panel-tint spine-aware px-3 py-2">
                  <p className="font-display text-[13px] font-bold text-ink/65">{slide.timeline.toYear}</p>
                  <p className="font-display text-[14px] font-bold leading-snug break-words">{slide.timeline.toTitle}</p>
                </div>
              </div>
            )}
            {slide.kind === 'pageBars' && (
              <div className="space-y-3 mb-4">
                {slide.pageBars.map((b, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-baseline mb-1 gap-2">
                      <span className="font-display text-[13px] font-bold leading-snug break-words min-w-0">{b.title}</span>
                      <span className="font-display text-[13px] font-bold shrink-0" style={{ color: spine.hex }}>{b.pages} pp.</span>
                    </div>
                    <div className="h-2.5 bg-line/70 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${b.pct}%`, backgroundColor: spine.hex }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {slide.kind === 'bookList' && (
              <ul className="space-y-1.5 mb-4">
                {slide.bookList.map((b, i) => (
                  <li key={i} className="panel-tint px-3 py-2 flex items-start justify-between gap-2">
                    <p className="font-display text-[13px] font-bold leading-snug break-words min-w-0">{b.title}</p>
                    <span className="font-display text-[12px] font-bold shrink-0 text-right max-w-[40%] leading-snug" style={{ color: spine.hex }}>
                      {b.sublabel}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {(slide.kind === 'book' || slide.id === 'devotedFan') && (
              <div className="mb-3">
                <p className="font-display text-lg font-bold leading-snug break-words">{slide.headline}</p>
                {slide.author && <p className="text-[14px] text-ink/70 mt-1">{slide.author}</p>}
              </div>
            )}
            <p className="text-[14px] text-ink/90 leading-relaxed">{slide.body}</p>
          </div>

          <div className="pt-2 flex items-center justify-center">
            <RotateCw className="w-4 h-4 text-ink/45" />
          </div>
        </div>
      </div>
    </div>
  );
}
