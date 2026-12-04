import { forwardRef } from 'react';
import Logo from '../ui/Logo';
import Bloom from './Bloom';
import Packet, { Arch } from './Packet';
import { packetFor } from './tints';

// Shows a card's first full sentence rather than chopping mid-thought. Only
// when even that sentence is very long does it fall back to a word boundary.
function firstSentence(text, maxLen = 150) {
  if (!text) return text;
  const match = text.match(/^.*?[.!?](\s|$)/);
  const sentence = (match ? match[0] : text).trim();
  if (sentence.length <= maxLen) return sentence;
  const cut = sentence.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 40 ? lastSpace : maxLen)}…`;
}

/**
 * The shareable packet: the headline numbers on top, then the most surprising
 * finds, each tagged with its own flower.
 */
const RecapCard = forwardRef(function RecapCard({ heroStats, topInsights, scopeLabel }, ref) {
  const { ink } = packetFor();
  return (
    <div ref={ref} className="relative w-full aspect-[9/16]">
      <Packet className="w-full h-full">
        <div className="flex-1 min-h-0 flex flex-col px-5 pt-5 pb-3">
          <div className="flex items-end gap-3 pb-3 border-b border-line">
            <Arch className="w-[56px] h-[64px] shrink-0 px-1 pt-2">
              <Bloom id={topInsights[0]?.flower || 'sunflower'} fill />
            </Arch>
            <div className="min-w-0 pb-0.5">
              <p className="font-display text-[13px] font-bold leading-tight" style={{ color: ink }}>Year in Bloom</p>
              <h2 className="text-[24px] leading-[1.1] break-words">{scopeLabel}</h2>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {heroStats.map((s) => (
              <div key={s.label} className="rounded-xl bg-mint px-3 py-2 min-w-0">
                <p className="font-display text-[19px] font-bold leading-none break-words" style={{ color: ink }}>{s.value}</p>
                <p className="font-display text-[12px] font-bold text-ink/70 mt-1 leading-snug">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex-1 min-h-0 flex flex-col justify-around gap-2 overflow-hidden">
            {topInsights.map((s, i) => (
              <div key={s.id} className={`flex items-start gap-2.5 ${i ? 'border-t border-line pt-2.5' : ''}`}>
                <span className="w-9 h-9 rounded-lg bg-mint flex items-center justify-center shrink-0">
                  <Bloom id={s.flower || 'daisy'} size={26} head />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[12px] font-bold leading-tight mb-0.5" style={{ color: ink }}>{s.eyebrow}</p>
                  <p className="font-display text-[14px] font-bold leading-snug mb-0.5 break-words">{s.headline}</p>
                  {s.body && <p className="text-[12px] text-ink/80 leading-snug">{firstSentence(s.body)}</p>}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2.5 mt-2 border-t border-line flex items-center gap-2 text-ink">
            <Logo className="w-4 h-4" />
            <span className="font-display text-[12px] font-bold text-ink/75">Petal & Page</span>
          </div>
        </div>
      </Packet>
    </div>
  );
});

export default RecapCard;
