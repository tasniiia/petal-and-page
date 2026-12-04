import { useState } from 'react';
import { SPECIES } from './flowerArt.meta';
import { FlowerIcon } from './FlowerDefs';
import { GENRES, saveFlowerChoices } from '../lib/genres';

export default function FlowerSettings({ choices, onChange }) {
  const [open, setOpen] = useState(null);

  function pick(genreId, flower) {
    // No repeats: if another genre already has this flower, the two swap.
    const next = { ...choices };
    const other = Object.keys(next).find((g) => next[g] === flower);
    if (other) next[other] = choices[genreId];
    next[genreId] = flower;
    saveFlowerChoices(next);
    onChange(next);
    setOpen(null);
  }

  return (
    <div>
      <p className="text-[14px] text-ink/70 mb-3 leading-snug">Pick a genre, then pick the flower it should grow. Every genre keeps its own flower: if another genre has the one you pick, the two swap.</p>
      <ul className="space-y-2">
        {GENRES.map((g) => (
          <li key={g.id} className="rounded-xl border border-line bg-white">
            <button
              onClick={() => setOpen(open === g.id ? null : g.id)}
              aria-expanded={open === g.id}
              className="w-full flex items-center gap-3 p-2 text-left"
            >
              <FlowerIcon id={choices[g.id]} size={40} className="shrink-0 bg-mint rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block font-display font-semibold text-[15px] leading-tight">{g.label}</span>
                <span className="block text-[13px] text-ink/65 leading-tight">{SPECIES.find((s) => s.id === choices[g.id])?.name}</span>
              </span>
              <span className="text-[13px] font-display font-semibold text-moss pr-2">{open === g.id ? 'Close' : 'Change'}</span>
            </button>
            {open === g.id && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-2 pt-0 max-h-[60vh] overflow-y-auto">
                {SPECIES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => pick(g.id, s.id)}
                    aria-pressed={choices[g.id] === s.id}
                    className={`flex flex-col items-center gap-1 rounded-lg p-1.5 border text-center ${
                      choices[g.id] === s.id ? 'border-moss bg-mint' : 'border-line hover:border-ink/40'
                    }`}
                  >
                    <FlowerIcon id={s.id} size={52} />
                    <span className="text-[12px] leading-tight font-display font-semibold break-words w-full">{s.name}</span>
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
