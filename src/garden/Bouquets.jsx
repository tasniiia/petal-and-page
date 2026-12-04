import { useEffect, useMemo, useRef, useState } from 'react';
import { Sprout, X } from 'lucide-react';
import { Tappable, bloomDelay, plural } from './parts';
import { FlowerIcon } from './FlowerDefs';

// In the shelf grid the whole bouquet is one tap target; inside the book list each flower is tappable.
function Pick({ plain, label, onPick, children, ...rest }) {
  if (plain) return <g {...rest}>{children}</g>;
  return (
    <Tappable label={label} onPick={onPick} {...rest}>
      {children}
    </Tappable>
  );
}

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
  const style = [0, 1, 2, 0, 1, 4][Math.floor(r('w') * 6)]; // 0 kraft paper, 1 tissue, 2 newsprint, 4 bare stems
  return {
    r,
    style,
    W: 48 + r('tw') * 16, // half-width of the paper where it opens out
    top: 100 + r('top') * 12, // where the paper's top edge sits
    tilt: (r('tilt') - 0.5) * 13,
    tie: style === 4 ? 176 + r('tie') * 8 : 194 + r('tie') * 8, // where the bunch is gathered and tied
    bow: pick(['bow', 'knot', 'band', 'bow'], r('bow')),
    tieCol: pick(TIES, r('tc')),
    mirror: r('m') > 0.5,
    paper: r('p'),
  };
}

// One sheet of paper gathered at the tie and flaring out to a soft, uneven top edge.
function sheet({ G, W, topY, dip, skew }) {
  const h = G - topY;
  const lx = 100 - W;
  const rx = 100 + W;
  return (
    `M100 ${G} C${100 - W * 0.22} ${G - h * 0.32} ${lx + W * 0.04} ${topY + h * 0.3} ${lx} ${topY + skew} ` +
    `Q${100 - W * 0.5} ${topY - 7 + dip} 100 ${topY + 2} Q${100 + W * 0.5} ${topY + 9 - dip} ${rx} ${topY - skew} ` +
    `C${rx - W * 0.04} ${topY + h * 0.3} ${100 + W * 0.22} ${G - h * 0.32} 100 ${G}Z`
  );
}

function Wrap({ P }) {
  const { style, W, top, tie, bow, tieCol, mirror, paper } = P;
  const sd = mirror ? -1 : 1;
  const ribbon = tieCol !== TIES[0] && tieCol !== TIES[1];
  const bare = style === 4;
  const pal = [
    ['#B48E5A', '#CDAA76', '#E0C494', '#8F6D3F'], // kraft
    null, // tissue (tinted below)
    ['#CBC4B4', '#E1DBCC', '#EFEBDF', '#9C9585'], // newsprint
    null,
  ];
  let c = pal[style];
  if (style === 1) {
    const t = [['#E9B9B6', '#F4D3D0', '#FBE6E3'], ['#BCD1BC', '#D5E4D3', '#E8F1E5'], ['#EAD39A', '#F3E4BC', '#FAF0D6'], ['#C9BEDB', '#DDD5E8', '#EEE9F4']][Math.floor(paper * 4)];
    c = [...t, '#00000030'];
  }
  const op = style === 1 ? [0.95, 0.92, 0.9] : [1, 1, 1];
  let body = null;
  if (!bare) {
    const back = sheet({ G: tie, W: W + 7, topY: top - 5, dip: 3, skew: 2 });
    const mid = sheet({ G: tie, W: W + 1, topY: top + 1, dip: -2, skew: -3 });
    const front = sheet({ G: tie, W: W - 5, topY: top + 8, dip: 2, skew: 1 });
    const pleats = [-0.62, -0.28, 0.12, 0.5].map((f, i) => {
      const tx = 100 + (W - 5) * f;
      return (
        <g key={i}>
          <path d={`M100 ${tie - 2} Q${100 + (tx - 100) * 0.35} ${(tie + top) / 2 + 6} ${tx} ${top + 12 + (i % 2) * 3}`} stroke={c[3]} strokeWidth="1" fill="none" opacity=".35" strokeLinecap="round" />
          <path d={`M${100 + sd * 2} ${tie - 6} Q${100 + (tx - 100) * 0.4 + 3} ${(tie + top) / 2 + 4} ${tx + 3} ${top + 15}`} stroke="#fff" strokeWidth="1.4" fill="none" opacity=".35" strokeLinecap="round" />
        </g>
      );
    });
    const print = [];
    if (style === 2) {
      for (let y = top + 22, i = 0; y < tie - 14; y += 8, i++) {
        const w = ((W - 8) * (tie - y)) / (tie - top) * 0.85;
        print.push(<path key={i} d={`M${100 - w} ${y} L${100 + w} ${y}`} stroke="#7F7A6C" strokeWidth="1.4" strokeDasharray={['6 2 11 3', '11 3 4 2', '4 2 8 2 5 3'][i % 3]} opacity=".4" />);
      }
    }
    body = (
      <>
        <path d={back} fill={c[0]} opacity={op[0]} transform={`rotate(${-12 * sd} 100 ${tie})`} />
        <path d={mid} fill={c[1]} opacity={op[1]} transform={`rotate(${10 * sd} 100 ${tie})`} />
        <path d={front} fill={c[2]} opacity={op[2]} />
        {print}
        {pleats}
      </>
    );
  }
  const col = ribbon ? tieCol : TWINE[Math.floor(paper * TWINE.length)];
  const y = tie;
  // paper crinkles where the sheets are gathered into the tie
  const crinkles = bare ? null : [-9, -4.5, 0, 4.5, 9].map((dx, i) => (
    <path key={i} d={`M${100 + dx * 0.5} ${y - 1} Q${100 + dx * 0.9} ${y - 7} ${100 + dx * 1.5} ${y - 13 - (i % 2) * 3}`} stroke={c ? c[3] : '#0004'} strokeWidth=".9" fill="none" strokeLinecap="round" opacity=".45" />
  ));
  return (
    <g pointerEvents="none">
      {bare &&
        [-12, -6, -1, 5, 11, 15].map((dx, i) => (
          <path key={i} d={`M${100 + dx * 0.15} ${tie - 6} L${100 + dx} ${242 + ((i * 7) % 9)}`} stroke={i % 2 ? '#4A8A5C' : '#5C9468'} strokeWidth="2.6" strokeLinecap="round" />
        ))}
      {body}
      {crinkles}
      {ribbon ? <RibbonTie y={y} col={col} sd={sd} bow={bow === 'knot' ? 'knot' : 'bow'} /> : <TwineTie y={y} col={col} sd={sd} bow={bow} />}
    </g>
  );
}

const TWINE = ['#A67C4E', '#B8905C', '#8E6B42', '#C2A06A'];

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
}

/** A satin ribbon: a snug band, a knot, two teardrop loops and two forked tails. */
function RibbonTie({ y, col, sd, bow }) {
  const dark = shade(col, -38);
  const light = shade(col, 40);
  const loop = (m) => `M100 ${y + 1} C${100 + m * 9} ${y - 13} ${100 + m * 21} ${y - 11} ${100 + m * 20} ${y + 1} C${100 + m * 19} ${y + 10} ${100 + m * 9} ${y + 8} 100 ${y + 1}Z`;
  const tail = (m, len) => `M${100 + m * 1.5} ${y + 3} L${100 + m * (3 + len * 0.45)} ${y + len} L${100 + m * (3 + len * 0.45 - 4.5)} ${y + len - 3} L${100 + m * (3 + len * 0.45 - 6)} ${y + len + 3} L${100 + m * 0.5} ${y + 5}Z`;
  return (
    <g transform={`translate(${sd * 1.5} 0)`}>
      <path d={`M${100 - 9} ${y} Q100 ${y + 4} ${100 + 9} ${y}`} stroke={col} strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d={`M${100 - 9} ${y - 1.4} Q100 ${y + 2.6} ${100 + 9} ${y - 1.4}`} stroke={light} strokeWidth="1" strokeLinecap="round" fill="none" opacity=".7" />
      {bow === 'bow' && (
        <>
          <path d={tail(-1, 22)} fill={col} stroke={dark} strokeWidth=".6" strokeLinejoin="round" />
          <path d={tail(1, 19)} fill={col} stroke={dark} strokeWidth=".6" strokeLinejoin="round" />
          <path d={loop(-1)} fill={col} stroke={dark} strokeWidth=".7" strokeLinejoin="round" />
          <path d={loop(1)} fill={col} stroke={dark} strokeWidth=".7" strokeLinejoin="round" />
          <path d={`M${100 - 6} ${y - 1} C${100 - 11} ${y - 7} ${100 - 15} ${y - 6} ${100 - 15} ${y}`} stroke={light} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity=".8" />
          <path d={`M${100 + 6} ${y - 1} C${100 + 11} ${y - 7} ${100 + 15} ${y - 6} ${100 + 15} ${y}`} stroke={light} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity=".8" />
        </>
      )}
      {bow === 'knot' && (
        <>
          <path d={tail(-1, 17)} fill={col} stroke={dark} strokeWidth=".6" strokeLinejoin="round" />
          <path d={tail(1, 14)} fill={col} stroke={dark} strokeWidth=".6" strokeLinejoin="round" />
        </>
      )}
      <rect x="96.5" y={y - 3} width="7" height="7" rx="2.6" fill={col} stroke={dark} strokeWidth=".7" />
      <path d={`M98 ${y - 1.2} Q100 ${y - 2.2} 102 ${y - 1.2}`} stroke={light} strokeWidth=".9" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Natural jute twine: two wraps with a twisted look, tied in a loose bow with frayed ends. */
function TwineTie({ y, col, sd, bow }) {
  const dark = shade(col, -30);
  const light = shade(col, 36);
  const strand = (d, w = 2.2) => (
    <>
      <path d={d} stroke={col} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={d} stroke={light} strokeWidth={w * 0.45} fill="none" strokeLinecap="round" strokeDasharray="1.6 1.8" opacity=".85" />
    </>
  );
  const loopL = `M100 ${y + 1} C${100 - 8} ${y - 12} ${100 - 21} ${y - 9} ${100 - 19} ${y + 1} C${100 - 17} ${y + 8} ${100 - 8} ${y + 6} 100 ${y + 1}`;
  const loopR = `M100 ${y + 1} C${100 + 8} ${y - 12} ${100 + 21} ${y - 9} ${100 + 19} ${y + 1} C${100 + 17} ${y + 8} ${100 + 8} ${y + 6} 100 ${y + 1}`;
  const fray = (x, y0, dx) => [0, 1, 2].map((i) => (
    <path key={i} d={`M${x} ${y0} l${dx * (1 + i * 0.9) - dx} ${3 + i * 0.6}`} stroke={dark} strokeWidth=".7" strokeLinecap="round" fill="none" />
  ));
  return (
    <g transform={`translate(${sd * 1.5} 0)`}>
      {strand(`M${100 - 9} ${y - 2.2} Q100 ${y + 1.8} ${100 + 9} ${y - 2.2}`)}
      {strand(`M${100 - 9} ${y + 1.2} Q100 ${y + 5.2} ${100 + 9} ${y + 1.2}`)}
      {bow !== 'band' && (
        <>
          {bow === 'bow' && (
            <>
              {strand(loopL, 1.8)}
              {strand(loopR, 1.8)}
            </>
          )}
          {strand(`M99 ${y + 3} Q${94 - sd * 2} ${y + 14} ${90 - sd * 2} ${y + 23}`, 1.8)}
          {strand(`M101 ${y + 3} Q${106 + sd * 2} ${y + 13} ${110 + sd * 2} ${y + 20}`, 1.8)}
          {fray(90 - sd * 2, y + 23, -1)}
          {fray(110 + sd * 2, y + 20, 1)}
        </>
      )}
      <circle cx="100" cy={y + 1.2} r="3" fill={col} stroke={dark} strokeWidth=".7" />
      <path d={`M98.4 ${y} Q100 ${y - 1} 101.6 ${y}`} stroke={light} strokeWidth=".8" fill="none" strokeLinecap="round" />
    </g>
  );
}

// ---------- a bunch (3 books or more) ----------
function Bunch({ books, genreOf, choices, picked, onPick, k, plain }) {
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
          return <path key={`e${i}`} d={`M${100 + dx * 0.5} ${P.tie} L${100 + dx * 1.2} ${244 + r(`tl${i}`) * 8}`} stroke="#4A8A5C" strokeWidth="2.6" strokeLinecap="round" />;
        })}
      <Wrap P={P} />
      {order.map((h, i) => {
        const g = genreOf(h.book);
        const s = hs * (0.9 + 0.04 * (h.book.myRating || 3));
        const dim = picked && picked !== h.book;
        return (
          <Pick plain={plain} key={`${h.book.title}-${i}`} label={`${h.book.title} by ${h.book.author}`} onPick={() => onPick(h.book)} transform={`translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`} opacity={dim ? 0.4 : 1}>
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
          </Pick>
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

function BudVase({ books, genreOf, choices, picked, onPick, seed, plain }) {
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
          <Pick plain={plain} key={`${b.title}-${i}`} label={`${b.title} by ${b.author}`} onPick={() => onPick(b)} transform={`translate(${spots[i].x} ${spots[i].y})`} opacity={dim ? 0.4 : 1}>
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
          </Pick>
        );
      })}
    </>
  );
}

const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function Stars({ n }) {
  if (!n) return <span className="text-[12.5px] text-ink/55">Not rated</span>;
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-display font-semibold text-ink/80" aria-label={`${n} out of 5 stars`}>
      <span className="tracking-[1px] text-[13px] leading-none" aria-hidden="true">
        <span className="text-moss">{'★'.repeat(n)}</span>
        <span className="text-ink/20">{'★'.repeat(5 - n)}</span>
      </span>
      {n}
    </span>
  );
}

const avgOf = (books) => {
  const rated = books.filter((b) => b.myRating > 0);
  return rated.length ? rated.reduce((t, b) => t + b.myRating, 0) / rated.length : null;
};

function Bouquet({ title, books, genreOf, choices, onOpen }) {
  const n = books.length;
  const seed = hash(title);
  const avg = avgOf(books);
  const Cmp = n < 3 ? BudVase : Bunch;
  const big = n < 3 ? '' : 'translate(100 132) scale(1.1) translate(-100 -132)';
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${title}: ${plural(n, 'book', 'books')}. Open the list.`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="rounded-2xl border border-line bg-white p-2.5 pb-3 text-center min-w-0 cursor-pointer transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-moss"
    >
      <svg viewBox="0 0 200 262" className="block w-full h-auto rounded-xl bg-[#F3EEE3]" aria-hidden="true">
        <g transform={big}>
          <Cmp plain books={books} genreOf={genreOf} choices={choices} picked={null} onPick={() => {}} seed={seed} k={title} />
        </g>
      </svg>
      <p className="mt-2 font-display font-semibold text-[15px] leading-tight">{title}</p>
      <p className="text-[13px] text-ink/65 leading-snug px-1">
        {plural(n, 'book', 'books')}
        {avg ? `, ${avg.toFixed(1)} avg rating` : ''}
      </p>
    </div>
  );
}

/** The books in one bouquet: a bottom sheet on phones, a dialog on larger screens. */
function BunchSheet({ group, genreOf, choices, onClose }) {
  const [hl, setHl] = useState(null);
  const rows = useRef({});
  const list = useMemo(() => [...group.books].sort((a, b) => (a.dateRead?.getTime() || 0) - (b.dateRead?.getTime() || 0)), [group]);
  const seed = hash(group.title);
  const Cmp = group.books.length < 3 ? BudVase : Bunch;
  const big = group.books.length < 3 ? '' : 'translate(100 132) scale(1.1) translate(-100 -132)';
  const avg = avgOf(group.books);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  function flowerTapped(book) {
    setHl((h) => (h === book ? null : book));
    requestAnimationFrame(() => rows.current[list.indexOf(book)]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={`${group.title}: books`}>
      <div className="absolute inset-0 bg-ink/55" onClick={onClose} />
      <div className="relative w-full sm:w-[min(46rem,94vw)] max-h-[88vh] bg-paper sm:rounded-2xl rounded-t-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-line bg-white">
          <div className="min-w-0">
            <h3 className="font-serif text-[22px] leading-tight">{group.title}</h3>
            <p className="text-[13.5px] text-ink/65">
              {plural(group.books.length, 'book', 'books')}
              {avg ? `, ${avg.toFixed(1)} average rating` : ''}
            </p>
          </div>
          <button onClick={onClose} className="shrink-0 -mr-1 p-1.5 rounded-full text-ink/60 hover:text-ink hover:bg-mint" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto sm:overflow-hidden sm:grid sm:grid-cols-[15rem_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)]">
          <div className="p-4 sm:border-r border-line bg-white sm:overflow-y-auto">
            <svg viewBox="0 0 200 262" className="block mx-auto w-40 sm:w-full h-auto rounded-xl bg-[#F3EEE3]" role="group" aria-label="The bouquet. Tap a flower to find its book.">
              <g transform={big}>
                <Cmp books={group.books} genreOf={genreOf} choices={choices} picked={hl} onPick={flowerTapped} seed={seed} k={group.title} />
              </g>
            </svg>
            <p className="mt-2 text-[12.5px] text-ink/60 text-center leading-snug">Tap a flower to find its book.</p>
          </div>

          <ul className="p-3 sm:overflow-y-auto space-y-1.5" aria-label="Books in this bouquet">
            {list.map((b, i) => {
              const g = genreOf(b);
              const on = hl === b;
              return (
                <li key={`${b.title}-${i}`}>
                  <button
                    ref={(el) => (rows.current[i] = el)}
                    onClick={() => setHl((h) => (h === b ? null : b))}
                    aria-pressed={on}
                    className={`w-full flex items-center gap-3 rounded-xl border p-2 text-left transition-colors ${on ? 'border-moss bg-mint' : 'border-line bg-white hover:border-ink/30'}`}
                  >
                    {g ? (
                      <FlowerIcon id={choices[g]} size={44} className="shrink-0 bg-mint rounded-lg" />
                    ) : (
                      <span className="shrink-0 w-[35px] h-11 rounded-lg bg-mint grid place-items-center text-moss">
                        <Sprout className="w-5 h-5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-display font-bold text-[14.5px] leading-snug break-words">{b.title}</span>
                      <span className="block text-[13px] text-ink/70 leading-snug break-words">{b.author}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-ink/60">
                        <Stars n={b.myRating} />
                        {b.dateRead && <span>Finished {fmtDay(b.dateRead)}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Every book you've finished, as one bunch of flowers per season. */
export function Shelf({ books, genreOf, choices }) {
  const [open, setOpen] = useState(null);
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
  const openGroup = bunches.find((j) => j.key === open);
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {bunches.map((j) => (
          <Bouquet key={j.key} title={j.title} books={j.books} genreOf={genreOf} choices={choices} onOpen={() => setOpen(j.key)} />
        ))}
      </div>
      {openGroup && <BunchSheet group={openGroup} genreOf={genreOf} choices={choices} onClose={() => setOpen(null)} />}
    </>
  );
}

export { BunchSheet };
