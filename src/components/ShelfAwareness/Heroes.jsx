import { useEffect, useState } from 'react';
import Bloom from './Bloom';
import { WORLD } from '../../lib/worldDots';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const delay = (i, step = 70, cap = 1200) => ({ animationDelay: `${Math.min(i * step, cap)}ms` });

/** Counts up from zero to `to` once, when it appears. */
export function useCount(to, ms = 1000) {
  const [v, setV] = useState(reduced() ? to : 0);
  useEffect(() => {
    if (reduced()) {
      setV(to);
      return undefined;
    }
    let raf;
    let t0;
    const tick = (t) => {
      t0 = t0 ?? t;
      const p = Math.min(1, (t - t0) / ms);
      setV(to * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return v;
}

/** "4.4★", "7", "1,204 pages": the number counts up, the rest stays put. */
export function CountText({ text }) {
  const m = /^(\d[\d,]*\.?\d*)(.*)$/.exec(String(text));
  const num = m ? parseFloat(m[1].replace(/,/g, '')) : 0;
  const decimals = m && m[1].includes('.') ? m[1].split('.')[1].length : 0;
  const v = useCount(num);
  if (!m) return text;
  const shown = decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString('en-US');
  return (
    <>
      {shown}
      {m[2]}
    </>
  );
}

function Band({ dark, children, className = '' }) {
  return (
    <div className={`-mx-5 px-5 ${dark ? 'bg-ink text-white' : 'bg-mint'} ${className}`}>{children}</div>
  );
}

/** A little garden: one plant per book, standing on soil, with the big number beside it. */
function Garden({ hero }) {
  const { plants, big, unit, dark } = hero;
  const n = plants.length;
  const base = n > 8 ? 50 : n > 5 ? 58 : 80;
  return (
    <Band dark={dark} className="pt-4">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[54px] font-bold leading-none tracking-tight">
          <CountText text={big} />
        </span>
        <span className="font-display text-[16px] font-bold opacity-80">{unit}</span>
      </div>
      <div className="flex items-end justify-center mt-2" style={{ height: n > 5 ? 104 : 136 }}>
        {plants.map((p, i) => (
          <Bloom
            key={i}
            id={p.flower}
            size={base + p.pct * (n > 5 ? 0.2 : 0.4)}
            className="pp-rise shrink-0"
            style={{ marginLeft: i ? (n > 8 ? -11 : n > 5 ? -6 : -4) : 0, ...delay(i, 90) }}
          />
        ))}
      </div>
      <div className="h-[6px] -mx-5 bg-soil" />
    </Band>
  );
}

/** Two flowers face to face: the bigger the number, the bigger the bloom. */
function Duo({ hero }) {
  const { left, right, ratio } = hero;
  const max = Math.max(left.num, right.num);
  const col = (side, i) => (
    <div className="flex-1 min-w-0 flex flex-col items-center text-center">
      <div className="flex items-end" style={{ height: 120 }}>
        <Bloom id={side.flower} head size={58 + 54 * (side.num / max)} className="pp-rise" style={delay(i * 4, 120)} />
      </div>
      <p className="font-display text-[34px] font-bold leading-none mt-2 text-fern">
        <CountText text={side.text || String(side.num)} />
      </p>
      <p className="font-display text-[12px] font-bold text-ink/70 mt-0.5">{side.unit}</p>
      <p className="font-display text-[13px] font-bold leading-snug mt-1 break-words max-w-full">{side.label}</p>
    </div>
  );
  return (
    <Band className="py-4">
      <div className="flex items-end gap-2">
        {col(left, 0)}
        {ratio && (
          <div className="shrink-0 self-center rounded-full bg-white px-2.5 py-1 font-display text-[13px] font-bold text-fern pp-rise" style={delay(6, 100)}>
            {ratio}
          </div>
        )}
        {col(right, 1)}
      </div>
    </Band>
  );
}

/** A strip of film: the share of your shelf that made it to the screen is the exposed part. */
function Reel({ hero }) {
  const { big, unit, pct, film, tv } = hero;
  const holes = 'repeating-linear-gradient(90deg, rgba(255,255,255,0.55) 0 7px, transparent 7px 15px)';
  return (
    <Band className="py-4">
      <div className="flex items-baseline gap-2 mb-3">
        <span className="font-display text-[54px] font-bold leading-none tracking-tight text-fern">
          <CountText text={String(big)} />
        </span>
        <span className="font-display text-[16px] font-bold text-ink/75">{unit}</span>
      </div>
      <div className="rounded-md bg-ink overflow-hidden">
        <div className="h-[7px] mx-1 mt-1 rounded-[1px]" style={{ backgroundImage: holes, backgroundSize: '15px 100%' }} />
        <div className="flex h-9 mx-1 my-1 rounded-[3px] overflow-hidden bg-white/10">
          <div className="h-full flex items-center px-2.5 font-display text-[13px] font-bold text-white" style={{ width: `${Math.max(14, pct)}%`, background: '#3F7D58' }}>
            {pct}%
          </div>
        </div>
        <div className="h-[7px] mx-1 mb-1 rounded-[1px]" style={{ backgroundImage: holes, backgroundSize: '15px 100%' }} />
      </div>
      <p className="font-display text-[13px] font-semibold text-ink/70 mt-2">
        {film > 0 && `${film} on film`}
        {film > 0 && tv > 0 && ' \u00b7 '}
        {tv > 0 && `${tv} on TV`}
      </p>
    </Band>
  );
}

/** Your whole shelf as dots, with the ones that count filled in. */
function Dots({ hero }) {
  const { total, filled, big, unit } = hero;
  return (
    <Band className="py-4">
      <div className="flex items-baseline gap-2 mb-3">
        <span className="font-display text-[54px] font-bold leading-none tracking-tight text-fern">
          <CountText text={String(big)} />
        </span>
        <span className="font-display text-[16px] font-bold text-ink/75">{unit}</span>
      </div>
      <div className="flex flex-wrap gap-[5px]">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className="pp-rise w-[10px] h-[10px] rounded-full"
            style={{ backgroundColor: i < filled ? '#3F7D58' : '#C4D4CA', ...delay(i, 14, 900) }}
          />
        ))}
      </div>
    </Band>
  );
}


/** One huge number and the name that earned it. */
function Name({ hero }) {
  return (
    <Band className="py-4">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[64px] font-bold leading-none tracking-tight text-fern">
          <CountText text={hero.big} />
        </span>
        <span className="font-display text-[16px] font-bold text-ink/75">{hero.unit}</span>
      </div>
      <p className="font-display text-[26px] font-bold leading-[1.1] mt-2 break-words pp-rise" style={{ animationDelay: '500ms' }}>
        {hero.name}
      </p>
      {hero.runnersUp && <p className="text-[13px] text-ink/70 mt-1.5 leading-snug">{hero.runnersUp}</p>}
    </Band>
  );
}

/** One bar divided up: each share grows out from the left. */
function Split({ hero }) {
  const colors = ['#2F6247', '#5E9A74', '#B7CFBE'];
  return (
    <Band className="py-4">
      <div className="flex h-9 rounded-full overflow-hidden bg-white/60">
        {hero.rows.map((r, i) => (
          <div key={r.label} className="pp-slide h-full" style={{ width: `${r.pct}%`, backgroundColor: colors[i % 3], animationDelay: `${i * 150}ms` }} />
        ))}
      </div>
      <div className="flex gap-4 mt-3">
        {hero.rows.map((r, i) => (
          <div key={r.label} className="min-w-0">
            <p className="font-display text-[32px] font-bold leading-none" style={{ color: i === 0 ? '#2F6247' : '#23403A' }}>
              <CountText text={`${r.pct}%`} />
            </p>
            <p className="font-display text-[13px] font-bold text-ink/75 mt-1 flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: colors[i % 3] }} />
              {r.label}
            </p>
          </div>
        ))}
      </div>
    </Band>
  );
}

/** A plank that tips toward the heavier side, with a flower on each end. */
function Seesaw({ hero }) {
  const { left, right, tilt } = hero;
  const end = (side, x) => (
    <div className="absolute flex flex-col items-center" style={{ left: x, bottom: 6, transform: 'translateX(-50%)' }}>
      <Bloom id={side.flower} head size={side.size} />
    </div>
  );
  return (
    <Band className="pt-4 pb-3">
      <div className="relative mx-auto" style={{ height: 128, maxWidth: 320 }}>
        <div className="absolute left-1/2 bottom-0 -translate-x-1/2" style={{ width: 0, height: 0, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderBottom: '26px solid #4A3F36' }} />
        <div className="absolute inset-x-0 pp-tilt" style={{ bottom: 24, height: 80, '--tilt': `${tilt}deg`, transform: `rotate(${tilt}deg)`, transformOrigin: '50% 100%' }}>
          <div className="absolute inset-x-0 bottom-0 h-[6px] rounded-full bg-soil" />
          {end(left, '12%')}
          {end(right, '88%')}
        </div>
      </div>
      <div className="flex justify-between gap-3 mt-3">
        {[left, right].map((s, i) => (
          <div key={i} className={`min-w-0 flex-1 ${i ? 'text-right' : ''}`}>
            <p className="font-display text-[26px] font-bold leading-none text-fern">
              <CountText text={s.value} />
            </p>
            <p className="font-display text-[13px] font-bold text-ink/75 mt-1 leading-snug break-words">{s.label}</p>
          </div>
        ))}
      </div>
    </Band>
  );
}

const MAP_W = 340;
const PITCH = MAP_W / WORLD.cols;
const MAP_H = Math.round(WORLD.rows * PITCH);
const mapX = (lon) => ((lon - WORLD.lon0) / WORLD.step) * PITCH + PITCH / 2;
const mapY = (lat) => ((WORLD.lat0 - lat) / WORLD.step) * PITCH + PITCH / 2;

/** The world as a dot map, with a flower pinned on each country your authors come from. */
function WorldMap({ hero }) {
  const pins = [...hero.pins].sort((a, b) => b.count - a.count);
  const max = pins[0]?.count || 1;
  return (
    <Band className="pt-4 pb-3">
      <div className="flex items-baseline gap-2 mb-1">
        <span className="font-display text-[54px] font-bold leading-none tracking-tight text-fern">
          <CountText text={hero.big} />
        </span>
        <span className="font-display text-[16px] font-bold text-ink/75">{hero.unit}</span>
      </div>
      <div className="relative mx-auto" style={{ width: MAP_W, maxWidth: '100%', aspectRatio: `${MAP_W} / ${MAP_H}` }}>
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 w-full h-full" aria-hidden="true">
          {WORLD.runs.map(([r, a, b]) => (
            <line
              key={`${r}-${a}`}
              x1={a * PITCH + PITCH / 2}
              x2={b * PITCH + PITCH / 2}
              y1={r * PITCH + PITCH / 2}
              y2={r * PITCH + PITCH / 2}
              stroke="#8FB59C"
              strokeWidth={PITCH * 0.7}
              strokeLinecap="round"
              strokeDasharray={`0 ${PITCH}`}
            />
          ))}
        </svg>
        {pins.map((p, i) => {
          const size = 24 + 16 * (p.count / max);
          return (
            <span
              key={p.label}
              className="absolute pp-rise"
              style={{
                left: `${(mapX(p.lon) / MAP_W) * 100}%`,
                top: `${(mapY(p.lat) / MAP_H) * 100}%`,
                width: size,
                height: size,
                marginLeft: -size / 2,
                marginTop: -size / 2,
                animationDelay: `${300 + i * 130}ms`,
              }}
              title={p.label}
            >
              <Bloom id={p.flower} head fill />
            </span>
          );
        })}
      </div>
    </Band>
  );
}

/** The author's books, tied up as a bouquet. One flower per book, fanned from a ribbon. */
function Bouquet({ hero }) {
  const items = hero.items.slice(0, 12);
  const n = items.length;
  const W = 300;
  const H = 168;
  const cx = W / 2;
  const by = H - 14;
  const spread = Math.min(64, 18 + n * 8);
  const pts = items.map((it, i) => {
    const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const a = (t * spread * Math.PI) / 180;
    const r = 98 - (i % 2) * 20 - Math.abs(t) * 12;
    return { it, x: cx + Math.sin(a) * r, y: by - Math.cos(a) * r };
  });
  const head = n > 8 ? 52 : 64;
  return (
    <Band className="pt-4 pb-3">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[64px] font-bold leading-none tracking-tight text-fern">
          <CountText text={hero.big} />
        </span>
        <span className="font-display text-[16px] font-bold text-ink/75">{hero.unit}</span>
      </div>
      <div className="relative mx-auto mt-1" style={{ width: W, maxWidth: '100%', aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full" aria-hidden="true">
          {pts.map((p, i) => (
            <path
              key={i}
              d={`M ${cx} ${by} Q ${(cx + p.x) / 2} ${by - 26} ${p.x} ${p.y}`}
              fill="none"
              stroke="#4A8A5C"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="pp-grow"
              style={{ animationDelay: `${i * 70}ms`, transformOrigin: `${cx}px ${by}px` }}
            />
          ))}
        </svg>
        {pts.map((p, i) => (
          <span
            key={i}
            className="absolute pp-rise"
            style={{
              left: `${(p.x / W) * 100}%`,
              top: `${(p.y / H) * 100}%`,
              width: `${(head / W) * 100}%`,
              aspectRatio: '1 / 1',
              transform: 'translate(-50%, -50%)',
              animationDelay: `${350 + i * 70}ms`,
            }}
          >
            <Bloom id={p.it.flower} head fill />
          </span>
        ))}
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-0 rounded-full bg-ink px-3.5 py-1 font-display text-[13px] font-bold text-white whitespace-nowrap max-w-full overflow-hidden text-ellipsis pp-rise"
          style={{ animationDelay: '600ms' }}
        >
          {hero.name}
        </div>
      </div>
      {hero.runnersUp && <p className="text-[13px] text-ink/70 mt-2 leading-snug">{hero.runnersUp}</p>}
    </Band>
  );
}

export default function Hero({ hero }) {
  if (hero.type === 'garden') return <Garden hero={hero} />;
  if (hero.type === 'duo') return <Duo hero={hero} />;
  if (hero.type === 'dots') return <Dots hero={hero} />;
  if (hero.type === 'reel') return <Reel hero={hero} />;
  if (hero.type === 'map') return <WorldMap hero={hero} />;
  if (hero.type === 'bouquet') return <Bouquet hero={hero} />;
  if (hero.type === 'split') return <Split hero={hero} />;
  if (hero.type === 'seesaw') return <Seesaw hero={hero} />;
  return null;
}
