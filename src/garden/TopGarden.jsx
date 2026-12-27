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
/**
 * How big the bed is. It grows with the books you have, and with your goal if you set one, so a small
 * shelf gets a small, comfortably planted garden instead of a big empty one. With no goal there is
 * always some spare room (about a quarter more than you have), so there is space for what comes next.
 */
const FULL_CAP = 68; // the capacity that fills the whole lawn
export function bedCapacity(n, goal) {
  if (goal && goal > 0) return Math.max(goal, n, 6);
  return Math.max(14, Math.ceil(n * 1.25) + 4);
}
export function bedRect(cap) {
  const k = Math.sqrt(Math.max(0.3, Math.min(1, cap / FULL_CAP)));
  const w = (W - 20) * k;
  const h = (H - 20) * k;
  return { x: (W - w) / 2, y: (H - h) / 2, w, h, k };
}
export const bedPaths = (bed) => {
  const r1 = Math.min(40, bed.w / 5);
  const r2 = Math.min(30, bed.w / 6.5);
  return {
    sand: wobblyRect(bed.x, bed.y, bed.w, bed.h, r1, 4 * Math.max(0.6, bed.k), 44),
    soil: wobblyRect(bed.x + 12, bed.y + 12, bed.w - 24, bed.h - 24, r2, 2.4 * Math.max(0.6, bed.k), 44),
  };
};

/**
 * Packs the flowers into the bed. Big flowers claim their space first, and flowers of the
 * same kind keep their distance, so kinds end up mixed. Deterministic: same books, same garden.
 */
export function layoutBed(items, bed = bedRect(FULL_CAP), cap = items.length) {
  const r = rng(hashStr(items.map((i) => i.key).join('|')) ^ items.length);
  const ix = bed.x + 9;
  const iy = bed.y + 9;
  const iw = bed.w - 18;
  const ih = bed.h - 18;
  const foot = (it) => (it.flower ? FOOTPRINT[it.flower] || 24 : 14);
  // Size the flowers as if the bed were full to its capacity, so they keep the same size as new books arrive.
  const area = (items.reduce((s, it) => s + Math.PI * foot(it) ** 2, 0) || 1) * Math.max(1, cap / Math.max(1, items.length));
  const scale = Math.max(0.3, Math.min(1.1, Math.sqrt((0.46 * iw * ih) / area)));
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

let pen = null;
const textWidth = (t) => {
  try {
    pen = pen || document.createElement('canvas').getContext('2d');
    pen.font = `800 15px ${getComputedStyle(document.body).fontFamily}`;
    return pen.measureText(t).width;
  } catch {
    return t.length * 8.8;
  }
};
/** Lays out a title over evenly filled lines, never shortened. */
function titleTag(title, max = 290) {
  const words = String(title).trim().split(/\s+/);
  const lay = (w) => words.reduce((ls, x) => {
    const next = ls.length ? `${ls[ls.length - 1]} ${x}` : x;
    if (ls.length && textWidth(next) <= w) ls[ls.length - 1] = next;
    else ls.push(x);
    return ls;
  }, []);
  let lines = lay(max);
  for (let w = max; w > 60; w -= 8) {
    const t = lay(w);
    if (t.length > lines.length || t.some((l) => textWidth(l) > max)) break;
    lines = t;
  }
  return { lines, w: Math.max(...lines.map(textWidth)) + 32, h: lines.length * 19 + 15 };
}

export default function TopGarden({ books, genreOf, choices, picked, focus, onPick, label, scrub = true, right = null, goal = null, onGoal = null }) {
  const monthOf = (b) => (b.dateRead ? b.dateRead.getMonth() + 1 : 12);
  const items = useMemo(
    () => books.map((b) => ({ key: `${b.title}|${b.author}`, book: b, flower: genreOf(b) ? choices[genreOf(b)] : null, genre: genreOf(b), rating: b.myRating, m: monthOf(b) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [books, choices, genreOf],
  );
  const cap = bedCapacity(items.length, goal);
  const bed = useMemo(() => bedRect(cap), [cap]);
  const paths = useMemo(() => bedPaths(bed), [bed]);
  const plants = useMemo(() => layoutBed(items, bed, cap), [items, bed, cap]);
  const [editGoal, setEditGoal] = useState(false);
  const [draft, setDraft] = useState('');
  const [month, setMonth] = useState(12);
  const [playing, setPlaying] = useState(false);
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
  // The whole title, on as many lines as it needs.
  const tag = pickedItem ? titleTag(pickedItem.book.title) : null;
  const clear = pickedItem ? Math.max(36, pickedItem.R * 1.6 + 6) : 0; // room for the enlarged flower
  const tagY = pickedItem ? (pickedItem.y - clear - tag.h < 6 ? pickedItem.y + clear : pickedItem.y - clear - tag.h) : 0;

  return (
    <div className="tg-wrap">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <div>
          <p className="font-display font-extrabold text-[18px] leading-tight text-ink" aria-live="polite">
            {visibleCount} {visibleCount === 1 ? 'book' : 'books'} finished{month < 12 ? ` by ${MONTHS[month - 1]}` : ''}
          </p>
        </div>
        {right}
      </div>

      {onGoal && (
        <div className="tg-goal">
          {editGoal ? (
            <form
              className="tg-goal-form"
              onSubmit={(e) => {
                e.preventDefault();
                const v = Math.round(Number(draft));
                onGoal(v >= 1 && v <= 999 ? v : null);
                setEditGoal(false);
              }}
            >
              <label htmlFor="tg-goal-in">My goal is</label>
              <input id="tg-goal-in" type="number" inputMode="numeric" min="1" max="999" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="books" autoFocus />
              <button type="submit" className="tg-goal-save">Save</button>
              {goal ? (
                <button type="button" className="tg-goal-link" onClick={() => { onGoal(null); setEditGoal(false); }}>
                  Remove
                </button>
              ) : null}
              <button type="button" className="tg-goal-link" onClick={() => setEditGoal(false)}>
                Cancel
              </button>
            </form>
          ) : goal ? (
            <div className="tg-goal-row">
              <div className="tg-goal-bar" role="img" aria-label={`${visibleCount} of ${goal} books toward your goal`}>
                <i style={{ width: `${Math.min(100, (visibleCount / goal) * 100)}%` }} />
              </div>
              <span className="tg-goal-txt">
                <b>{visibleCount}</b> of {goal}
              </span>
              <button type="button" className="tg-goal-link" onClick={() => { setDraft(String(goal)); setEditGoal(true); }}>
                Edit goal
              </button>
            </div>
          ) : (
            <button type="button" className="tg-goal-link" onClick={() => { setDraft(''); setEditGoal(true); }}>
              Set a reading goal for this garden
            </button>
          )}
        </div>
      )}

      <div className="tg-scene theme-light">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="tg-svg"
          data-focus={focus || undefined}
          role="group"
          aria-label={`${label}: ${visibleCount} books as flowers in a garden bed seen from above`}
        >
          <path d={paths.sand} fill="#F4DFB8" />
          <path d={paths.soil} fill="#9C7853" />
          <g id="tg-leaves">
            {plants.map((p) => (
              <g key={`l-${p.key}-${p.idx}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`} className="tg-pl">
                {p.flower && (
                  <g className={`tg-mo${p.m > month ? ' off' : ''}`}>
                    <g className={`tg-pop${focus && p.genre === focus ? ' sel' : ''}${focus && p.genre !== focus ? ' dim' : ''}${pickedItem === p ? ' pick' : ''}`}>
                      <g className="tg-bloom" style={{ '--gd': `${((p.idx * 37) % 18) / 10}s` }}>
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
            {/* Always in the same order: moving a flower in the page would make it, and others, grow all over again. */}
            {plants.map((p) => {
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
                        <g className="tg-bloom" style={{ '--gd': `${((p.idx * 37) % 18) / 10}s` }}>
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
          {pickedItem?.flower && (
            // the picked flower once more, so it sits in front of its neighbours
            <g transform={`translate(${pickedItem.x.toFixed(1)} ${pickedItem.y.toFixed(1)})`} pointerEvents="none" aria-hidden="true">
              <g key={pickedItem.key} className="tg-lift">
                <g transform={`rotate(${pickedItem.rot.toFixed(0)}) scale(${(pickedItem.sz * (HEAD_SCALE[pickedItem.flower] || 1)).toFixed(2)})`}>
                  <use href={`#hd-${pickedItem.flower}`} />
                </g>
              </g>
            </g>
          )}
          {pickedItem && (
            <g
              data-tag="1"
              transform={`translate(${Math.max(8, Math.min(W - 8 - tag.w, pickedItem.x - tag.w / 2)).toFixed(1)} ${tagY.toFixed(1)})`}
              pointerEvents="none"
            >
              <rect rx="11" width={tag.w} height={tag.h} fill="#fff" stroke="rgba(37,56,47,.18)" />
              {tag.lines.map((l, i) => (
                <text key={l + i} x={tag.w / 2} y={21.5 + i * 19} textAnchor="middle" fontSize="15" fontWeight="800" fill="#25382F">{l}</text>
              ))}
            </g>
          )}
        </svg>
      </div>

      {scrub && (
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
      )}
    </div>
  );
}