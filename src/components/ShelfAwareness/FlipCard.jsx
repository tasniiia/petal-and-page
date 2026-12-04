import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import Bloom from './Bloom';
import Packet, { Arch, CardHead } from './Packet';
import SlideChart, { StatBlock } from './Visuals';
import Hero from './Heroes';
import { packetFor } from './tints';

// Fixed height so every card in the grid lines up. The back face scrolls
// as a safety net, so even unusually long copy is reachable, never cut off.
const CARD_HEIGHT = 'h-[31rem]';

export default function FlipCard({ slide }) {
  const [flipped, setFlipped] = useState(false);
  const flower = slide.flower || 'daisy';
  const { ink, chart } = packetFor(flower);

  const hasHiddenAnswer = slide.kind === 'book' || slide.id === 'devotedFan';
  const hasChart = !['stat', 'book', 'verdict', 'intro'].includes(slide.kind);

  return (
    <div
      className={`relative ${CARD_HEIGHT} [perspective:1400px] cursor-pointer`}
      onClick={() => setFlipped((f) => !f)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      aria-label={`${slide.eyebrow}. Press to turn the card over.`}
    >
      <div
        className="relative w-full h-full transition-transform duration-500 ease-out [transform-style:preserve-3d]"
        style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
      >
        {/* FRONT: the headline */}
        <Packet className="absolute inset-0 [backface-visibility:hidden] rounded-2xl">
          <div className="flex-1 min-h-0 flex flex-col p-5">
            <CardHead flower={flower} title={slide.eyebrow} Bloom={Bloom} />
            {slide.hero ? (
              <div className="mt-4 flex-1 min-h-0 flex flex-col justify-center">
                <Hero hero={slide.hero} />
              </div>
            ) : (
              <Arch className="mt-4 flex-1 min-h-0 px-4 pt-5 mx-auto w-full">
                <Bloom id={flower} fill />
              </Arch>
            )}
            <div className="shrink-0 pt-4">
              {hasHiddenAnswer ? (
                <>
                  <h3 className="font-serif text-[22px] leading-tight">{slide.kind === 'book' ? 'The longest wait' : 'Your devoted fan'}</h3>
                  <p className="text-[14px] mt-1 text-ink/75 leading-snug">{slide.kind === 'book' ? 'Turn over to find out which book.' : 'Turn over to find out who.'}</p>
                </>
              ) : (
                <>
                  {!slide.hero && <StatBlock slide={slide} color={ink} size="sm" />}
                  <h3 className="font-serif text-[21px] leading-snug break-words">{slide.headline}</h3>
                  {slide.author && <p className="text-[14px] mt-1 text-ink/70">{slide.author}</p>}
                </>
              )}
            </div>
            <div className="pt-3 mt-3 border-t border-line flex items-center justify-center gap-1.5 font-display text-[12px] font-bold text-ink/60">
              <RotateCw className="w-3.5 h-3.5" /> Turn over
            </div>
          </div>
        </Packet>

        {/* BACK: the chart and the explanation */}
        <Packet className="absolute inset-0 [backface-visibility:hidden] rounded-2xl" style={{ transform: 'rotateY(180deg)' }}>
          <div className="flex-1 min-h-0 flex flex-col p-5">
            <CardHead flower={flower} title={slide.eyebrow} Bloom={Bloom} />
            <div className="flex-1 min-h-0 overflow-y-auto pt-4 flex flex-col justify-center">
              {hasChart && (
                <div className="mb-4">
                  <SlideChart slide={slide} color={chart} size="sm" />
                </div>
              )}
              {hasHiddenAnswer && (
                <div className="mb-3">
                  <p className="font-display text-lg font-bold leading-snug break-words">{slide.headline}</p>
                  {slide.author && <p className="text-[14px] text-ink/70 mt-0.5">{slide.author}</p>}
                </div>
              )}
              <p className="text-[14px] text-ink/90 leading-relaxed">{slide.body}</p>
            </div>
            <div className="pt-3 mt-3 border-t border-line flex justify-center">
              <RotateCw className="w-4 h-4 text-ink/40" />
            </div>
          </div>
        </Packet>
      </div>
    </div>
  );
}
