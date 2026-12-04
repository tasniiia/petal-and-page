import { forwardRef } from 'react';
import { Share2 } from 'lucide-react';
import Logo from '../ui/Logo';
import Bloom from './Bloom';
import Packet, { Arch, CardHead } from './Packet';
import SlideChart, { StatBlock } from './Visuals';
import Hero from './Heroes';
import { packetFor } from './tints';

const body = 'text-[15px] text-ink/85 leading-relaxed';

/** One card in the mobile story (and the image "Save this card" makes). */
const Slide = forwardRef(function Slide({ slide, index, total, onOpenSummary }, ref) {
  const flower = slide.flower || 'daisy';
  const { ink, chart } = packetFor(flower);
  const isIntro = slide.kind === 'intro';
  const hero = slide.hero;
  const hasChart = !['intro', 'stat', 'book', 'verdict'].includes(slide.kind);
  const showChart = hasChart && (!hero || slide.chartWithHero);

  return (
    <div ref={ref} className="relative w-full h-full">
      <Packet className="w-full h-full">
        <div className="flex-1 min-h-0 flex flex-col px-5 pt-5 pb-3">
          <CardHead
            flower={flower}
            title={slide.eyebrow}
            Bloom={Bloom}
            right={<p className="font-display text-[12px] font-bold text-ink/55 shrink-0">{index + 1} of {total}</p>}
          />

          {hero && <Hero hero={hero} />}

          {!hasChart && !hero && (
            <Arch className="mt-4 flex-1 min-h-[84px] px-3 pt-4">
              <Bloom id={flower} fill />
            </Arch>
          )}

          <div className={`${hasChart || hero ? 'flex-1 overflow-y-auto' : 'shrink-0'} min-h-0 flex flex-col pt-4`}>
            <div className={hasChart || hero ? 'my-auto' : ''}>
            {isIntro ? (
              <>
                <h2 className="text-[26px] leading-[1.1] mb-2.5 break-words">{slide.headline}</h2>
                <p className={`${body} mb-4`}>{slide.body}</p>
                {slide.heroStats && (
                  <div className="grid grid-cols-2 gap-2">
                    {slide.heroStats.map((s) => (
                      <div key={s.label} className="rounded-xl bg-mint px-3 py-2 min-w-0">
                        <p className="font-display text-xl font-bold leading-none break-words" style={{ color: ink }}>{s.value}</p>
                        <p className="font-display text-[13px] font-semibold text-ink/70 mt-1 leading-snug">{s.label}</p>
                      </div>
                    ))}
                  </div>
                )}
                {slide.id === 'outro' && onOpenSummary && (
                  <button
                    onClick={onOpenSummary}
                    className="relative z-10 flex items-center justify-center gap-2 w-full rounded-full bg-ink text-card py-3 mt-2 font-display text-[15px] font-bold"
                  >
                    <Share2 className="w-4 h-4" /> See your summary
                  </button>
                )}
              </>
            ) : (
              <>
                {slide.kind === 'book' ? (
                  <>
                    <h2 className="text-[26px] leading-[1.1] mb-1 break-words">{slide.headline}</h2>
                    {slide.author && <p className="text-[15px] text-ink/65 mb-3">{slide.author}</p>}
                  </>
                ) : (
                  <>
                    {!hero && <StatBlock slide={slide} color={ink} />}
                    <h2 className={`${slide.stat ? 'text-[20px]' : 'text-[24px]'} leading-[1.15] mb-3.5 break-words`}>{slide.headline}</h2>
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
            <Logo className="w-4 h-4" />
            <span className="font-display text-[12px] font-bold text-ink/70">Petal & Page</span>
          </div>
        </div>
      </Packet>
    </div>
  );
});

export default Slide;
