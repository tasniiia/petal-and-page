import { forwardRef, useMemo } from 'react';
import Logo from '../ui/Logo';
import Bloom from './Bloom';
import { Bunch } from '../../garden/Bouquets';
import { useFlowerArt } from '../../garden/FlowerDefs';

const MAX_BLOOMS = 11;

/** One bloom per book (up to 11), shared out by genre so the bouquet looks like the reading year. */
function bouquetBooks(genreMix) {
  const total = genreMix.reduce((n, g) => n + g.count, 0);
  const blooms = Math.min(MAX_BLOOMS, total);
  if (!blooms) return [];
  const quota = genreMix.map((g) => Math.max(1, Math.round((g.count / total) * blooms)));
  while (quota.reduce((n, q) => n + q, 0) > blooms) {
    quota[quota.indexOf(Math.max(...quota))] -= 1;
  }
  // interleave so neighbours in the bunch are different flowers
  const list = [];
  quota.forEach((q, gi) => {
    for (let i = 0; i < q; i++) list.push({ gi, at: (i + 0.5) / q });
  });
  list.sort((x, y) => x.at - y.at || x.gi - y.gi);
  return list.map(({ gi }, i) => ({ title: `${genreMix[gi].label} ${i}`, author: '', myRating: 4, genre: genreMix[gi].label }));
}

/**
 * The shareable card, cut to the same 9:16 shape as the Year in Bloom slides. Top to bottom: the
 * bouquet of your top genres with a key, the headline numbers, the best finds as one-liners, a
 * small footer. The middle stretches to fill, so spacing stays even whatever the data.
 */
const RecapCard = forwardRef(function RecapCard({ heroStats, genreMix = [], topInsights, scopeLabel }, ref) {
  const art = useFlowerArt()?.ART;
  const books = useMemo(() => bouquetBooks(genreMix), [genreMix]);
  const choices = useMemo(() => Object.fromEntries(genreMix.map((g) => [g.label, g.flower])), [genreMix]);
  return (
    <div ref={ref} className="theme-light w-full h-full bg-card text-ink flex flex-col">
      <div className="px-5 pt-5 pb-3 shrink-0" style={{ background: '#F3EEE3' }}>
        <p className="font-display text-[13px] font-bold text-ink/65 leading-tight">Year in Bloom</p>
        <h2 className="font-serif text-[30px] leading-[1.05] text-ink mt-0.5 break-words">{scopeLabel}</h2>

        {genreMix.length > 0 && (
          <div className="mt-2 flex items-center gap-3">
            <div className="w-[46%] shrink-0">
              {art && (
                <svg viewBox="0 0 200 262" className="block w-full h-auto" aria-hidden="true">
                  <g transform="translate(100 132) scale(1.1) translate(-100 -132)">
                    <Bunch plain art={art} books={books} genreOf={(b) => b.genre} choices={choices} picked={null} onPick={() => {}} k={scopeLabel} />
                  </g>
                </svg>
              )}
            </div>
            <ul className="flex-1 min-w-0 flex flex-col gap-2">
              {genreMix.map((g) => (
                <li key={g.label} className="flex items-center gap-2 min-w-0">
                  <Bloom id={g.flower} size={28} head className="shrink-0" />
                  <div className="min-w-0">
                    <p className="font-display text-[13px] font-bold leading-tight break-words">{g.label}</p>
                    <p className="text-[11.5px] text-ink/65 leading-tight">{g.count} {g.count === 1 ? 'book' : 'books'}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="px-5 pt-4 shrink-0">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, heroStats.length)}, minmax(0, 1fr))` }}>
          {heroStats.map((s) => (
            <div key={s.label} className="rounded-xl bg-tint px-1 py-3 min-w-0 text-center">
              <p className="font-serif text-[24px] leading-none text-fern break-words">{s.value}</p>
              <p className="font-display text-[10.5px] font-bold text-ink/65 mt-1.5 leading-tight">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 flex-1 min-h-0 flex flex-col justify-evenly overflow-hidden">
        {topInsights.map((s) => (
          <div key={s.id} className="flex items-center gap-3 min-h-0">
            <span className="w-11 h-11 rounded-xl bg-tint flex items-center justify-center shrink-0">
              <Bloom id={s.flower || 'daisy'} size={32} head />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[11.5px] font-bold leading-tight text-fern">{s.eyebrow}</p>
              <p className="font-display text-[15px] font-bold leading-snug mt-0.5 line-clamp-2">{s.headline}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="px-5 py-3 bg-tint flex items-center gap-2 shrink-0">
        <Logo className="w-5 h-5" />
        <span className="font-display text-[13px] font-bold text-ink/80 whitespace-nowrap">Petal &amp; Page</span>
        <span className="ml-auto text-[11.5px] text-ink/55 text-right leading-tight">Made from a Goodreads export</span>
      </div>
    </div>
  );
});

export default RecapCard;
