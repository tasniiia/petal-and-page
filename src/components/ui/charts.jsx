// Garden chart primitives for the Year in Bloom cards. Dependency-free SVG/HTML.
//
// Rules: labels wrap instead of truncating, nothing under 12px, and every
// chart takes its colour from the card's flower (`color`, a hex).
import Bloom from '../ShelfAwareness/Bloom';

const SOIL = '#4A3F36';
const TRACK = 'rgba(35,64,58,0.10)';
const INK = '#23403A';

/** Ring chart for 2-4 category breakdowns. `segments`: [{ label, value }] */
export function Donut({ segments, size = 96, strokeWidth = 16, centerLabel, color = '#3F7D58' }) {
  const shades = [color, SOIL, '#9AA89F', '#C9D3CC'];
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let acc = 0;
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-hidden="true">
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={TRACK} strokeWidth={strokeWidth} />
          {segments.map((seg, i) => {
            const dash = Math.max((seg.value / total) * circumference, seg.value > 0 ? 1 : 0);
            const el = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={shades[i % shades.length]}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-acc}
              />
            );
            acc += dash;
            return el;
          })}
        </g>
        {centerLabel && (
          <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central" fontSize={Math.round(size * 0.19)} fontWeight="700" fontFamily="Albert Sans, system-ui, sans-serif" fill={INK}>
            {centerLabel}
          </text>
        )}
      </svg>
      <ul className="space-y-1.5 min-w-0 flex-1">
        {segments.map((seg, i) => (
          <li key={i} className="flex items-start gap-2 text-[13px] leading-snug text-ink/80">
            <span className="w-3 h-3 rounded-full shrink-0 mt-[3px]" style={{ backgroundColor: shades[i % shades.length] }} />
            <span className="min-w-0 break-words">
              {seg.label}: <span className="font-display font-bold text-ink">{seg.value}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A row of stems, each topped with a bud, standing in soil. The tallest is
 * drawn in full colour, the rest softer. `buckets`: [{ label, count }]
 */
export function Histogram({ buckets, height = 80, color = '#3F7D58', showCounts, flower }) {
  const max = Math.max(...buckets.map((b) => b.count), 1);
  const show = showCounts ?? buckets.length <= 8;
  const dense = buckets.length > 8;
  const head = dense ? 9 : 13;
  return (
    <div>
      <div className="flex items-end gap-1" style={{ height: height + head + (show ? 18 : 4) }}>
        {buckets.map((b, i) => {
          const peak = b.count === max && b.count > 0;
          const h = b.count > 0 ? Math.max((b.count / max) * height, 6) : 3;
          return (
            <div key={b.label} className="flex-1 flex flex-col items-center justify-end min-w-0">
              {show && (
                <span className="text-xs font-display font-bold leading-none mb-1" style={{ color: peak ? color : `${INK}99` }}>
                  {b.count || ''}
                </span>
              )}
              {b.count > 0 && flower && (
                <Bloom id={flower} head size={Math.round(16 + 20 * (b.count / max))} className="pp-rise block" style={{ animationDelay: `${i * 90 + 350}ms` }} />
              )}
              {b.count > 0 && !flower && (
                <span
                  className="rounded-full block pp-rise"
                  style={{ width: head, height: head, backgroundColor: color, opacity: peak ? 1 : 0.55, animationDelay: `${i * 60 + 300}ms` }}
                />
              )}
              <span className="block rounded-full pp-grow" style={{ width: 3, height: h, backgroundColor: '#4A8A5C', opacity: b.count > 0 ? 0.9 : 0.25, animationDelay: `${i * 60}ms` }} />
            </div>
          );
        })}
      </div>
      <div className="h-[3px] rounded-full" style={{ backgroundColor: SOIL }} />
      <div className="flex gap-1 mt-1.5">
        {buckets.map((b) => (
          <span key={b.label} className="flex-1 text-center text-xs font-display font-semibold text-ink/65 min-w-0 leading-tight">
            {dense ? String(b.label).slice(0, 1) : b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Horizontal ranked rows. `items`: [{ label, count, pct, flower? }]
 * A row with a `flower` gets that flower beside its name.
 */
export function RankedBars({ items, color = '#3F7D58' }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2.5">
          {items.some((i) => i.flower) && (
            <span className="w-7 shrink-0 flex justify-center">{item.flower && <Bloom id={item.flower} size={30} head />}</span>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-baseline gap-3 text-[14px] leading-snug mb-1">
              <span className="min-w-0 break-words font-medium text-ink">{item.label}</span>
              <span className="font-display font-bold text-ink shrink-0">{item.count}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: TRACK }}>
              <div className="h-full rounded-full" style={{ width: `${Math.max(item.pct, 3)}%`, backgroundColor: color }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Side-by-side columns for comparisons, rising from a soil line.
 * `items`: [{ label, value (shown), sub?, pct (0-100, column height) }]
 */
export function Plants({ items, color = '#3F7D58', compact }) {
  const max = compact ? 80 : 120;
  return (
    <div className="flex items-start justify-around gap-3">
      {items.map((it, i) => (
        <div key={i} className="flex-1 min-w-0 flex flex-col items-center text-center">
          <p className="font-display text-[22px] font-bold leading-none mb-2" style={{ color: '#2F6247' }}>{it.value}</p>
          <div className="flex items-end w-full justify-center" style={{ height: max }}>
            <div className="w-full max-w-[64px] rounded-spine" style={{ height: 14 + (max - 14) * Math.max(0, Math.min(100, it.pct)) / 100, backgroundColor: color, opacity: i === 0 ? 1 : 0.6 }} />
          </div>
          <div className="w-full h-[3px] rounded-full" style={{ backgroundColor: SOIL }} />
          <p className="font-display text-[13px] font-bold leading-snug mt-2 text-ink">{it.label}</p>
          {it.sub && <p className="text-[12px] leading-snug text-ink/65">{it.sub}</p>}
        </div>
      ))}
    </div>
  );
}

/** Genre-to-genre hand-offs: [flower] -> [flower] with a count. */
export function Transitions({ rows, color = '#3F7D58' }) {
  return (
    <ul className="space-y-2">
      {rows.map((r, i) => (
        <li key={i} className="flex items-center gap-2 bg-white/80 rounded-xl px-2.5 py-1.5 border border-ink/10">
          <Bloom id={r.fromFlower} size={30} head />
          <span className="text-ink/50" aria-hidden="true">{'→'}</span>
          <Bloom id={r.toFlower} size={30} head />
          <span className="flex-1 min-w-0 text-[13px] leading-snug text-ink break-words">
            {r.fromLabel} <span className="text-ink/50">then</span> {r.toLabel}
          </span>
          <span className="font-display text-[15px] font-bold shrink-0" style={{ color }}>{r.n}×</span>
        </li>
      ))}
    </ul>
  );
}

/** Star ratings as a line per author: one flower per book, higher means more stars. */
export function Arcs({ rows, color = '#3F7D58', flower }) {
  const W = 168;
  const H = 74;
  const S = 22;
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const n = r.ratings.length;
        const pts = r.ratings.map((v, i) => [S / 2 + (i * (W - S)) / Math.max(1, n - 1), H - S / 2 - 2 - ((v - 1) / 4) * (H - S - 6)]);
        return (
          <li key={r.author} className="flex items-center gap-3">
            <div className="relative shrink-0" style={{ width: W, height: H }}>
              <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0" aria-hidden="true">
                <line x1="0" x2={W} y1={H - 1} y2={H - 1} stroke={SOIL} strokeWidth="2" strokeLinecap="round" />
                <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#4A8A5C" strokeWidth="2" strokeLinejoin="round" strokeDasharray="3 3" />
              </svg>
              {pts.map((p, i) => {
                const size = i === n - 1 ? S + 8 : S;
                return flower ? (
                  <Bloom key={i} id={flower} head size={size} className="absolute pp-rise" style={{ left: p[0] - size / 2, top: p[1] - size / 2, animationDelay: `${i * 220}ms` }} />
                ) : (
                  <span key={i} className="absolute rounded-full" style={{ left: p[0] - 5, top: p[1] - 5, width: 10, height: 10, backgroundColor: color }} />
                );
              })}
            </div>
            <div className="min-w-0">
              <p className="font-display text-[14px] font-bold leading-snug break-words text-ink">{r.author}</p>
              <p className="text-[13px] leading-snug text-ink/70">{r.ratings.map((v) => `${v}\u2605`).join('  ')}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A to Z in tiles: filled when one of your authors' surnames starts there. */
export function Alphabet({ letters, color = '#3F7D58' }) {
  const max = Math.max(...letters.map((l) => l.n), 1);
  return (
    <div className="grid grid-cols-9 gap-1">
      {letters.map((l) => (
        <div
          key={l.letter}
          className="aspect-square rounded-md flex items-center justify-center font-display text-[13px] font-bold"
          style={
            l.n
              ? { backgroundColor: color, color: '#fff', opacity: 0.45 + (0.55 * l.n) / max }
              : { border: `1.5px dashed ${color}88`, color: `${color}` }
          }
        >
          {l.letter}
        </div>
      ))}
    </div>
  );
}

/** A stack of books, each as tall as it is long. */
export function SpineRow({ books, color = '#3F7D58' }) {
  const pages = books.map((b) => b.pages || 300);
  const max = Math.max(...pages, 1);
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height: 76 }}>
        {pages.map((p, i) => (
          <span
            key={i}
            className="flex-1 min-w-0 rounded-t-[3px]"
            style={{ height: 24 + (p / max) * 52, backgroundColor: color, opacity: 0.45 + 0.55 * ((i % 3) / 2) }}
          />
        ))}
      </div>
      <div className="h-[3px] rounded-full" style={{ backgroundColor: SOIL }} />
    </div>
  );
}
