import { useMemo } from 'react';
import { GENRE_BY_ID } from '../lib/genres';
import { Tappable, bloomDelay, plural } from './parts';

const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn'];

/** Dec–Feb winter, Mar–May spring, Jun–Aug summer, Sep–Nov autumn. */
function seasonOf(d) {
  const m = d.getMonth();
  const y = d.getFullYear();
  if (m === 11) return { n: 0, y: y + 1 }; // December belongs to the winter that ends next February
  if (m <= 1) return { n: 0, y };
  return { n: Math.floor((m - 2) / 3) + 1, y };
}

function seasonTitle({ n, y }) {
  return n === 0 ? `Winter ${y - 1}–${String(y).slice(2)}` : `${SEASONS[n]} ${y}`;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

// ---------- the greenery that goes in every bunch ----------
function Sprig({ kind, angle, len, flip }) {
  // A gently curved stem with leaves that follow it, in soft dusty greens.
  const sway = (flip ? -1 : 1) * len * 0.16;
  const ex = -sway * 0.5;
  const pt = (t) => ({
    x: 2 * (1 - t) * t * sway + t * t * ex,
    y: 2 * (1 - t) * t * (-len * 0.55) + t * t * -len,
    a: (Math.atan2(2 * (1 - t) * (-len * 0.55) + 2 * t * (-len + len * 0.55), 2 * (1 - t) * sway + 2 * t * (ex - sway)) * 180) / Math.PI + 90,
  });
  const parts = [];
  if (kind === 'euc') {
    for (let k = 1; k <= 7; k++) {
      const t = 0.18 + (k / 7) * 0.8;
      const p = pt(t);
      const side = k % 2 ? -1 : 1;
      const r = (3.6 - t * 1.2) * (0.9 + 0.2 * ((k * 37) % 5) / 5);
      parts.push(
        <g key={k} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.a + side * 62).toFixed(0)})`}>
          <ellipse cy={-r * 1.1} rx={r} ry={r * 1.2} fill={k % 3 ? '#A8C1AF' : '#95B3A1'} opacity=".92" />
        </g>
      );
    }
  } else if (kind === 'leaf') {
    for (let k = 1; k <= 6; k++) {
      const t = 0.2 + (k / 6) * 0.78;
      const p = pt(t);
      const side = k % 2 ? -1 : 1;
      const l = 11 - t * 4;
      parts.push(
        <g key={k} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.a + side * 48).toFixed(0)})`}>
          <path d={`M0 0 Q${l * 0.34} ${-l * 0.5} 0 ${-l} Q${-l * 0.34} ${-l * 0.5} 0 0Z`} fill={k % 2 ? '#86AB8F' : '#779F83'} opacity=".92" />
        </g>
      );
    }
    const tip = pt(1);
    parts.push(<path key="tip" d={`M${tip.x} ${tip.y} q2.4 -4 0 -9 q-2.4 5 0 9Z`} fill="#86AB8F" opacity=".92" transform={`rotate(${tip.a.toFixed(0)} ${tip.x} ${tip.y})`} />);
  } else {
    // baby's breath: a few fine branches with tiny white blooms
    [[0.55, -1], [0.72, 1], [0.9, -1], [0.98, 1]].forEach(([t, sd], k) => {
      const p = pt(t);
      const bx = p.x + sd * 9;
      const by = p.y - 6;
      parts.push(<path key={`b${k}`} d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${(p.x + sd * 3).toFixed(1)} ${(p.y - 6).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`} stroke="#9DB8A4" strokeWidth=".7" fill="none" />);
      [[0, 0], [-2, 1.6], [2, 1.4]].forEach(([ox, oy], j) => parts.push(<circle key={`c${k}${j}`} cx={bx + ox} cy={by + oy} r="1.5" fill="#FFFFFF" stroke="#E3EAE5" strokeWidth=".35" />));
    });
  }
  return (
    <g transform={`translate(100 176) rotate(${angle})`}>
      <path d={`M0 0 Q${sway.toFixed(1)} ${(-len * 0.55).toFixed(1)} ${ex.toFixed(1)} ${-len}`} stroke="#7FA38A" strokeWidth="1" fill="none" strokeLinecap="round" />
      {parts}
    </g>
  );
}

const SPRIGS = [
  ['leaf', -56, 70], ['euc', -36, 90], ['baby', -13, 96], ['euc', 12, 94], ['leaf', 36, 88], ['euc', 58, 68],
];

// ---------- every bunch gets wrapped a little differently ----------
const pick = (list, x) => list[Math.floor(x * list.length) % list.length];
const TIES = ['#8A6A45', '#B38B54', '#D98B96', '#8FB09A', '#C9775B', '#E3D3A2', '#9DB4C9'];

/** Everything that varies from one bunch to the next, from the season's name. */
function look(k) {
  const r = (x) => hash(`${k}:${x}`);
  const style = Math.floor(r('w') * 5); // 0 kraft cone, 1 tissue, 2 newsprint, 3 sleeve, 4 bare stems
  const tw = 42 + r('tw') * 18;
  return {
    r,
    style,
    tw: style === 3 ? tw * 0.78 : tw,
    bw: style === 3 ? tw * 0.66 : 14 + r('bw') * 16,
    top: 138 + r('top') * 16,
    tilt: (r('tilt') - 0.5) * 13,
    tie: 170 + r('tie') * 16,
    bow: pick(['bow', 'knot', 'band', 'bow'], r('bow')),
    tieCol: pick(TIES, r('tc')),
    mirror: r('m') > 0.5,
    paper: r('p'),
  };
}

function Wrap({ P }) {
  const { style, tw, bw, top, tie, bow, tieCol, mirror, paper } = P;
  const bot = 236;
  const y0 = top + 8;
  const hw = (y) => tw + (bw - tw) * ((y - y0) / (bot - y0));
  const sd = mirror ? -1 : 1;
  const ribbon = tieCol !== TIES[0] && tieCol !== TIES[1];
  const tiePath = `M${100 - hw(tie) + 1} ${tie} Q100 ${tie + 11 * sd * 0.5 + 5} ${100 + hw(tie) - 1} ${tie}`;
  let body = null;
  if (style === 0 || style === 3) {
    const base = style === 3 ? ['#C9A878', '#D2B484', '#BF9D6C'][Math.floor(paper * 3)] : ['#D9BC8E', '#D4B386', '#DCC196'][Math.floor(paper * 3)];
    const fy = y0 + (bot - y0) * (0.6 + paper * 0.2);
    body = (
      <>
        <path d={`M${100 - tw + 6} ${top} L${100 + tw - 6} ${top} L${100 + tw} ${y0 + 4} L${100 - tw} ${y0 + 4}Z`} fill="#BD9A68" transform={`rotate(${(paper - 0.5) * 3} 100 ${top})`} />
        <path d={`M${100 - tw} ${y0} L${100 + tw} ${y0} L${100 + bw} ${bot} L${100 - bw} ${bot}Z`} fill={base} />
        <path d={`M${100 - sd * tw} ${y0} L${100 + sd * 4} ${fy} L${100 - sd * bw} ${bot}Z`} fill="#EAD5AE" opacity=".7" />
        <path d={`M${100 + sd * tw} ${y0} L${100 + sd * 4} ${fy} L${100 + sd * bw} ${bot}Z`} fill="#C3A06D" opacity=".5" />
        {style === 3 && <path d={`M${100 - tw} ${y0} L${100 + tw} ${y0} L${100 + tw - 2} ${y0 + 14} L${100 - tw + 2} ${y0 + 14}Z`} fill="#E3C99B" opacity=".8" />}
      </>
    );
  } else if (style === 1) {
    const tint = ['#F7EFE6', '#F4D9D6', '#DEE8DA', '#F2E4C8'][Math.floor(paper * 4)];
    let wave = `M${100 - tw - 3} ${y0 + 6}`;
    const n = 7;
    for (let i = 0; i < n; i++) wave += ` q${(tw * 2 + 6) / n / 2} ${i % 2 ? 8 : -10} ${(tw * 2 + 6) / n} ${(i % 3) - 1}`;
    wave += ` L${100 + bw} ${bot} L${100 - bw} ${bot}Z`;
    body = (
      <>
        <path d={`M${100 - tw + 8} ${top + 2} L${100 + tw - 4} ${top - 2} L${100 + tw} ${y0 + 6} L${100 - tw} ${y0 + 6}Z`} fill="#E6DACB" />
        <path d={wave} fill={tint} />
        <path d={`M${100 - sd * tw} ${y0 + 4} L${100 + sd * 8} ${y0 + (bot - y0) * 0.66} L${100 - sd * bw} ${bot}Z`} fill="#fff" opacity=".45" />
        <path d={`M${100 + sd * tw} ${y0 + 4} L${100 + sd * 8} ${y0 + (bot - y0) * 0.66} L${100 + sd * bw} ${bot}Z`} fill="#000" opacity=".05" />
      </>
    );
  } else if (style === 2) {
    const lines = [];
    for (let y = y0 + 12, i = 0; y < bot - 6; y += 8.5, i++) {
      const h = hw(y) - 5;
      lines.push(<path key={i} d={`M${100 - h} ${y} L${100 + h} ${y}`} stroke="#A9A395" strokeWidth="1.5" strokeDasharray={['7 2 12 3', '12 3 5 2', '4 2 9 2 6 3'][i % 3]} opacity=".65" />);
    }
    body = (
      <>
        <path d={`M${100 - tw + 5} ${top + 2} L${100 + tw - 5} ${top} L${100 + tw} ${y0 + 4} L${100 - tw} ${y0 + 4}Z`} fill="#D9D3C5" />
        <path d={`M${100 - tw} ${y0} L${100 + tw} ${y0} L${100 + bw} ${bot} L${100 - bw} ${bot}Z`} fill="#EAE5D8" />
        {lines}
        <path d={`M${100 + sd * tw} ${y0} L${100 + sd * 4} ${y0 + (bot - y0) * 0.7} L${100 + sd * bw} ${bot}Z`} fill="#000" opacity=".06" />
      </>
    );
  }
  // hand-tied with no paper: the stems just fan out below the tie
  const bare = style === 4;
  return (
    <g pointerEvents="none">
      {bare &&
        [-12, -6, -1, 5, 11, 15].map((dx, i) => (
          <path key={i} d={`M${100 + dx * 0.15} ${tie} L${100 + dx} ${240 + ((i * 7) % 9)}`} stroke={i % 2 ? '#4A8A5C' : '#5C9468'} strokeWidth="2.6" strokeLinecap="round" />
        ))}
      {!bare && body}
      {bare ? (
        <>
          <path d={`M${100 - 9} ${tie} Q100 ${tie + 5} ${100 + 9} ${tie}`} stroke={ribbon ? tieCol : '#C9A86A'} strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d={`M${100 - 8} ${tie + 4} Q100 ${tie + 9} ${100 + 8} ${tie + 4}`} stroke={ribbon ? tieCol : '#B38B54'} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <path d={tiePath} stroke={tieCol} strokeWidth={ribbon ? 4.4 : 3.2} fill="none" strokeLinecap="round" />
          {!ribbon && <path d={tiePath} stroke="#C9A878" strokeWidth="1" fill="none" strokeDasharray="2 3" />}
        </>
      )}
      {(bow === 'bow' || bare) && (
        <g transform={`translate(${sd * 3} 0)`}>
          <path d={`M100 ${tie + 7} C82 ${tie - 8} 78 ${tie + 14} 98 ${tie + 9}Z M100 ${tie + 7} C118 ${tie - 8} 122 ${tie + 14} 102 ${tie + 9}Z`} fill={tieCol} />
          <path d={`M99 ${tie + 9} L${92 - sd * 2} ${tie + 28} M101 ${tie + 9} L${109 + sd * 2} ${tie + 26}`} stroke={tieCol} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="100" cy={tie + 8} r="2.6" fill={tieCol} stroke="#00000022" strokeWidth=".6" />
        </g>
      )}
      {bow === 'knot' && !bare && (
        <g transform={`translate(${sd * 12} 0)`}>
          <circle cx="100" cy={tie + 6} r="3.4" fill={tieCol} />
          <path d={`M99 ${tie + 8} q${-6 * sd} 10 ${-3 * sd} 20 M101 ${tie + 8} q${3 * sd} 8 ${8 * sd} 14`} stroke={tieCol} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}
    </g>
  );
}

// ---------- a bunch (3 books or more) ----------
function Bunch({ books, genreOf, choices, picked, onPick, k }) {
  const P = useMemo(() => look(k), [k]);
  const r = P.r;
  const n = books.length;
  const hs = (n <= 5 ? 0.62 : n <= 9 ? 0.52 : n <= 14 ? 0.44 : n <= 22 ? 0.36 : 0.3) * (0.93 + r('hs') * 0.14);
  const R = (n <= 5 ? 34 : n <= 9 ? 46 : 56) * (0.9 + r('R') * 0.2);
  const cx = 100 + (r('cx') - 0.5) * 12;
  const cy = 98 + (r('cy') - 0.5) * 8;
  const asp = 0.66 + r('as') * 0.16;
  const heads = books.map((book, i) => {
    const rr = R * Math.sqrt((i + 0.5) / n);
    const th = i * 2.39996 + r('ph') * 6;
    const lift = (Math.min(Math.max(book.pages || 300, 150), 650) - 400) / 250;
    return {
      book,
      r: rr,
      x: cx + rr * Math.cos(th),
      y: cy + rr * Math.sin(th) * asp + (rr / R) ** 2 * 16 - lift * 6,
      rot: (hash(book.title) - 0.5) * 70,
    };
  });
  const order = [...heads].sort((a, b) => b.r - a.r); // outer blooms first, middle ones on top
  // greenery: a different handful every time, leaning a little to one side
  const count = 5 + Math.floor(r('gc') * 3);
  const lean = (r('gl') - 0.5) * 22;
  const sprigs = Array.from({ length: count }, (_, i) => {
    const a = -62 + (124 * (i + 0.5)) / count + (r(`a${i}`) - 0.5) * 18 + lean * 0.4;
    const kv = r(`k${i}`);
    return { kind: kv < 0.42 ? 'euc' : kv < 0.78 ? 'leaf' : 'baby', a, len: (66 + r(`l${i}`) * 40) * (1 - Math.abs(a) / 230), flip: r(`f${i}`) > 0.5 };
  });
  const tips = 3 + Math.floor(r('ts') * 3);
  return (
    <g transform={`rotate(${P.tilt.toFixed(1)} 100 240)`}>
      {sprigs.map((sp, i) => (
        <Sprig key={i} kind={sp.kind} angle={sp.a} len={sp.len} flip={sp.flip} />
      ))}
      {order.map((h, i) => (
        <path key={`s${i}`} d={`M${100 + (h.x - 100) * 0.12} 176 Q${100 + (h.x - 100) * 0.5} ${(h.y + 176) / 2} ${h.x.toFixed(1)} ${h.y.toFixed(1)}`} stroke="#4F8A5D" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      ))}
      {P.style !== 4 &&
        Array.from({ length: tips }).map((_, i) => {
          const dx = (i - (tips - 1) / 2) * (4 + r(`t${i}`) * 3);
          return <path key={`e${i}`} d={`M${100 + dx * 0.9} 226 L${100 + dx * 1.15} ${240 + r(`tl${i}`) * 9}`} stroke="#4A8A5C" strokeWidth="2.6" strokeLinecap="round" />;
        })}
      <Wrap P={P} />
      {order.map((h, i) => {
        const g = genreOf(h.book);
        const s = hs * (0.9 + 0.04 * (h.book.myRating || 3));
        const dim = picked && picked !== h.book;
        return (
          <Tappable key={`${h.book.title}-${i}`} label={`${h.book.title} by ${h.book.author}`} onPick={() => onPick(h.book)} transform={`translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`} opacity={dim ? 0.4 : 1}>
            {g ? (
              <g className="pp-bloom" style={bloomDelay(i)}>
                <g transform={`scale(${s.toFixed(2)}) rotate(${h.rot.toFixed(0)})`}>
                  <use href={`#pp-${choices[g]}-h`} />
                </g>
              </g>
            ) : (
              <g>
                <circle r="7" fill="#7DBB89" stroke="#3F7D58" strokeWidth="1.5" />
                <text y="3.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#23403A">?</text>
              </g>
            )}
            <circle r="11" fill="transparent" />
          </Tappable>
        );
      })}
    </g>
  );
}

// ---------- a bud vase (one or two books) ----------
const VASES = [
  ['#B7CDBB', '#9DB8A3'],
  ['#E0A58C', '#CC8E74'],
  ['#EADFC9', '#D6C8AC'],
  ['#AFC4D6', '#93AEC4'],
];

function BudVase({ books, genreOf, choices, picked, onPick, seed }) {
  const [c1, c2] = VASES[Math.floor(seed * VASES.length)];
  const spots = books.length === 1 ? [{ x: 100, y: 70, lean: 0 }] : [{ x: 85, y: 84, lean: -1 }, { x: 117, y: 62, lean: 1 }];
  return (
    <>
      <ellipse cx="100" cy="229" rx="30" ry="5" fill="#23403A" opacity=".1" />
      <g transform="translate(0 -22)">
        <Sprig kind="euc" angle={-18} len={54} flip />
        <Sprig kind={seed > 0.5 ? 'leaf' : 'baby'} angle={16} len={58} />
      </g>
      {books.map((b, i) => (
        <path key={`st${i}`} d={`M${100 + (i ? 2 : -2)} 158 Q${(100 + spots[i].x) / 2} ${(158 + spots[i].y) / 2} ${spots[i].x} ${spots[i].y}`} stroke="#4F8A5D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      ))}
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`bv${Math.floor(seed * VASES.length)}`} x1="0" x2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c2} />
          </linearGradient>
        </defs>
        <path d="M93 152 h14 v20 c0 6 7 9 7 22 v32 c0 6 -6 10 -14 10 s-14 -4 -14 -10 v-32 c0 -13 7 -16 7 -22z" fill={`url(#bv${Math.floor(seed * VASES.length)})`} />
        <ellipse cx="100" cy="152" rx="7" ry="2.2" fill={c2} />
        <ellipse cx="100" cy="152" rx="5" ry="1.3" fill="#2F4A3F" opacity=".55" />
        <path d="M91 192 q-2 14 0 30" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".55" />
              </g>
      {books.map((b, i) => {
        const g = genreOf(b);
        const dim = picked && picked !== b;
        return (
          <Tappable key={`${b.title}-${i}`} label={`${b.title} by ${b.author}`} onPick={() => onPick(b)} transform={`translate(${spots[i].x} ${spots[i].y})`} opacity={dim ? 0.4 : 1}>
            {g ? (
              <g className="pp-bloom">
                <g transform={`scale(${(books.length === 1 ? 0.82 : 0.7).toFixed(2)}) rotate(${spots[i].lean * 14})`}>
                  <use href={`#pp-${choices[g]}-h`} />
                </g>
              </g>
            ) : (
              <g>
                <circle r="8" fill="#7DBB89" stroke="#3F7D58" strokeWidth="1.5" />
                <text y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill="#23403A">?</text>
              </g>
            )}
            <circle r="16" fill="transparent" />
          </Tappable>
        );
      })}
    </>
  );
}

function Bouquet({ title, books, genreOf, choices, picked, onPick }) {
  const n = books.length;
  const seed = hash(title);
  const counts = {};
  books.forEach((b) => {
    const g = genreOf(b) || 'seed';
    counts[g] = (counts[g] || 0) + 1;
  });
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const topLabel = top === 'seed' ? 'still seeds' : GENRE_BY_ID[top].label.toLowerCase();
  const Cmp = n < 3 ? BudVase : Bunch;
  const big = n < 3 ? '' : 'translate(100 132) scale(1.1) translate(-100 -132)';
  return (
    <div className="rounded-2xl border border-line bg-white p-2.5 pb-3 text-center min-w-0">
      <svg viewBox="0 0 200 262" className="block w-full h-auto rounded-xl bg-[#F3EEE3]" role="group" aria-label={`${title}: ${plural(n, 'book', 'books')}`}>
        <g transform={big}>
          <Cmp books={books} genreOf={genreOf} choices={choices} picked={picked} onPick={onPick} seed={seed} k={title} />
        </g>
      </svg>
      <p className="mt-2 font-display font-semibold text-[15px] leading-tight">{title}</p>
      <p className="text-[13px] text-ink/65 leading-snug px-1">
        {plural(n, 'book', 'books')}, mostly {topLabel}
      </p>
    </div>
  );
}

/** Every book you've finished, as one bunch of flowers per season. */
export function Shelf({ books, genreOf, choices, picked, onPick }) {
  const bunches = useMemo(() => {
    const groups = new Map();
    books.forEach((b) => {
      const s = b.dateRead ? seasonOf(b.dateRead) : null;
      const key = s ? `${s.y}-${s.n}` : 'none';
      if (!groups.has(key)) groups.set(key, { s, books: [] });
      groups.get(key).books.push(b);
    });
    const keys = [...groups.keys()].filter((k) => k !== 'none').sort((a, b) => {
      const [ya, na] = a.split('-').map(Number);
      const [yb, nb] = b.split('-').map(Number);
      return yb * 4 + nb - (ya * 4 + na);
    });
    if (groups.has('none')) keys.push('none');
    return keys.map((k) => ({ key: k, title: k === 'none' ? 'No finish date' : seasonTitle(groups.get(k).s), books: groups.get(k).books }));
  }, [books]);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {bunches.map((j) => (
        <Bouquet key={j.key} title={j.title} books={j.books} genreOf={genreOf} choices={choices} picked={picked} onPick={onPick} />
      ))}
    </div>
  );
}
