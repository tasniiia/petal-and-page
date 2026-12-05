import { forwardRef } from 'react';
import { Share2 } from '../ui/icons';
import Logo from '../ui/Logo';
import Bloom from './Bloom';
import Packet, { CardHead } from './Packet';
import SlideChart, { StatBlock } from './Visuals';
import Hero from './Heroes';
import { packetFor } from './tints';

const body = 'text-[15px] text-ink/85 leading-relaxed';

/** One card in the mobile story (and the image "Save this card" makes). */
const Slide = forwardRef(function Slide({ slide, index, total, onOpenSummary, genreMix = [] }, ref) {
  const flower = slide.flower || 'daisy';
  const { ink, chart } = packetFor(flower);
  const isIntro = slide.kind === 'intro';
  const hero = slide.hero;
  const hasChart = !['intro', 'stat', 'book', 'verdict'].includes(slide.kind);
  const showChart = hasChart && (!hero || slide.chartWithHero);

  return (
    <div ref={ref} className="theme-light relative w-full h-full">
      <Packet className="w-full h-full">
        <div className="flex-1 min-h-0 flex flex-col px-5 pt-5 pb-3">
          <CardHead
            flower={flower}
            title={slide.eyebrow}
            Bloom={Bloom}
            right={<p className="font-display text-[12px] font-bold text-ink/55 shrink-0">{index + 1} of {total}</p>}
          />

          {hero && <Hero hero={hero} />}

          <div className="flex-1 overflow-y-auto min-h-0 flex flex-col pt-4">
            <div className="my-auto">
            {isIntro ? (
              <>
                <h2 className="text-[26px] leading-[1.1] mb-2.5 break-words">{slide.headline}</h2>
                <p className={`${body} mb-4`}>{slide.body}</p>
                {slide.id === 'intro' && genreMix.length > 0 && (
                  <div className="mb-4">
                    <p className="font-display text-[12px] font-bold mb-2" style={{ color: ink }}>What grew, by genre</p>
                    <div className="flex items-end justify-between gap-1">
                      {genreMix.map((g) => (
                        <div key={g.flower} className="flex-1 min-w-0 flex flex-col items-center text-center">
                          <Bloom id={g.flower} head size={Math.round(26 + 30 * g.share)} />
                          <p className="font-display text-[15px] font-bold leading-none mt-1.5" style={{ color: ink }}>{g.count}</p>
                          <p className="text-[11px] text-ink/70 leading-tight mt-0.5 break-words max-w-full">{g.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {slide.heroStats && (
                  <div className="grid grid-cols-2 gap-2">
                    {slide.heroStats.map((s) => (
                      <div key={s.label} className="rounded-xl bg-tint px-3 py-2 min-w-0">
                        <p className="font-display text-xl font-bold leading-none break-words" style={{ color: ink }}>{s.value}</p>
                        <p className="font-display text-[13px] font-semibold text-ink/70 mt-1 leading-snug">{s.label}</p>
                      </div>
                    ))}
                  </div>
                )}
                {slide.id === 'outro' && onOpenSummary && (
                  <button
                    onClick={onOpenSummary}
                    className="relative z-20 flex items-center justify-center gap-2 w-full rounded-full bg-ink text-card py-3 mt-2 font-display text-[15px] font-bold"
                  >
                    <Share2 className="w-4 h-4" /> See your summary
                  </button>
                )}
              </>
            ) : (
              <>
                {slide.kind === 'book' ? (
                  <>
                    <StatBlock slide={slide} color={ink} size="xl" />
                    <h2 className="text-[26px] leading-[1.1] mb-1 break-words">{slide.headline}</h2>
                    {slide.author && <p className="text-[15px] text-ink/65 mb-3">{slide.author}</p>}
                  </>
                ) : (
                  <>
                    {!hero && <StatBlock slide={slide} color={ink} size={hasChart ? 'lg' : 'xl'} />}
                    <h2 className={`${slide.stat ? 'text-[20px]' : hero ? 'text-[24px]' : 'text-[30px]'} leading-[1.12] mb-3.5 break-words`}>{slide.headline}</h2>
                  </>
                )}
                {showChart && (
                  <div className="mb-3.5">
                    <SlideChart slide={slide} color={chart} size="lg" />
                  </div>
                )}
                <p className={body}>{slide.body}</p>
              </>
            )}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-line flex items-center gap-2 text-ink">
            <Logo className="w-3.5 h-3.5 opacity-35 grayscale" />
            <span className="font-display text-[11px] font-medium text-ink/40">Petal &amp; Page</span>
          </div>
        </div>
      </Packet>
    </div>
  );
});

export default Slide;
