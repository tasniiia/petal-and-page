import { forwardRef } from 'react';
import { Share2 } from 'lucide-react';
import { Donut, Histogram, RankedBars } from '../ui/charts';
import Logo from '../ui/Logo';
import { spineFor, highlighterStyle } from './spines';

const body = 'text-[15px] text-ink/85 leading-relaxed';

const Slide = forwardRef(function Slide({ slide, index, total, onOpenSummary }, ref) {
  const spine = spineFor(index);

  return (
    <div ref={ref} className="relative w-full h-full flex bg-card overflow-hidden">
      <div className="flex-1 min-w-0 flex flex-col justify-between px-6 pt-6 pb-1 sm:px-7">
        <div className="flex items-center justify-between gap-3 card-title">
          <p className="stamped text-[13px] font-bold" style={{ color: spine.hex }}>
            {slide.eyebrow}
          </p>
          <p className="font-display text-[13px] font-bold text-ink/60 shrink-0">
            {index + 1} of {total}
          </p>
        </div>

        <div className="flex-1 flex flex-col justify-center py-6 min-h-0">
          {
            <>
              {slide.kind === 'intro' && (
                <>
                  <h2 className="text-[24px] leading-[1.05] mb-4 break-words">
                    {slide.headline}
                  </h2>
                  <p className={`${body} mb-5`}>{slide.body}</p>
                  {slide.heroStats && (
                    <div className="grid grid-cols-2 gap-2.5">
                      {slide.heroStats.map((s) => (
                        <div key={s.label} className="panel-tint spine-home px-3 py-2.5 min-w-0">
                          <p className="font-display text-xl font-bold leading-none break-words" style={{ color: spine.hex }}>{s.value}</p>
                          <p className="font-display text-[13px] font-semibold text-ink/65 mt-1 leading-snug">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {slide.id === 'outro' && onOpenSummary && (
                    <button
                      onClick={onOpenSummary}
                      className="relative z-10 flex items-center justify-center gap-2 w-full rounded bg-ink text-card py-3.5 mt-3 font-display text-[15px] font-bold hover:bg-moss transition-colors"
                    >
                      <Share2 className="w-4 h-4" /> See your summary
                    </button>
                  )}
                </>
              )}

              {slide.kind === 'verdict' && (
                <>
                  <h2 className="text-[26px] leading-[1.08] mb-4 break-words">
                    {slide.headline}
                  </h2>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'stat' && (
                <>
                  <div className="mb-5">
                    <p
                      className="font-display text-[46px] font-bold leading-[1.05] tracking-tight inline-block max-w-full break-words"
                      style={{ ...highlighterStyle(spine.hex), color: spine.hex }}
                    >
                      {slide.stat}
                    </p>
                    <p className="font-display text-[15px] font-semibold text-ink/70 mt-2 leading-snug">
                      {slide.statLabel}
                    </p>
                  </div>
                  <h2 className="text-xl leading-snug mb-3 break-words">{slide.headline}</h2>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'book' && (
                <>
                  <h2 className="text-[26px] leading-[1.1] mb-1.5 break-words">
                    {slide.headline}
                  </h2>
                  {slide.author && <p className="text-[16px] text-ink/65 mb-4">{slide.author}</p>}
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'bars' && (
                <>
                  <h2 className="text-xl leading-snug mb-5 break-words">{slide.headline}</h2>
                  <div className="space-y-4 mb-5">
                    {slide.bars.map((bar) => (
                      <div key={bar.label}>
                        <div className="flex justify-between items-baseline gap-3 text-[14px] leading-snug mb-1.5">
                          <span className="font-medium break-words min-w-0">{bar.label}</span>
                          <span className="font-display font-bold shrink-0">{bar.pct}%</span>
                        </div>
                        <div className="h-2.5 bg-line/70 rounded-full overflow-hidden">
                          <div className="h-full bg-moss rounded-full" style={{ width: `${bar.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'donut' && (
                <>
                  <h2 className="text-xl leading-snug mb-5 break-words">{slide.headline}</h2>
                  <div className="mb-5">
                    <Donut segments={slide.donut.segments} centerLabel={slide.donut.centerLabel} />
                  </div>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'histogram' && (
                <>
                  {slide.statLabel && (
                    <p className="font-display text-[14px] font-semibold text-ink/65 mb-1">{slide.statLabel}</p>
                  )}
                  <h2 className="text-xl leading-snug mb-5 break-words">{slide.headline}</h2>
                  <div className="mb-5">
                    <Histogram buckets={slide.histogram} color={slide.histogramColor} height={100} />
                  </div>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'rankedBars' && (
                <>
                  <div className="mb-3">
                    <p
                      className="font-display text-[38px] font-bold leading-[1.05] tracking-tight inline-block max-w-full break-words"
                      style={{ ...highlighterStyle(spine.hex), color: spine.hex }}
                    >
                      {slide.stat}
                    </p>
                    <p className="font-display text-[15px] font-semibold text-ink/70 mt-1.5 leading-snug">
                      {slide.statLabel}
                    </p>
                  </div>
                  <h2 className="text-xl leading-snug mb-4 break-words">{slide.headline}</h2>
                  <div className="mb-5">
                    <RankedBars items={slide.rankedBars} />
                  </div>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'timeline' && (
                <>
                  <h2 className="text-[24px] leading-[1.1] mb-5 break-words">
                    {slide.headline}
                  </h2>
                  <div className="space-y-2 mb-5">
                    <div className="panel-tint spine-home px-3.5 py-3">
                      <p className="font-display text-[13px] font-bold text-ink/60">{slide.timeline.fromYear}</p>
                      <p className="font-display text-base font-bold leading-snug break-words">{slide.timeline.fromTitle}</p>
                    </div>
                    <div className="text-center text-ink/50 text-xl leading-none" aria-hidden="true">{'↓'}</div>
                    <div className="panel-tint spine-aware px-3.5 py-3">
                      <p className="font-display text-[13px] font-bold text-ink/60">{slide.timeline.toYear}</p>
                      <p className="font-display text-base font-bold leading-snug break-words">{slide.timeline.toTitle}</p>
                    </div>
                  </div>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'bookList' && (
                <>
                  <h2 className="text-xl leading-snug mb-4 break-words">{slide.headline}</h2>
                  <ul className="space-y-2.5 mb-5">
                    {slide.bookList.map((b, i) => (
                      <li key={i} className="panel-tint spine-home px-3.5 py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-base font-bold leading-snug break-words">{b.title}</p>
                          <p className="text-[14px] text-ink/65 leading-snug break-words">{b.author}</p>
                        </div>
                        <span className="font-display text-[13px] font-bold text-moss shrink-0 text-right max-w-[40%] leading-snug">
                          {b.sublabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className={body}>{slide.body}</p>
                </>
              )}

              {slide.kind === 'pageBars' && (
                <>
                  <h2 className="text-xl leading-snug mb-5 break-words">{slide.headline}</h2>
                  <div className="space-y-5 mb-5">
                    {slide.pageBars.map((b, i) => (
                      <div key={i}>
                        <div className="flex justify-between items-baseline mb-1.5 gap-3">
                          <span className="font-display text-base font-bold leading-snug break-words min-w-0">{b.title}</span>
                          <span className="font-display text-[14px] font-bold text-moss shrink-0">{b.pages} pages</span>
                        </div>
                        <div className="h-3 bg-line/70 rounded-full overflow-hidden">
                          <div className="h-full bg-moss rounded-full" style={{ width: `${b.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className={body}>{slide.body}</p>
                </>
              )}
            </>
          }
        </div>

        <div className="pt-2 border-t border-line flex items-center gap-2 text-ink">
          <Logo className="w-5 h-5" />
          <span className="font-display text-[13px] font-bold text-ink/70">Petal & Page</span>
        </div>
      </div>
    </div>
  );
});

export default Slide;
