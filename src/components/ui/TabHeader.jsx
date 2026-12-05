import Bloom from '../ShelfAwareness/Bloom';

const rise = (i, step = 90) => ({ animationDelay: `${i * step}ms` });

/** Plants standing on soil, small to tall: the next book is always the next one to grow. */
function Seedlings() {
  const row = [['tulip', 40], ['daisy', 58], ['daffodil', 78], ['rose', 98], ['sunflower', 124]];
  return (
    <div className="absolute inset-x-0 bottom-[6px] flex items-end justify-center gap-2 sm:gap-4">
      {row.map(([id, size], i) => (
        <Bloom key={id} id={id} size={size} className="pp-rise shrink-0" style={rise(i)} />
      ))}
    </div>
  );
}

/** Pressed flowers, each taped to a card and labelled with one of your own words. */
function Pressed({ words }) {
  const fallback = ['petrichor', 'quixotic', 'ephemeral'];
  const labels = [...(words || []), ...fallback].slice(0, 3);
  const flowers = ['ranunculus', 'daffodil', 'cosmos'];
  const tilt = [-4, 2, -2];
  return (
    <div className="absolute inset-x-0 bottom-0 top-11 flex items-center justify-center gap-3 sm:gap-5 px-4">
      {labels.map((w, i) => (
        <div
          key={`${w}-${i}`}
          className="pp-rise relative bg-surface rounded-md px-2.5 pt-3 pb-1.5 min-w-0 flex flex-col items-center"
          style={{ transform: `rotate(${tilt[i]}deg)`, width: 92, boxShadow: '0 0 0 1px #E8DFB8, 0 6px 12px -8px rgba(31, 58, 46,0.4)', ...rise(i, 120) }}
        >
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-9 h-3 rounded-[2px] bg-petal/40" />
          <Bloom id={flowers[i]} head size={42} />
          <span className="font-serif text-[12px] leading-tight mt-1 truncate max-w-full text-ink">{w}</span>
        </div>
      ))}
    </div>
  );
}

/** A bed of the garden's tallest blooms, for the end of the year. */
function Harvest() {
  const row = [['poppy', 70], ['cosmos', 94], ['sunflower', 122], ['dahlia', 94], ['rose', 70]];
  return (
    <div className="absolute inset-x-0 bottom-[6px] flex items-end justify-center gap-1 sm:gap-3">
      {row.map(([id, size], i) => (
        <Bloom key={id} id={id} size={size} className="pp-rise shrink-0" style={rise(i)} />
      ))}
    </div>
  );
}

/** The butter scene every section opens with: a small garden vignette and one live stat. */
export function SceneBand({ scene, stat, words }) {
  return (
    <div className="theme-light relative bg-tint overflow-hidden h-[148px] sm:h-[168px]">
      {stat && (
        <span className="absolute top-3 left-4 z-10 rounded-full bg-surface/85 px-3 py-1 font-display text-[13px] font-bold text-fern">
          {stat}
        </span>
      )}
      {scene === 'seedlings' && <Seedlings />}
      {scene === 'pressed' && <Pressed words={words} />}
      {scene === 'harvest' && <Harvest />}
      {scene !== 'pressed' && <div className="absolute inset-x-0 bottom-0 h-[6px] bg-soil" />}
    </div>
  );
}

/** The shared header for Next and Words: scene, centered headline, one line of intro, then the controls. */
export default function TabHeader({ scene, stat, words, title, children, className = '' }) {
  return (
    <section className={`panel overflow-hidden ${className}`}>
      <SceneBand scene={scene} stat={stat} words={words} />
      <div className="p-6 sm:p-8">
        <h1 className="font-serif text-[28px] sm:text-[34px] leading-[1.08] mb-4 text-center">{title}</h1>
        <div className="max-w-xl mx-auto">{children}</div>
      </div>
    </section>
  );
}
