import { useState } from 'react';
import { SPECIES } from './flowerArt.meta';
import { FlowerIcon } from './FlowerDefs';
import { GENRES, saveFlowerChoices } from '../lib/genres';

export default function FlowerSettings({ choices, onChange }) {
  const [active, setActive] = useState(GENRES[0]?.id);
  const activeGenre = GENRES.find((g) => g.id === active) || GENRES[0];

  function pick(genreId, flower) {
    // No repeats: if another genre already has this flower, the two swap.
    const next = { ...choices };
    const other = Object.keys(next).find((g) => next[g] === flower);
    if (other) next[other] = choices[genreId];
    next[genreId] = flower;
    saveFlowerChoices(next);
    onChange(next);
  }

  return (
    <div>
      <p className="text-[14px] text-ink/70 mb-4 leading-snug max-w-xl">
        Choose a genre, then the flower it should grow. Each genre keeps its own flower, so if you pick one that's taken, the two swap.
      </p>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        <ul className="grid grid-cols-2 gap-2" aria-label="Genres">
          {GENRES.map((g) => {
            const on = g.id === activeGenre.id;
            return (
              <li key={g.id}>
                <button
                  onClick={() => setActive(g.id)}
                  aria-pressed={on}
                  className={`w-full flex items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                    on ? 'border-moss bg-tint' : 'border-line bg-surface hover:border-ink/40'
                  }`}
                >
                  <FlowerIcon id={choices[g.id]} size={36} className="shrink-0 bg-tint rounded-lg" />
                  <span className="min-w-0">
                    <span className="block font-display font-semibold text-[14px] leading-tight break-words">{g.label}</span>
                    <span className="block text-[12px] text-ink/60 leading-tight truncate">{SPECIES.find((x) => x.id === choices[g.id])?.name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="rounded-2xl border border-line bg-surface p-3 lg:sticky lg:top-4">
          <p className="font-display font-semibold text-[14px] mb-2.5">
            Flower for <span className="text-fern">{activeGenre.label}</span>
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {SPECIES.map((sp) => {
              const on = choices[activeGenre.id] === sp.id;
              return (
                <button
                  key={sp.id}
                  onClick={() => pick(activeGenre.id, sp.id)}
                  aria-pressed={on}
                  className={`flex flex-col items-center gap-1 rounded-lg p-1.5 border text-center transition-colors ${
                    on ? 'border-moss bg-tint' : 'border-line hover:border-ink/40'
                  }`}
                >
                  <FlowerIcon id={sp.id} size={48} />
                  <span className="text-[11.5px] leading-tight font-display font-semibold break-words w-full">{sp.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
