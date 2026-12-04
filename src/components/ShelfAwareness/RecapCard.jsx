import { forwardRef } from 'react';
import Logo from '../ui/Logo';
import Bloom from './Bloom';

// Shows a card's first full sentence rather than chopping mid-thought.
function firstSentence(text, maxLen = 120) {
  if (!text) return text;
  const match = text.match(/^.*?[.!?](\s|$)/);
  const sentence = (match ? match[0] : text).trim();
  if (sentence.length <= maxLen) return sentence;
  const cut = sentence.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 40 ? lastSpace : maxLen)}…`;
}

/**
 * The shareable card. A dark header holds the reader's genre garden (one
 * flower per top genre, sized by how many books), then the headline numbers,
 * then the most surprising finds. Height follows the content, so nothing is
 * ever cut off.
 */
const RecapCard = forwardRef(function RecapCard({ heroStats, genreMix = [], topInsights, scopeLabel }, ref) {
  return (
    <div ref={ref} className="w-full bg-card text-ink">
      <div className="bg-ink text-white px-5 pt-5 pb-4">
        <p className="font-display text-[13px] font-bold text-white/70 leading-tight">Year in Bloom</p>
        <h2 className="font-serif text-[34px] leading-[1.05] text-white mt-0.5 break-words">{scopeLabel}</h2>

        {genreMix.length > 0 && (
          <div className="mt-4 flex items-end justify-between gap-1">
            {genreMix.map((g) => (
              <div key={g.label} className="flex-1 min-w-0 flex flex-col items-center">
                <Bloom id={g.flower} size={Math.round(34 + g.share * 30)} head />
                <p className="mt-1.5 font-display text-[12px] font-bold text-white leading-none">{g.count}</p>
                <p className="font-display text-[10.5px] text-white/65 leading-tight mt-0.5 truncate max-w-full">{g.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-5 pt-4">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, heroStats.length)}, minmax(0, 1fr))` }}>
          {heroStats.map((s) => (
            <div key={s.label} className="rounded-xl bg-mint px-1.5 py-2.5 min-w-0 text-center">
              <p className="font-display text-[17px] font-bold leading-none text-fern break-words">{s.value}</p>
              <p className="font-display text-[10.5px] font-bold text-ink/65 mt-1.5 leading-tight">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col">
          {topInsights.map((s, i) => (
            <div key={s.id} className={`flex items-start gap-3 py-3 ${i ? 'border-t border-line' : ''}`}>
              <span className="w-11 h-11 rounded-xl bg-mint flex items-center justify-center shrink-0">
                <Bloom id={s.flower || 'daisy'} size={32} head />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[11.5px] font-bold leading-tight text-fern">{s.eyebrow}</p>
                <p className="font-display text-[16px] font-bold leading-snug mt-0.5 break-words">{s.headline}</p>
                {s.body && <p className="text-[12.5px] text-ink/75 leading-snug mt-1">{firstSentence(s.body)}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-1 px-5 py-3 bg-mint flex items-center gap-2">
        <Logo className="w-5 h-5" />
        <span className="font-display text-[13px] font-bold text-ink/80">Petal & Page</span>
        <span className="ml-auto text-[11.5px] text-ink/55">Grow yours from your Goodreads export</span>
      </div>
    </div>
  );
});

export default RecapCard;
