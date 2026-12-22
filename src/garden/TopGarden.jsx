import { useEffect, useMemo, useRef, useState } from 'react';
import { LEAF_COUNT, LEAF_REACH, HEAD_SCALE, FOOTPRINT } from './topArt';

// The year, seen from above: every finished book is a flower in one mown lawn bed,
// with the kinds of flower mixed together. A slider (a watering can) scrubs through the months.

const W = 480;
const H = 500;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A wobbly rounded rectangle, like a hand-edged flower bed. */
function wobblyRect(x, y, w, h, r, amp, lam) {
  const segs = [];
  const arc = (cx, cy, a0) => {
    for (let k = 0; k < 20; k++) {
      const a = ((a0 + (90 * k) / 20) * Math.PI) / 180;
      segs.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]);
    }
  };
  const line = (x0, y0, x1, y1, nx, ny) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    const c = Math.max(2, Math.floor(L / 6));
    for (let k = 0; k < c; k++) {
      const t = k / c;
      segs.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, nx, ny]);
    }
  };
  line(x + r, y, x + w - r, y, 0, -1);
  arc(x + w - r, y + r, -90);
  line(x + w, y + r, x + w, y + h - r, 1, 0);
  arc(x + w - r, y + h - r, 0);
  line(x + w - r, y + h, x + r, y + h, 0, 1);
  arc(x + r, y + h - r, 90);
  line(x, y + h - r, x, y + r, -1, 0);
  arc(x + r, y + r, 180);
  let d = 0;
  let prev = null;
  const pts = segs.map((p) => {
    if (prev) d += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
    const o = amp * Math.sin((2 * Math.PI * d) / lam);
    return `${(p[0] + p[2] * o).toFixed(1)},${(p[1] + p[3] * o).toFixed(1)}`;
  });
  return `M${pts.join(' L')}Z`;
}
const SAND = wobblyRect(10, 10, W - 20, H - 20, 40, 4, 44);
const SOIL = wobblyRect(22, 22, W - 44, H - 44, 30, 2.4, 44);

/**
 * Packs the flowers into the bed. Big flowers claim their space first, and flowers of the
 * same kind keep their distance, so kinds end up mixed. Deterministic: same books, same garden.
 */
export function layoutBed(items) {
  const r = rng(hashStr(items.map((i) => i.key).join('|')) ^ items.length);
  const m = 10;
  const ix = m + 9;
  const iy = m + 9;
  const iw = W - 2 * m - 18;
  const ih = H - 2 * m - 18;
  const foot = (it) => (it.flower ? FOOTPRINT[it.flower] || 24 : 14);
  const area = items.reduce((s, it) => s + Math.PI * foot(it) ** 2, 0) || 1;
  const scale = Math.max(0.42, Math.min(1.1, Math.sqrt((0.46 * iw * ih) / area)));
  const order = items.map((it, i) => ({ it, i })).sort((a, b) => foot(b.it) - foot(a.it));
  const gap = 66 * scale;
  const out = [];
  order.forEach(({ it, i }) => {
    const sz = scale * (0.94 + 0.03 * ((it.rating || 3) - 3)) * (0.95 + r() * 0.08);
    const R = foot(it) * sz;
    let f = 1;
    let sg = gap;
    let placed = null;
    let guard = 0;
    while (!placed && guard++ < 60) {
      for (let t = 0; t < 400 && !placed; t++) {
        const x = ix + R * 0.9 + r() * (iw - R * 1.8);
        const y = iy + R * 0.9 + r() * (ih - R * 1.8);
        let ok = true;
        for (const q of out) {
          const d = Math.hypot(x - q.x, y - q.y);
          let need = (R + q.R) * f;
          if (q.flower && q.flower === it.flower) need = Math.max(need, sg);
          if (d < need) {
            ok = false;
            break;
          }
        }
        if (ok) placed = [x, y];
      }
      f *= 0.95;
      sg *= 0.92;
    }
    if (!placed) placed = [ix + R + r() * (iw - 2 * R), iy + R + r() * (ih - 2 * R)];
    out.push({ ...it, idx: i, x: placed[0], y: placed[1], R, sz, rot: r() * 360, ls: 0.88 + r() * 0.24 });
  });
  // Turn each leaf rosette away from its neighbours so leaves don't fight.
  out.forEach((p) => {
    if (!p.flower) return;
    const c = LEAF_COUNT[p.flower];
    p.reach = LEAF_REACH[p.flower] * p.ls * p.sz;
    const nb = out.filter((q) => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < p.reach + q.R + (q.flower ? LEAF_REACH[q.flower] * q.ls * q.sz : 0));
    let best = [Infinity, 0];
    for (let t = 0; t < 24; t++) {
      const rot = t * 15;
      let pen = 0;
      for (let k = 0; k < c; k++) {
        const ang = rot + (k * 360) / c;
        for (const q of nb) {
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const d = Math.hypot(dx, dy);
          const phi = (Math.atan2(dx, -dy) * 180) / Math.PI;
          const da = Math.abs((((ang - phi + 180) % 360) + 360) % 360 - 180);
          if (da < 32 && p.reach > d - q.R) pen += (p.reach - (d - q.R)) * (32 - da);
        }
      }
      if (pen < best[0]) best = [pen, rot];
    }
    p.lrot = best[1];
  });
  return out.sort((a, b) => a.idx - b.idx);
}

function Sprout() {
  return (
    <g fill="#5FA06F">
      <path d="M0 4C-12 4 -16 -4 -15 -10C-6 -10 0 -4 0 4Z" />
      <path d="M0 4C12 4 16 -5 15 -11C6 -11 0 -5 0 4Z" fill="#7DBB89" />
    </g>
  );
}

const CAN = (
  <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M6.5 12c-5 0-5 8 0 8" fill="none" stroke="#2F7FA8" strokeWidth="2.6" />
    <path d="M9.5 9.5c0-6 8-6 8 0" fill="none" stroke="#2F7FA8" strokeWidth="2.6" />
    <path d="M17.5 18L26 8.5" stroke="#4FA3CB" strokeWidth="3.4" fill="none" />
    <path d="M23.6 4.6l5.4 4.6" stroke="#2F7FA8" strokeWidth="4.6" fill="none" />
    <path d="M6.5 9.5h13.5l-1.6 11.2a2.2 2.2 0 0 1-2.2 1.9H10.3a2.2 2.2 0 0 1-2.2-1.9z" fill="#5BB8E0" stroke="#2F7FA8" strokeWidth="1.4" />
    <path d="M10.5 12.5l.7 6.5" stroke="#fff" strokeWidth="1.6" opacity=".6" fill="none" />
    <path d="M30.5 11.5l1.4 3M27.6 12.6l.9 3M32.4 8.2l2.2 1.6" stroke="#5BB8E0" strokeWidth="1.8" fill="none" />
  </g>
);
export function WateringCan({ className = 'w-8 h-6' }) {
  return (
    <svg viewBox="0 1 36 26" className={className} aria-hidden="true">
      {CAN}
    </svg>
  );
}

export default function TopGarden({ books, genreOf, choices, picked, focus, onPick, label }) {
  const monthOf = (b) => (b.dateRead ? b.dateRead.getMonth() + 1 : 12);
  const items = useMemo(
    () => books.map((b) => ({ key: `${b.title}|${b.author}`, book: b, flower: genreOf(b) ? choices[genreOf(b)] : null, genre: genreOf(b), rating: b.myRating, m: monthOf(b) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [books, choices, genreOf],
  );
  const plants = useMemo(() => layoutBed(items), [items]);
  const [month, setMonth] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [water, setWater] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    if (!playing) return undefined;
    timer.current = setInterval(() => {
      setMonth((m) => {
        if (m >= 12) {
          setPlaying(false);
          return 12;
        }
        return m + 1;
      });
    }, 560);
    return () => clearInterval(timer.current);
  }, [playing]);

  // If the slider moves back past the book you opened, close it.
  const pickedItem = picked ? plants.find((p) => p.book === picked) : null;
  useEffect(() => {
    if (pickedItem && pickedItem.m > month) onPick(picked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const visibleCount = plants.filter((p) => p.m <= month).length;
  const togglePlay = () => {
    if (playing) return setPlaying(false);
    if (month >= 12) setMonth(1);
    setPlaying(true);
  };
  const tagW = pickedItem ? Math.min(26, pickedItem.book.title.length) * 6.6 + 24 : 0;
  const tagText = pickedItem ? (pickedItem.book.title.length > 26 ? `${pickedItem.book.title.slice(0, 25)}…` : pickedItem.book.title) : '';

  return (
    <div className="theme-light tg-wrap">
      <div className="flex items-end justify-between gap-3 flex-wrap mb-2">
        <div>
          <p className="font-display font-extrabold text-[22px] leading-tight text-ink" aria-live="polite">
            {visibleCount} {visibleCount === 1 ? 'book' : 'books'} finished{month < 12 ? ` by ${MONTHS[month - 1]}` : ''}
          </p>
        </div>
        <button type="button" className="tg-btn" onClick={() => setWater((n) => n + 1)}>
          <WateringCan /> Water the garden
        </button>
      </div>

      <div className="tg-scene">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="tg-svg"
          data-focus={focus || undefined}
          role="group"
          aria-label={`${label}: ${visibleCount} books as flowers in a garden bed seen from above`}
        >
          <path d={SAND} fill="#F4DFB8" />
          <path d={SOIL} fill="#9C7853" />
          <g id="tg-leaves">
            {plants.map((p) => (
              <g key={`l-${p.key}-${p.idx}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`} className="tg-pl">
                {p.flower && (
                  <g className={`tg-mo${p.m > month ? ' off' : ''}`}>
                    <g className={`tg-pop${focus && p.genre === focus ? ' sel' : ''}${focus && p.genre !== focus ? ' dim' : ''}${pickedItem === p ? ' pick' : ''}`}>
                      <g className="tg-bloom" key={`lb-${water}`} style={{ '--gd': `${((p.idx * 37) % 18) / 10}s` }}>
                        <g transform={`scale(${(p.sz * p.ls).toFixed(2)}) rotate(${p.lrot || 0})`}>
                          <use href={`#lv-${p.flower}`} />
                        </g>
                      </g>
                    </g>
                  </g>
                )}
              </g>
            ))}
          </g>
          <g id="tg-plants">
            {[...plants]
              .sort((a, b) => (a === pickedItem) - (b === pickedItem))
              .map((p) => {
                const sel = focus && p.genre === focus;
                const dim = focus && p.genre !== focus;
                const isPick = pickedItem === p;
                return (
                  <g
                    key={`h-${p.key}-${p.idx}`}
                    transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                    className="tg-pl"
                    role="button"
                    tabIndex={p.m > month ? -1 : 0}
                    aria-hidden={p.m > month ? 'true' : undefined}
                    aria-label={`${p.book.title} by ${p.book.author}`}
                    onClick={() => p.m <= month && onPick(p.book)}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && p.m <= month) {
                        e.preventDefault();
                        onPick(p.book);
                      }
                    }}
                    style={{ pointerEvents: p.m > month ? 'none' : undefined }}
                  >
                    <g className={`tg-mo${p.m > month ? ' off' : ''}`}>
                      <g className={`tg-pop${sel ? ' sel' : ''}${dim ? ' dim' : ''}${isPick ? ' pick' : ''}`}>
                        <g className="tg-bloom" key={`hb-${water}`} style={{ '--gd': `${((p.idx * 37) % 18) / 10}s` }}>
                          {p.flower ? (
                            <g transform={`rotate(${p.rot.toFixed(0)}) scale(${(p.sz * (HEAD_SCALE[p.flower] || 1)).toFixed(2)})`}>
                              <use href={`#hd-${p.flower}`} />
                            </g>
                          ) : (
                            <g transform={`scale(${(p.sz * 1.1).toFixed(2)})`}>
                              <Sprout />
                            </g>
                          )}
                        </g>
                      </g>
                    </g>
                  </g>
                );
              })}
          </g>
          {pickedItem && (
            <g
              transform={`translate(${Math.max(8, Math.min(W - 8 - tagW, pickedItem.x - tagW / 2)).toFixed(1)} ${(pickedItem.y - 58 < 8 ? pickedItem.y + 38 : pickedItem.y - 58).toFixed(1)})`}
              pointerEvents="none"
            >
              <rect rx="8" width={tagW} height="22" fill="#fff" stroke="rgba(37,56,47,.18)" />
              <text x={tagW / 2} y="15" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#25382F">{tagText}</text>
            </g>
          )}
        </svg>
      </div>

      <div className="tg-time">
        <button type="button" className={`tg-play${playing ? ' on' : ''}`} onClick={togglePlay} aria-label={playing ? 'Pause' : 'Watch the year grow'}>
          {playing ? (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex justify-between items-baseline text-[13px] font-bold text-moss/80">
            <span>Watch it grow</span>
            <b className="font-display text-[18px] text-ink">{MONTHS[month - 1]}</b>
          </div>
          <input
            type="range"
            min="1"
            max="12"
            value={month}
            onChange={(e) => {
              setPlaying(false);
              setMonth(+e.target.value);
            }}
            aria-label="Month of the year"
            aria-valuetext={MONTHS[month - 1]}
            className="tg-range"
          />
          <div className="tg-ticks" aria-hidden="true">
            {MON_LETTERS.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
