import { forwardRef } from 'react';
import Logo from '../ui/Logo';
import { spineFor } from './spines';

// Shows a card's first full sentence rather than chopping mid-thought. Only
// when even that sentence is very long does it fall back to a word boundary.
function firstSentence(text, maxLen = 150) {
  if (!text) return text;
  const match = text.match(/^.*?[.!?](\s|$)/);
  const sentence = (match ? match[0] : text).trim();
  if (sentence.length <= maxLen) return sentence;
  const cut = sentence.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 40 ? lastSpace : maxLen)}\u2026`;
}

/**
 * A single shareable catalog card: the stats typed as index entries with
 * dotted leaders, then the most notable insights. A highlight reel rather
 * than the full deck.
 */
const RecapCard = forwardRef(function RecapCard({ heroStats, topInsights, scopeLabel }, ref) {
  return (
    <div ref={ref} className="relative w-full aspect-[9/16] bg-card overflow-hidden flex flex-col px-6 pt-6 pb-1">
      <div className="card-title flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[13px] font-bold text-ink/65 leading-tight">Year in Bloom</p>
          <h2 className="text-[24px] leading-[1.1] break-words">{scopeLabel}</h2>
        </div>
        <span className="stamped text-[13px] shrink-0 text-poppy">Checked in</span>
      </div>

      <ul className="mt-4 space-y-1.5">
        {heroStats.map((s, i) => (
          <li key={s.label} className="flex items-baseline gap-2 text-[14px] leading-snug">
            <span className="shrink-0 font-bold">{s.label}</span>
            <span className="flex-1 border-b-2 border-dotted border-ink/40 translate-y-[-3px]" aria-hidden="true" />
            <span className="shrink-0 font-display text-[17px] font-bold" style={{ color: spineFor(i).hex }}>{s.value}</span>
          </li>
        ))}
      </ul>

      <div className="flex-1 space-y-3 min-h-0 mt-5">
        {topInsights.map((s) => (
          <div key={s.id} className="border-t-2 border-ink/70 pt-2">
            <p className="font-display text-[12px] font-bold text-ink/65 leading-tight mb-0.5">{s.eyebrow}</p>
            <p className="font-display text-[15px] font-bold leading-snug mb-1 break-words">{s.headline}</p>
            {s.body && <p className="text-[12px] text-ink/80 leading-snug">{firstSentence(s.body)}</p>}
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-line flex items-center gap-2 text-ink">
        <Logo className="w-5 h-5" />
        <span className="font-display text-[13px] font-bold text-ink/75">
          Petal & Page
        </span>
      </div>
    </div>
  );
});

export default RecapCard;
