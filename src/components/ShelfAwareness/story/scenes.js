// The garden scenes behind the Year in Bloom cards. Each one is a drawing made from the reader's own numbers.
// A flower appears only where it stands for a book. No dotted textures and no tight groups of small circles.
import { COUNTRIES, MAP_BOX, mapName } from '../../../lib/worldMap';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const e = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ESC[c]);
const f1 = (n) => Number(n).toFixed(1);

const INK = '#25382F';
const PK = '#D6477A';
const CR = '#FFFDF4';
const G1 = '#3F7D5A';
const G2 = '#5E9A74';
const G3 = '#7FBE91';
const G4 = '#A9D6B2';
const SOFT = 'rgba(37,56,47,.75)';
const FONT = { d: "'Bricolage Grotesque'", n: "'Nunito Sans'" };

const T = (x, y, t, sz, w, fill, a, ff, ex) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${a || 'middle'}" ${ex || ''} style="font:${w || 700} ${sz}px ${FONT[ff || 'n']},sans-serif;fill:${fill || INK}">${e(t)}</text>`;
const L = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c || INK}" stroke-width="${w || 3}" stroke-linecap="round" stroke-linejoin="round" ${x || ''}/>`;
const P = (d, f, x) => `<path d="${d}" fill="${f}" ${x || ''}/>`;
const R = (x, y, w, h, r, f, x2) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${f}" ${x2 || ''}/>`;
// ---- motion ----
// Every scene is still by default: the drawing itself is the finished picture, and motion only plays on the way there.
// That way a shared image, or a reader who prefers no motion, always gets the whole scene.
// mo(kind, start, duration, drawing, extra css). The kinds live in storyCut.css.
const mo = (kind, at, dur, inner, css = '') => `<g class="m m-${kind}" style="--t:${Math.round(at)}ms;--d:${Math.round(dur)}ms;${css}">${inner}</g>`;
const from = (x, y) => `transform-origin:${f1(x)}px ${f1(y)}px;`;
const move = (x, y = 0) => `--x:${f1(x)}px;--y:${f1(y)}px;`;
// attributes that make a line draw itself from its start
const drawn = (at, dur, css = '') => `class="m m-draw" pathLength="1" style="--t:${Math.round(at)}ms;--d:${Math.round(dur)}ms;${css}"`;
// attributes that make the number in a text count up; `steps` is a list of [ms, value]
const count = (at, dur, linear) => `data-count="1" data-at="${Math.round(at)}" data-ms="${Math.round(dur)}"${linear ? ' data-linear="1"' : ''}`;
const steps = (list) => `data-steps="${list.map(([t, v]) => `${Math.round(t)}:${v}`).join(',')}"`;
const head = (id, x, y, z) => `<svg x="${f1(x - z / 2)}" y="${f1(y - z / 2)}" width="${f1(z)}" height="${f1(z)}" viewBox="-30 -30 60 60" overflow="visible" aria-hidden="true"><use href="#hd-${id}"/></svg>`;
const leaf = (x, y, l, w, a, c1, c2) =>
  `<g transform="translate(${f1(x)},${f1(y)}) rotate(${a})">${P(`M0,0 C${l * 0.25},${-w} ${l * 0.75},${-w * 0.9} ${l},0 C${l * 0.75},${w * 0.9} ${l * 0.25},${w} 0,0z`, c1 || G2)}${P(`M0,0 C${l * 0.25},${-w} ${l * 0.75},${-w * 0.9} ${l},0z`, c2 || G3)}${L(`M2,0 H${l * 0.82}`, 'rgba(255,255,255,.35)', 1.4)}</g>`;

// Width of a line of the display face, letter by letter (close enough to lay out signs without measuring in the page).
const wide = (t, sz) => [...String(t)].reduce((w, c) => w + (/[ilj.,:;'’!|I]/.test(c) ? 0.3 : /[ftr\s()-]/.test(c) ? 0.4 : /[mwMW&@]/.test(c) ? 0.88 : /[A-Z]/.test(c) ? 0.69 : 0.57), 0) * sz;
/** Titles are never shortened. This finds the largest type, from `hi` down, at which the whole title fits `w` in `max` lines and `tall` units. */
export const fit = (title, w, max, hi, lo = 8.5, tall = 999) => {
  const words = String(title).trim().split(/\s+/);
  const lay = (sz) => {
    const ls = [''];
    words.forEach((x) => {
      const cur = ls[ls.length - 1];
      const next = cur ? `${cur} ${x}` : x;
      if (!cur || wide(next, sz) <= w) ls[ls.length - 1] = next;
      else ls.push(x);
    });
    return ls;
  };
  const balance = (sz) => {
    // even out the lines, so no line is left with one short word
    const n = lay(sz).length;
    if (n < 2) return lay(sz);
    let best = lay(sz);
    const full = w;
    for (let k = 0.55; k < 1; k += 0.05) {
      w = full * k;
      const t = lay(sz);
      if (t.length === n && t.every((l) => wide(l, sz) <= full)) { best = t; break; }
    }
    w = full;
    return best;
  };
  for (let sz = hi; sz > lo; sz -= 0.5) {
    const ls = lay(sz);
    if (ls.length <= max && ls.length * sz * 1.14 <= tall && ls.every((l) => wide(l, sz) <= w)) return { ls: balance(sz), sz };
  }
  const ls = lay(lo);
  return { ls, sz: Math.min(lo, ...ls.map((l) => (lo * w) / Math.max(1, wide(l, lo)))) };
};
/** Draws fitted lines, centred on (x, y). */
const lines = (f, x, y, fill = INK, a = 'middle') => f.ls.map((l, i) => T(x, y + (i - (f.ls.length - 1) / 2) * f.sz * 1.12 + f.sz * 0.35, l, f1(f.sz), 800, fill, a, 'd')).join('');

// a wooden plant marker; `b` is a small second line
const tagSize = (ft, b) => ({ w: Math.max(62, ...ft.ls.map((l) => wide(l, ft.sz)), b ? wide(b, 12) : 0) + 28, h: ft.ls.length * ft.sz * 1.14 + (b ? 16 : 0) + 17 });
const tag = (x, y, ft, b, rot = 0, o = {}) => {
  const { w, h } = tagSize(ft, b);
  return `<g transform="translate(${f1(x)},${f1(y)}) rotate(${rot})">${P(`M-5,0 h10 v${o.leg || 34} l-5,9 l-5,-9z`, '#B98552')}${R(-w / 2, -h, w, h + 4, 7, '#D9A871')}${R(-w / 2, -h, w, h, 7, '#EBC08B')}${lines(ft, 0, -h + 8.5 + (ft.ls.length * ft.sz * 1.14) / 2)}${b ? T(0, -9.5, b, 12, 700, SOFT) : ''}</g>`;
};
const snail = (x, y, s, flip, c = '#C9774F', c2 = '#8E4A2E') =>
  `<g transform="translate(${f1(x)},${f1(y)}) scale(${flip ? -s : s},${s})">${P('M-26,0 q4,-9 18,-9 h16 q8,0 9,-11 q1,-8 8,-7 q8,2 6,13 q-3,14 -16,14z', '#E9C79A')}${L('M22,-18 l-2,-10 M28,-17 l4,-9', '#E9C79A', 2.4)}<circle cx="-2" cy="-16" r="15" fill="${c}"/>${L('M-2,-16 q4,-5 7,0 q1,8 -8,8 q-10,-2 -8,-12 q4,-10 14,-7', c2, 2.4)}</g>`;
const butterfly = (x, y, s, r, c, c2) =>
  `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})">${P('M0,0 C-6,-18 -24,-18 -22,-4 C-21,4 -8,5 0,0z M0,0 C6,-18 24,-18 22,-4 C21,4 8,5 0,0z', c)}${P('M0,0 C-10,2 -18,10 -12,15 C-6,18 -1,9 0,0z M0,0 C10,2 18,10 12,15 C6,18 1,9 0,0z', c2)}${L('M0,-6 V9 M0,-6 l-4,-8 M0,-6 l4,-8', INK, 1.8)}</g>`;
const cloud = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${P('M-34,10 q-14,-2 -10,-14 q5,-9 15,-6 q6,-16 24,-13 q12,2 14,13 q16,-6 22,6 q3,12 -10,14z', '#fff', 'opacity=".85"')}</g>`;
const grass = (x, y, s = 1, c = G2) => L(`M${x},${y} q${-1 * s},${-9 * s} ${-6 * s},${-13 * s} M${x},${y} v${-15 * s} M${x},${y} q${1 * s},${-9 * s} ${6 * s},${-12 * s}`, c, 2.6 * s);

const songbird = (x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})">${L('M-5,-6 V-1 M4,-6 V-1 M-9,-1 H-3 M0,-1 H6', '#B9772F', 2.4)}${P('M-20,-41 C-26,-41 -30,-39 -32,-36 C-28,-35 -24,-35 -20,-35z', '#F5BE3E')}${P('M-20,-36 C-25,-35 -27,-34 -28,-31 C-25,-30 -22,-30 -19,-32z', '#E5A42B')}${P('M-23,-35 C-23,-45 -15,-50 -7,-49 C2,-48 6,-41 12,-35 C20,-28 27,-21 33,-17 L52,-11 C55,-9 54,-5 50,-5 L30,-6 C22,-3 12,-2 2,-3 C-12,-4 -22,-12 -23,-23 C-23.6,-28 -23,-31 -23,-35z', '#5B8FC7')}${P('M-23.2,-26 C-16,-30 -9,-26 -5,-18 C-2,-11 4,-6 12,-3.2 C8,-2.6 5,-2.7 2,-3 C-12,-4 -22.6,-12 -23.2,-26z', '#FBE3C0')}${P('M-1,-27 C8,-29 16,-22 24,-15 C29,-11 34,-10 38,-9 C25,-5 9,-7 2,-14 C-3,-18 -4,-24 -1,-27z', '#3F6EA3')}<circle cx="-12.5" cy="-39" r="2.9" fill="${INK}"/><circle cx="-13.5" cy="-40" r="1" fill="#fff"/></g>`;

const frame = (inner, label, h = 340) => `<svg viewBox="0 0 400 ${h}" width="100%" style="display:block" role="img" aria-label="${e(label)}">${inner}</svg>`;

// ---------------------------------------------------------------- the binge: one flower per book, in a fenced bed
export function bingeScene(b) {
  const H = 262;
  const n = b.plants.length;
  const by = 214;
  const lx = 38;
  const rx = 362;
  const step = n > 1 ? (rx - lx) / (n - 1) : 0;
  const sz = n > 1 ? Math.max(26, Math.min(48, step * 1.4)) : 60;
  const stagger = n > 1 && step < sz * 0.85;
  let s = R(0, 0, 400, H, 0, '#BFE3EE') + mo('slide', 300, 2500, '<circle cx="352" cy="46" r="24" fill="#FFC557"/>', `${move(-330)}--e:linear;`) + P('M0,150 q100,-34 210,-12 q110,18 190,-8 V262 H0z', G4);
  for (let x = 6; x < 400; x += 32) s += P(`M${x},214 v-62 l10,-11 l10,11 v62z`, CR);
  s += R(0, 166, 400, 8, 0, '#F1EAD6') + R(0, 194, 400, 8, 0, '#F1EAD6');
  s += R(0, 206, 400, 56, 0, '#8A5F3E') + R(0, 206, 400, 7, 0, '#A2754F');
  // Books bloom on the day they were finished, while the sun crosses the sky.
  const when = [];
  b.plants.forEach((p, i) => when.push(Math.max(300 + (p.at ?? i / Math.max(1, n - 1)) * 2300, i ? when[i - 1] + 80 : 0)));
  let sum = 0;
  s += T(24, 72, b.n, 74, 800, INK, 'start', 'd', `letter-spacing="-2" ${steps(b.plants.map((p, i) => [when[i] + 450, (sum += p.vols)]))}`);
  const nx = 24 + String(b.n).length * 41 + 12;
  s += T(nx, 45, b.n === 1 ? 'book' : 'books', 23, 800, PK, 'start', 'd') + T(nx, 70, `in ${b.days} ${b.days === 1 ? 'day' : 'days'}`, 23, 800, INK, 'start', 'd');
  b.plants.forEach((p, i) => {
    const x = n > 1 ? lx + i * step : 200;
    const h = 44 + p.pct * 66 - (stagger && i % 2 ? 18 : 0);
    const y = by - h;
    const t = when[i];
    s += `${L(`M${f1(x)},${by} V${f1(y + 6)}`, G1, 4, drawn(t, 480))}${mo('sprout', t + 260, 380, leaf(x, by - h * 0.3, sz * 0.5, sz * 0.18, i % 2 ? -36 : -144), from(x, by - h * 0.3))}${mo('bloom', t + 380, 520, head(p.flower, x, y, sz))}${p.vols > 1 ? mo('bloom', t + 700, 320, R(x + sz * 0.1, y - sz * 0.72, 30, 18, 9, PK) + T(x + sz * 0.1 + 15, y - sz * 0.72 + 13.5, `\u00d7${p.vols}`, 12, 800, '#fff', 'middle', 'd')) : ''}`;
  });
  s += T(20, 246, b.from, 14, 800, '#FBE3C0', 'start', 'd') + T(380, 246, b.to, 14, 800, '#FBE3C0', 'end', 'd') + L('M96,241 H304', 'rgba(251,227,192,.4)', 2.4, drawn(300, 2500, '--e:linear;'));
  return frame(s, `${b.n} books finished between ${b.from} and ${b.to}, one flower for each. A taller stem is a longer book.`, H);
}

// ---------------------------------------------------------------- shelf time: a snail race, one snail per genre
export function snailScene(rows) {
  const lane = 72; // the name gets its own line, with clear grass between it and the tallest part of the snail
  const top = 4;
  const H = top + rows.length * lane + 6;
  const shells = [['#D9794F', '#9A4B2B'], ['#E3A93C', '#A8741B'], ['#D6477A', '#962D53'], ['#5B8FC7', '#355F8D'], ['#8E77C2', '#5F4A92']];
  let s = R(0, 0, 400, H, 0, '#9CCB9C');
  rows.forEach((r, i) => {
    const y = top + i * lane;
    if (i % 2) s += R(0, y, 400, lane, 0, '#8FC191');
    const x0 = 46;
    const end = Math.max(x0 + (r.pct / 100) * 272, x0 + 16);
    // Same speed for everyone, so the longest wait is also the longest crawl.
    const t = ((end - x0) / 272) * 3000;
    const gy = y + 62;
    s += L(`M22,${gy} H${f1(end - 14)}`, 'rgba(255,255,255,.62)', 7, drawn(400, t, '--e:linear;'));
    s += mo('slide', 400, t, `${mo('crawl', 400, 375, snail(end, gy + 3, 0.95, 0, shells[i % 5][0], shells[i % 5][1]), `--n:${Math.max(1, Math.round(t / 375))};${from(end + 30, gy)}`)}${T(end + 36, gy - 2, parseInt(r.count, 10), 17, 800, INK, 'start', 'd', count(400, t, 1))}`, `${move(x0 - end)}--e:linear;`);
    s += T(22, y + 24, r.label, 16, 800, INK, 'start', 'd');
  });
  return frame(s, `A snail race. ${rows.map((r) => `${r.label}: ${r.count}`).join('. ')}`, H);
}

// ---------------------------------------------------------------- fastest finishes: seed packets on a potting bench
export function packetScene(items, coverOf) {
  const cols = [['#F28CA9', '#D6477A'], ['#8CC7E8', '#4A86B5'], ['#F7C65B', '#D9982A'], ['#9BCFA6', '#4E8F6B'], ['#C3AFE6', '#7E62B8']];
  const showCovers = items.every((it) => coverOf(it));
  const w = 112;
  const h = 158;
  const top = items.length > 3 ? 3 : items.length;
  const H = items.length > 3 ? 352 : 192;
  const pos = items.map((_, i) => {
    const row = i < top ? 0 : 1;
    const inRow = row ? items.length - top : top;
    const k = row ? i - top : i;
    return [200 + (k - (inRow - 1) / 2) * 124, row ? 178 : 14];
  });
  let s = R(0, 0, 400, H, 0, '#C98F5E');
  for (let y = 0; y < H; y += 59) s += R(0, y, 400, 2.5, 0, '#A9703F') + L(`M${30 + ((y * 7) % 200)},${y + 30} q30,-6 70,0`, '#B97F4E', 2);
  items.forEach((it, i) => {
    const [cx, y] = pos[i];
    const [c, d] = cols[i % 5];
    const x = cx - w / 2;
    const cv = showCovers ? coverOf(it) : null;
    const ft = fit(it.title, w - 20, 3, 12, 7, 29);
    // Dealt in order, quickest first. Then each one sprouts in proportion to the days it took.
    const land = 200 + i * 190;
    const t = 200 + items.length * 190 + 350;
    const grow = 260 + (it.days / Math.max(...items.map((x) => x.days))) * 800;
    const art = cv
      ? `<g class="m m-slide" style="--t:${land + 330}ms;--d:420ms;--y:16px"><image href="${cv}" x="${f1(cx - 25)}" y="${y + 22}" width="50" height="75" preserveAspectRatio="xMidYMid slice"/><rect x="${f1(cx - 25)}" y="${y + 22}" width="50" height="75" rx="2" fill="none" stroke="rgba(37,56,47,.25)"/></g>`
      : L(`M${f1(cx)},${y + 94} V${y + 54}`, G2, 4, drawn(t, grow)) + mo('sprout', t + grow * 0.35, 300, leaf(cx, y + 87, 22, 8, -30) + leaf(cx, y + 87, 22, 8, -150), from(cx, y + 87)) + mo('bloom', t + grow * 0.8, 480, head(it.flower, cx, y + 50, 52));
    s += mo('deal', land, 420, `<g transform="rotate(${[-2, 1.4, -1.2, 1.8, -1.6][i % 5]} ${f1(cx)} ${y + h / 2})">${R(x + 3, y + 5, w, h, 4, 'rgba(60,34,14,.28)')}${R(x, y, w, h, 4, CR)}${P(`M${f1(x)},${y + 16} v-12 q0,-4 4,-4 h${w - 8} q4,0 4,4 v12z`, d)}${L(`M${f1(x + 6)},${y + 8} H${f1(x + w - 6)}`, 'rgba(255,255,255,.55)', 1.6)}${art}${lines(ft, cx, y + 113.5)}${P(`M${f1(x)},${y + h - 27} h${w} v23 q0,4 -4,4 h-${w - 8} q-4,0 -4,-4z`, c)}${T(cx, y + h - 8.5, `${it.days} ${it.days === 1 ? 'day' : 'days'}`, 15, 800, INK, 'middle', 'd')}</g>`, `--x:${i % 2 ? 70 : -70}px;--r:${i % 2 ? 16 : -16}deg;`);
  });
  return frame(s, items.map((it) => `${it.title}: ${it.days} days`).join('. '), H);
}

// ---------------------------------------------------------------- book hangover: a seedling in a giant's shade
export function shadowScene(h) {
  let s = `<defs><linearGradient id="sk1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3B8"/><stop offset="1" stop-color="#FFF6DF"/></linearGradient></defs>${R(0, 0, 400, 340, 0, 'url(#sk1)')}`;
  s += '<circle cx="34" cy="38" r="58" fill="#FFD27A" opacity=".55"/><circle cx="34" cy="38" r="40" fill="#FFC557"/>';
  s += P('M0,214 q90,-46 200,-14 q110,30 200,-12 v152 H0z', G4) + P('M0,246 q120,-34 230,-8 q90,20 170,-6 v108 H0z', G3);
  let d = '';
  const q = (a, k) => `${f1(312 + Math.cos(a) * 76 * k)},${f1(284 + Math.sin(a) * 27 * k)}`;
  for (let i = 0; i < 18; i++) {
    const a0 = (i / 18) * Math.PI * 2;
    const a1 = ((i + 0.5) / 18) * Math.PI * 2;
    const a2 = ((i + 1) / 18) * Math.PI * 2;
    d += `${i ? '' : `M${q(a0, 0.8)}`}Q${q(a0 + 0.09, 1.02)} ${q(a1, 1.06)} Q${q(a2 - 0.09, 1.02)} ${q(a2, 0.8)}`;
  }
  // First the giant blooms, then its shadow reaches the seedling, and only then does the seedling droop.
  s += mo('widen', 1350, 800, P('M126,298 L250,276 v14 L132,306z', G1, 'opacity=".42"') + P(`${d}z`, G1, 'opacity=".42"'), from(128, 300));
  s += mo('grow', 250, 750, P('M116,300 C112,240 122,190 128,130 L144,130 C138,190 132,240 138,300z', G2) + L('M122,296 C120,240 129,190 134,134', G3, 3), from(127, 300));
  s += mo('sprout', 550, 450, leaf(125, 248, 82, 26, -158), from(125, 248)) + mo('sprout', 670, 450, leaf(130, 214, 78, 25, -24), from(130, 214)) + mo('sprout', 790, 450, leaf(130, 176, 56, 18, -150), from(130, 176)) + mo('bloom', 800, 700, head(h.flower, 134, 92, 170)) + P('M96,304 q30,-16 64,0z', '#8A5F3E');
  s += P('M286,290 q24,-14 50,0z', '#8A5F3E');
  let sd = L('M311,284 C310,256 306,238 316,226 q10,-10 20,-2', G2, 5) + leaf(310, 268, 26, 9, -150) + leaf(310, 260, 24, 8, -28);
  sd += P('M334,214 q15,2 14,16 q-2,11 -12,10 q-9,-3 -8,-14 q1,-8 6,-12z', G3) + P('M336,239 q5,8 9,1 q2,-5 -1,-8 q-4,8 -8,7z', '#F5BE3E');
  s += mo('grow', 500, 600, mo('droop', 2000, 900, sd, `--r:-26deg;${from(311, 284)}`), from(311, 284));
  const a = fit(h.first, 108, 4, 14, 10);
  s += mo('stake', 1150, 380, tag(Math.max(62, tagSize(a, '5 out of 5').w / 2 + 9), 288, a, '5 out of 5', -4)) + mo('stake', 2350, 380, tag(226, 300, fit('The next one', 110, 1, 14), `${h.nextRating} out of 5`, 3));
  return frame(s, `A giant flower marked ${h.first}, 5 out of 5, casts its shadow over a small seedling marked the next one, ${h.nextRating} out of 5.`);
}

// ---------------------------------------------------------------- bookends: a prize pumpkin and a tiny one
export function pumpkinScene(b) {
  const pumpkin = (cx, by, r) => {
    const w = r * 1.22;
    const lobe = (dx, rw, c) => `<ellipse cx="${f1(cx + dx * w)}" cy="${f1(by - r * 0.86)}" rx="${f1(rw * w)}" ry="${f1(r * 0.86)}" fill="${c}"/>`;
    return `<ellipse cx="${cx}" cy="${by}" rx="${f1(w * 1.04)}" ry="${f1(r * 0.13 + 2)}" fill="rgba(37,56,47,.2)"/>${lobe(-0.6, 0.4, '#D9752F')}${lobe(0.6, 0.4, '#D9752F')}${lobe(-0.36, 0.42, '#E88A3B')}${lobe(0.36, 0.42, '#E88A3B')}${lobe(0, 0.36, '#F49E4C')}${L(`M${f1(cx - w * 0.1)},${f1(by - r * 1.5)} q${f1(-w * 0.13)},${f1(r * 0.4)} ${f1(-w * 0.06)},${f1(r * 0.8)}`, 'rgba(255,255,255,.4)', Math.max(2, r * 0.055))}${P(`M${f1(cx - r * 0.12)},${f1(by - r * 1.66)} q${f1(r * 0.04)},${f1(-r * 0.22)} ${f1(-r * 0.06)},${f1(-r * 0.34)} l${f1(r * 0.2)},${f1(-r * 0.05)} q${f1(r * 0.12)},${f1(r * 0.18)} ${f1(r * 0.12)},${f1(r * 0.4)}z`, G1)}`;
  };
  const R0 = 104;
  const r1 = Math.max(17, R0 / Math.sqrt(b.longest.pages / b.shortest.pages));
  let s = R(0, 0, 400, 340, 0, '#FBE7BE') + P('M0,176 q110,-44 220,-14 q100,24 180,-10 V340 H0z', '#C9D79A') + P('M0,238 q130,-20 230,-6 q90,12 170,-6 V340 H0z', '#A5C27C');
  // show bunting
  const flags = ['#D6477A', '#5B8FC7', '#F5BE3E', '#5E9A74', '#D6477A', '#5B8FC7', '#F5BE3E', '#5E9A74'];
  s += L('M-4,6 Q200,36 404,6', '#8A5F3E', 2.4);
  flags.forEach((c, i) => {
    const t = (i + 0.5) / 8;
    const x = -4 + t * 408;
    const y = 6 + 2 * t * (1 - t) * 30;
    s += mo('hang', 150 + i * 70, 420, P(`M${f1(x - 12)},${f1(y)} h24 l-12,25z`, c), from(x, y));
  });
  const by = 262;
  // Both start the same size. One stops, and the other keeps on swelling.
  s += mo('swell', 500, 1700, pumpkin(246, by, R0) + L('M252,72 C282,58 316,70 334,96 C346,114 362,120 374,112 q8,-8 0,-14 q-8,-2 -8,6', G1, 4) + leaf(296, 66, 42, 17, -34) + leaf(338, 102, 38, 15, 62), `--s:${(r1 / R0).toFixed(3)};${from(246, by)}`);
  // rosette
  s += mo('stamp', 2250, 420, `<g transform="translate(300,170)">${P('M-10,10 l-10,42 l13,-8 l7,12 l5,-46z', '#A82D5B')}${P('M10,10 l10,42 l-13,-8 l-7,12 l-5,-46z', '#C23668')}${P(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const k = i % 2 ? 22 : 28; return `${i ? 'L' : 'M'}${f1(Math.cos(a) * k)},${f1(Math.sin(a) * k)}`; }).join('') + 'z', PK)}<circle r="18" fill="${CR}"/>${T(0, 6.5, '1st', 17, 800, PK, 'middle', 'd')}</g>`, from(300, 170));
  s += mo('bloom', 300, 400, pumpkin(72, by, r1), from(72, by));
  const sg = (x, it, ms) => {
    const ft = fit(it.title, 150, 2, 14, 9.5);
    const w = Math.max(100, ...ft.ls.map((l) => wide(l, ft.sz))) + 28;
    const h = 34 + ft.ls.length * ft.sz * 1.14;
    const y = 333 - h;
    return R(x - w / 2, y + 3, w, h, 8, '#D9A871') + R(x - w / 2, y, w, h, 8, '#EBC08B') + lines(ft, x, y + 9 + (ft.ls.length * ft.sz * 1.14) / 2) + T(x, y + h - 10, `${it.pages.toLocaleString('en-US')} pages`, 13, 700, SOFT, 'middle', 'n', count(500, ms));
  };
  s += sg(95, b.shortest, 250) + sg(294, b.longest, 1700);
  return frame(s, `A tiny pumpkin for ${b.shortest.title}, ${b.shortest.pages} pages, beside a prize pumpkin for ${b.longest.title}, ${b.longest.pages} pages.`);
}

// ---------------------------------------------------------------- devoted fan: a bench with their name on it, and their books on the seat
export function benchScene(f) {
  const seat = 238;
  const books = f.books;
  const mx = Math.max(...books.map((b) => b.pages));
  // thickness follows page count, then the whole pile is fitted to the space above the seat
  // a title that needs two lines gets a spine thick enough to hold them
  const WIDE = 192;
  const two = books.map((b) => wide(b.title || '', 9) > 128);
  const raw = books.map((b, i) => Math.max(15 + (b.pages / mx) * 17, two[i] ? 23 : 0));
  const k = Math.min(1.12, 196 / raw.reduce((a, x) => a + x, 0));
  let s = R(0, 0, 400, 340, 0, '#D3EBDD') + P('M0,196 q100,-34 210,-10 q110,20 190,-8 V340 H0z', G4) + P('M0,284 q200,-14 400,0 v56 H0z', G3);
  // a tree leaning over the bench
  s += P('M-30,306 C2,292 8,220 4,150 C2,110 -4,80 -10,60 L22,60 C28,130 26,220 36,274 C42,292 56,298 72,303 C40,300 10,302 -30,306z', '#8A5F3E') + P('M-20,-10 H150 q14,26 -10,42 q4,30 -28,34 q-14,22 -42,12 q-22,18 -46,6 q-14,8 -24,4z', '#4E8F6B') + P('M-20,-10 H112 q8,20 -14,30 q-2,22 -28,22 q-16,16 -38,8 q-16,10 -32,2z', '#69AB82');
  // the bench
  const wood = (y, h, c) => R(56, y, 316, h, 5, c);
  s += R(76, 166, 11, 134, 3, '#7A4E34') + R(341, 166, 11, 134, 3, '#7A4E34');
  s += wood(170, 17, '#C98F5E') + wood(194, 17, '#D29A69');
  const nm = fit(f.author, 166, 1, 15, 8);
  s += wood(seat, 14, '#E0AA78') + wood(seat + 14, 6, '#B97F4E') + R(70, seat + 18, 13, 52, 3, '#8A5F3E') + R(345, seat + 18, 13, 52, 3, '#8A5F3E');
  // the pile
  let y = seat;
  const cx = 154;
  const cols = [CR, '#8CC7E8', '#F7C65B', '#9BCFA6', '#C3AFE6'];
  const lay = Math.min(210, 1500 / books.length); // one book lands at a time, first read at the bottom
  books.forEach((b, i) => {
    const h = raw[i] * k;
    y -= h;
    const w = two[i] ? WIDE : 178 - ((i * 37) % 22);
    const x = cx - w / 2 + (((i * 53) % 15) - 7);
    const loved = b.rating === 5;
    const c = loved ? '#F28CA9' : cols[i % 5];
    // one line whenever it can be read, two when the title is long
    const one = fit(b.title || '', w - 38, 1, Math.min(14.5, h * 0.62), 9);
    const ft = one.ls.length === 1 && one.sz >= 9 ? one : fit(b.title || '', w - 38, 2, 12, 6.5, h - 4);
    s += mo('drop', 250 + i * lay, 400, `${R(x, y, w, h - 1, 3.5, c)}${R(x + 7, y, 4, h - 1, 0, 'rgba(37,56,47,.18)')}${R(x + w - 11, y, 4, h - 1, 0, 'rgba(37,56,47,.18)')}${lines(ft, x + w / 2, y + h / 2 - 0.5)}`, `--y:${f1(-y - 40)}px;`);
  });
  const piled = 250 + books.length * lay + 250;
  // a cat, asleep on the other end
  s += mo('curl', piled, 800, `<g transform="translate(300,${seat})">${P('M-46,0 C-54,-34 -22,-48 8,-44 C38,-40 50,-22 46,0z', '#E9A45B')}${P('M-46,0 C-50,-24 -34,-36 -18,-34 C-26,-20 -22,-6 -8,0z', '#F3B975')}${P('M-52,-14 l-2,-19 l12,8 q8,-3 15,0 l11,-9 l0,20 q2,18 -18,18 q-19,0 -18,-18z', '#F3B975')}${L('M-46,-10 q3,3 7,0 M-32,-10 q3,3 7,0', INK, 2)}${L('M-38,-5 h4', '#C9774F', 2.4)}${L('M44,-4 q14,2 8,-12', '#E9A45B', 8)}${L('M8,-42 q4,8 0,14 M22,-38 q4,8 1,13', '#C9834A', 3.4)}</g>`, from(300, seat));
  s += mo('drift', piled + 800, 900, T(338, 178, 'z', 16, 800, INK, 'middle', 'd', 'opacity=".55"'), move(-12, 22)) + mo('drift', piled + 1150, 900, T(350, 164, 'z', 12, 800, INK, 'middle', 'd', 'opacity=".55"'), move(-18, 30));
  // the brass plate on the front of the seat
  s += mo('swing', 150, 1500, L('M120,258 v12 M300,258 v12', '#7A4E34', 2.4) + R(116, 268, 188, 40, 8, '#D9A33A') + R(119, 271, 182, 34, 6, '#F5CF6B') + lines(nm, 210, 282) + T(210, 300, 'reserved', 11.5, 700, SOFT), from(210, 256));
  return frame(s, `A garden bench reserved for ${f.author}, with a pile of their books on the seat: ${books.map((b) => b.title).join(', ')}. Pink spines were rated 5 out of 5.`);
}

// ---------------------------------------------------------------- comeback: a seed that waited for the right day
// The weather matches the month the book was really finished: snow in winter, falling leaves in autumn, rain otherwise.
export function seedScene(c) {
  const when = [11, 0, 1].includes(c.month) ? 'snow' : [8, 9, 10].includes(c.month) ? 'leaves' : 'rain';
  const snowy = when === 'snow';
  const sky = { snow: ['#CFE4EC', '#E3F0F3'], leaves: ['#FBE3C4', '#FDF0DC'], rain: ['#C9E3EE', '#DDEFF4'] }[when];
  let s = R(0, 0, 400, 340, 0, sky[0]) + P('M0,84 q70,-30 150,-10 q120,28 250,-8 v60 H0z', sky[1]);
  if (snowy) s += L('M44,92 V44 M44,66 l-14,-14 M44,58 l13,-14 M78,86 V54 M78,72 l11,-11 M78,66 l-9,-10', '#9DB6BE', 3.4);
  if (when === 'rain') s += cloud(66, 34, 0.95) + cloud(214, 26, 0.8);
  if (when === 'leaves') s += L('M40,112 V54 M40,82 l-15,-15 M40,72 l15,-17', '#8A5F3E', 5) + leaf(40, 56, 24, 8, -92, '#D9713A', '#E8925A') + leaf(26, 68, 22, 8, -140, '#E0A03A', '#EDBB62') + leaf(54, 56, 22, 8, -44, '#C9542F', '#DE7A54');
  const bit = {
    snow: (x, y, r) => [0, 60, 120].map((a) => `<path d="M${-r},0 H${r}" transform="translate(${x},${y}) rotate(${a})" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`).join(''),
    leaves: (x, y, r, i) => leaf(x, y, r * 2.8, r * 0.8, [35, -20, 70, 10][i % 4], ['#D9713A', '#E0A03A', '#C9542F'][i % 3], ['#E8925A', '#EDBB62', '#DE7A54'][i % 3]),
    rain: (x, y, r) => L(`M${x},${y - r} l-3,${r * 2}`, '#6FA9C4', 3),
  }[when];
  // It keeps falling while the days count up. Nothing shows above ground until they have all passed.
  s += [[60, 0], [150, 260], [262, 90], [336, 400], [96, 620], [212, 760], [300, 940], [28, 1050], [180, 1200]].map(([x, t], i) => mo('snow', 100 + t, when === 'rain' ? 700 : 1100, bit(x, 0, 6, i))).join('');
  // a few last ones, still in the air when the sign goes up
  s += [[118, 34, 7], [372, 40, 7], [18, 26, 5.5], [232, 20, 5.5]].map(([x, y, q], i) => mo('slide', 1500 + i * 130, 900, bit(x, y + (when === 'rain' ? 44 : 0), q, i), `${move(-8, -y - 60)}--e:linear;`)).join('');
  s += mo('slide', 3000, 500, tag(196, 90, fit(c.title, 116, 4, 14, 10), '', -5), `${move(0, 74)}--e:cubic-bezier(.3,1.4,.5,1);`);
  s += P('M0,122 q100,-14 200,0 q100,12 200,-4 V340 H0z', '#7A4E34') + P('M0,232 q110,-16 210,2 q100,16 190,-4 V340 H0z', '#694027') + P('M0,300 q120,-12 220,2 q90,12 180,-4 V340 H0z', '#573319');
  s += snowy
    ? P('M0,112 q40,-12 90,-4 q60,-12 110,2 q50,-8 90,-2 q14,2 26,-4 q40,-8 84,2 v22 q-30,12 -60,3 q-30,14 -64,3 q-34,12 -72,2 q-38,12 -76,1 q-40,11 -76,0 q-30,6 -52,-1z', '#fff')
    : P('M0,114 q100,-14 200,0 q100,12 200,-4 v18 q-100,16 -200,4 q-100,-14 -200,0z', G2) + [18, 104, 150, 246, 352, 384].map((x, i) => grass(x, 119 + (i % 2) * 2, 0.8, G1)).join('');
  s += P('M26,270 q6,-14 22,-11 q16,3 13,14 q-4,9 -20,8 q-16,-1 -15,-11z', '#8F6A50') + P('M204,312 q8,-11 24,-7 q12,5 7,13 q-7,7 -20,5 q-13,-3 -11,-11z', '#7D5A42') + P('M352,208 q7,-9 19,-5 q9,5 5,12 q-6,6 -16,4 q-10,-4 -8,-11z', '#96715A');
  s += T(128, 224, c.big, 100, 800, '#FBE3C0', 'middle', 'd', `letter-spacing="-3" ${count(200, 1900, 1)}`) + T(128, 252, c.unit, 19, 800, '#F0CDA2', 'middle', 'd');
  s += mo('nudge', 2200, 900, L('M52,314 q16,-16 32,0 q16,14 32,0 q10,-9 20,-4', '#E79A93', 11) + L('M92,319 q3,3 8,3', '#C9756E', 2.4) + L('M130,309 q3,3 6,1', INK, 2.2));
  // roots first, then the shoot
  s += [['M305,226 C303,250 309,272 304,306', 4.4], ['M304,244 C292,254 284,262 268,268', 3.2], ['M306,250 C320,258 330,264 344,280', 3.2], ['M305,268 C294,278 290,288 280,298', 2.6], ['M306,276 C316,284 320,294 330,304', 2.6]].map(([d, w], i) => L(d, '#EBD3AE', w, drawn(300 + i * 300, 1300))).join('');
  s += mo('grow', 2150, 700, P('M301,214 C298,160 299,110 302,66 h6 C311,110 312,160 309,214z', G2), from(305, 214)) + mo('sprout', 2600, 450, leaf(304, 106, 40, 13, -150), from(304, 106)) + mo('sprout', 2700, 450, leaf(306, 100, 42, 13, -32), from(306, 100)) + mo('bloom', 2700, 650, head(c.flower, 305, 44, 78));
  // the seed itself, split open where the shoot came out
  s += P('M305,204 C288,206 280,217 284,227 C288,236 298,236 304,229 C300,221 301,212 305,204z', '#D98A4E') + P('M305,204 C322,206 330,217 326,227 C322,236 312,236 306,229 C310,221 309,212 305,204z', '#EDA868') + L('M317,212 q5,6 3,13', '#B86C36', 2);
  return frame(s, `A seed spent ${c.big} ${c.unit}, then came up as a flower marked ${c.title}.`);
}

// ---------------------------------------------------------------- time jump: a frog leaping between two lily pads
export function frogScene(j, coverOf) {
  const early = j.from.year <= j.to.year ? j.from : j.to;
  const late = early === j.from ? j.to : j.from;
  const back = j.to.year < j.from.year; // leaping back in time goes right to left
  const both = coverOf(j.from) && coverOf(j.to);
  let s = R(0, 0, 400, 340, 0, '#BFE3DC') + P('M0,120 q90,-40 200,-14 q110,24 200,-12 V200 H0z', G4) + P('M0,160 q100,-20 200,-6 q110,14 200,-6 V340 H0z', '#6DB0C4') + P('M0,232 q110,-14 210,2 q100,12 190,-4 V340 H0z', '#5B9FB6');
  s += L('M150,204 h34 M214,226 h26 M176,292 h40 M34,206 h22 M346,208 h24', 'rgba(255,255,255,.45)', 3);
  const reed = (x, y, h) => L(`M${x},${y} V${y - h}`, G1, 3.5) + R(x - 5, y - h - 26, 10, 30, 5, '#8A5F3E') + leaf(x, y, h * 0.8, 6, -74, G1, G2);
  s += reed(18, 194, 70) + reed(382, 196, 78) + reed(368, 200, 50);
  const T0 = 700; // the leap starts
  const LEAP = 1150;
  const land = T0 + LEAP;
  const perch = (it) => (both ? 170 : 220 - tagSize(fit(it.title, 100, 4, 14, 9.5)).h); // top of the cover or the sign
  const pad = (x, it) => {
    const y = 262;
    const to = it === j.to;
    let p = `<ellipse cx="${x}" cy="${y + 7}" rx="72" ry="21" fill="rgba(20,60,76,.25)"/><ellipse cx="${x}" cy="${y}" rx="72" ry="21" fill="#5DA46F"/><ellipse cx="${x}" cy="${y - 3}" rx="66" ry="17" fill="#79BE86"/>${P(`M${x},${y - 3} L${x + 34},${y + 17} L${x + 58},${y + 10}z`, '#5B9FB6')}${L(`M${x},${y - 3} l-52,-5 M${x},${y - 3} l-36,12 M${x},${y - 3} l40,-11`, 'rgba(255,255,255,.3)', 1.8)}`;
    if (both) p += R(x - 27 + 3, y - 86, 56, 84, 4, 'rgba(20,60,76,.25)') + `<image href="${coverOf(it)}" x="${x - 28}" y="${y - 90}" width="56" height="84" preserveAspectRatio="xMidYMid slice"/><rect x="${x - 28}" y="${y - 90}" width="56" height="84" rx="2" fill="none" stroke="rgba(37,56,47,.3)"/>`;
    else p += tag(x, y - 42, fit(it.title, 100, 4, 14, 9.5), '', 0, { leg: 30 });
    // the pad it leaves rocks at take-off; the pad it reaches dips and sends out a ripple
    const ripple = to ? [0, 180].map((d) => `<g class="m m-ripple" style="--t:${land + d}ms;--d:900ms;${from(x, y + 4)}"><ellipse cx="${x}" cy="${y + 4}" rx="80" ry="25" fill="none" stroke="#fff" stroke-width="3"/></g>`).join('') : '';
    const yr = R(x - 38, 291, 76, 32, 16, to ? PK : CR) + T(x, 313, it.year, 19, 800, to ? '#fff' : INK, 'middle', 'd');
    return ripple + mo('dip', to ? land - 40 : T0 - 40, to ? 700 : 500, p, `--y:${to ? 8 : 5}px;`) + (to ? mo('bloom', land, 420, yr) : yr);
  };
  s += pad(86, early) + pad(314, late);
  const [xa, xb] = back ? [314, 86] : [86, 314];
  const [ya, yb] = [perch(j.from), perch(j.to)];
  const peak = 52;
  // The trail and the frog share one parabola, so the line follows it exactly.
  s += L(`M${xa},${ya - 18} Q200,${f1(2 * peak - (ya + yb) / 2 + 18)} ${xb},${yb - 18}`, 'rgba(255,255,255,.8)', 5, drawn(T0, LEAP, '--e:linear;'));
  const leg = '#4E8F55';
  const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="9.5" fill="#6DB55F"/><circle cx="${x + 1}" cy="${y - 1}" r="6" fill="#fff"/><circle cx="${x + 3}" cy="${y - 1}" r="3.2" fill="${INK}"/>`;
  const leaping = `<g transform="translate(0,-18)">${L('M-22,6 L-52,2 L-40,18 L-64,28', leg, 9)}${L('M-64,28 l-10,-3 M-64,28 l-8,6', leg, 4)}${P('M-34,8 C-34,-16 -8,-24 14,-22 C36,-20 44,-6 38,4 C30,18 -28,24 -34,8z', '#6DB55F')}${P('M-26,12 C-8,20 24,16 38,4 C34,18 -14,26 -26,12z', '#E6EFB4')}${L('M16,10 L34,24 L46,18', leg, 7)}${L('M46,18 l8,-3 M46,18 l7,4', leg, 3.6)}${eye(22, -23)}${L('M24,-2 q9,2 14,-5', INK, 2.4)}</g>`;
  const sitting = `${P('M-27,-3 C-34,-26 -12,-41 10,-40 C31,-39 36,-24 25,-14 L20,-2z', '#6DB55F')}${P('M8,-14 C18,-12 27,-16 29,-23 C30,-14 24,-6 19,-2 H4z', '#E6EFB4')}${L('M15,-15 L18,-3 h9', leg, 6)}<ellipse cx="-11" cy="-12" rx="17" ry="11.5" fill="${leg}"/>${L('M-22,-3 H4', leg, 6.5)}${eye(13, -42)}${L('M17,-24 q8,2 13,-4', INK, 2.4)}`;
  // across (steady), up and over (gravity), nose up then nose down; and two poses that swap at take-off and landing
  s += `<g transform="translate(${xb},${yb})">${mo('slide', T0, LEAP, mo('arc', T0, LEAP, `<g transform="scale(${back ? -1 : 1},1)">${mo('hide', T0, LEAP, mo('crouch', T0 - 330, 330, mo('crouch', land, 420, sitting, from(0, 0)), from(0, 0)))}${mo('show', T0, LEAP, mo('pitch', T0, LEAP, leaping))}</g>`, `--ya:${f1(ya - yb)}px;--yp:${f1(peak - yb + 18)}px;`), `${move(xa - xb)}--e:linear;`)}</g>`;
  const lift = Math.min(perch(j.from), perch(j.to)) < 172 && !both ? 24 : 0; // tall signs: the number moves up out of their way
  s += T(200, 142 - lift, j.gap, 58, 800, INK, 'middle', 'd', `letter-spacing="-1.5" ${count(T0, LEAP, 1)}`) + T(200, 163 - lift, 'years in one leap', 15, 800, INK, 'middle', 'd');
  return frame(s, `A frog leaps ${j.gap} years, from ${j.from.title}, ${j.from.year}, to ${j.to.title}, ${j.to.year}.`);
}

// ---------------------------------------------------------------- page to screen: movie night in the garden
export function movieScene(sc) {
  const H = 226;
  let s = R(0, 0, 400, H, 0, '#23405A') + mo('slide', 100, 1400, P('M203,6 a14,14 0 1 0 14,19 a11.500,11.500 0 0 1 -14,-19z', '#F7DE9A'), move(0, 40)) + P('M0,150 q100,-22 200,-8 q110,14 200,-8 V226 H0z', '#1F5A4A');
  const tree = (x) => L(`M${x},196 V52`, '#6B4A33', 11) + P(`M${x - 44},66 q-8,-30 22,-36 q6,-26 32,-20 q28,0 28,26 q22,12 6,34 q-16,18 -44,12 q-34,8 -44,-16z`, '#2F7A5B') + P(`M${x - 28},50 q6,-20 26,-22`, 'none', 'stroke="#4E9A78" stroke-width="4" stroke-linecap="round"');
  s += tree(54) + tree(346);
  // The sheet unrolls, the projector flickers on, and the count appears in the light.
  s += L('M54,58 Q200,34 346,58', '#C9A77A', 2.6, drawn(100, 450)) + mo('unroll', 550, 700, P('M92,54 Q200,38 308,54 V158 Q200,166 92,158z', '#FFF9E8') + P('M92,54 Q200,38 308,54 V62 Q200,46 92,62z', '#E8DEC2'), from(200, 46));
  s += mo('flicker', 1400, 600, P('M200,198 L96,160 Q200,168 304,160z', '#FFF3C2', 'opacity=".16"'));
  s += mo('flicker', 1500, 600, T(200, 118, sc.count, 62, 800, PK, 'middle', 'd', `letter-spacing="-1.5" ${count(1600, 900)}`) + T(200, 141, `of ${sc.total} books hit the screen`, 14, 800, INK, 'middle', 'd'));
  s += R(182, 194, 34, 18, 4, '#D9794F') + R(176, 212, 46, 5, 2, '#8A5F3E') + R(193, 187, 13, 9, 3, '#F5BE3E');
  // deckchairs from behind, turned to the screen
  const chair = (x, c, c2) => L(`M${x - 17},172 L${x - 21},220 M${x + 17},172 L${x + 21},220`, '#B98552', 4) + P(`M${x - 15},175 h30 l2.500,30 q-17.500,7 -35,0z`, c) + P(`M${x - 5},175 h10 l1,33 h-12z`, c2) + L(`M${x - 19},174 H${x + 19}`, '#D3A06C', 4.5);
  s += chair(120, '#F28CA9', '#FFF6E4') + chair(280, '#7FC4B8', '#FFF6E4');
  return frame(s, `An outdoor cinema in a garden. ${sc.count} of ${sc.total} books have been adapted.`, H);
}

// ---------------------------------------------------------------- hype and hidden gems: the crowd and the glass bell
export function clocheScene(h) {
  let s = R(0, 0, 400, 340, 0, '#D9EDD9') + P('M0,214 q100,-36 200,-14 q110,20 200,-12 V340 H0z', G4) + P('M0,262 q120,-18 220,-4 q100,12 180,-6 V340 H0z', G3);
  // the crowd-puller
  s += L('M122,284 C116,240 124,200 120,150', G1, 8, drawn(200, 550)) + mo('sprout', 450, 420, leaf(120, 246, 62, 20, -26), from(120, 246)) + mo('sprout', 530, 420, leaf(120, 226, 58, 19, -154), from(120, 226)) + mo('bloom', 600, 600, head(h.right.flower, 120, 118, 122));
  s += [[36, 70, 1, -20, '#F5BE3E', '#E09A2D'], [200, 62, 0.95, 24, '#EF7FA3', '#D6477A'], [44, 168, 0.9, 14, '#5B8FC7', '#3F6EA3'], [196, 172, 0.85, -18, '#F5BE3E', '#E09A2D'], [118, 32, 0.9, 6, '#8E77C2', '#6A54A0']].map((b, i) => mo('slide', 900 + i * 170, 1400, mo('flap', 900 + i * 170, 175, butterfly(...b), `--n:8;${from(b[0], b[1])}`), `${move([-120, 230, -140, 240, 60][i], [-90, -110, 90, 60, -120][i])}--e:cubic-bezier(.2,.7,.3,1);`)).join('');
  // the rare one, under glass
  s += `<ellipse cx="314" cy="277" rx="54" ry="10" fill="rgba(37,56,47,.18)"/>` + R(264, 262, 100, 13, 5, '#B98552') + P('M288,262 q26,-12 52,0z', '#8A5F3E');
  s += L('M314,258 C312,240 316,228 314,214', G1, 4, drawn(500, 500)) + mo('sprout', 800, 360, leaf(314, 244, 24, 8, -32) + leaf(314, 238, 22, 8, -150), from(314, 241)) + mo('bloom', 900, 480, head(h.left.flower, 314, 206, 42));
  // the bell comes down last, over the one nobody else has found
  s += mo('slide', 1500, 1000, P('M272,262 V200 q0,-46 42,-46 q42,0 42,46 V262z', 'rgba(255,255,255,.32)', 'stroke="#fff" stroke-width="3.5"') + L('M284,240 V204 q1,-22 15,-32', '#fff', 4.5) + R(306, 139, 16, 14, 7, '#EBF4F2', 'stroke="#fff" stroke-width="3"'), `${move(0, -290)}--e:cubic-bezier(.4,0,.2,1);`);
  const lab = (x, n, t, ms) => {
    const w = 176;
    const ft = fit(t, w - 26, 2, 13, 9);
    const h = 34 + ft.ls.length * ft.sz * 1.14;
    const y = 335 - h;
    return R(x - w / 2, y, w, h, 9, CR) + T(x, y + 21, `${n} readers`, 16, 800, INK, 'middle', 'd', count(700, ms)) + lines(ft, x, y + 25 + (ft.ls.length * ft.sz * 1.14) / 2, SOFT);
  };
  s += lab(98, h.right.text, h.right.label, 1700) + lab(302, h.left.text, h.left.label, 350);
  return frame(s, `${h.right.label}, shelved by ${h.right.text} readers, is mobbed by butterflies. ${h.left.label}, shelved by ${h.left.text}, sits alone under a glass bell.`);
}

// ---------------------------------------------------------------- scrabble: a word planted as garden markers
export function markerScene(word, score, points) {
  const H = 250;
  const n = word.length;
  const slot = Math.min(50, 372 / n);
  const w = slot - 5;
  const x0 = 200 - (n * slot) / 2;
  let s = R(0, 0, 400, H, 0, '#CBE6F2') + P('M0,150 q110,-32 210,-12 q110,18 190,-8 V250 H0z', G4);
  s += R(0, 194, 400, 56, 0, '#8A5F3E') + P('M0,196 q25,-12 50,0 q25,-12 50,0 q25,-12 50,0 q25,-12 50,0 q25,-12 50,0 q25,-12 50,0 q25,-12 50,0 q25,-12 50,0 v10 H0z', '#A2754F');
  // Each marker is knocked in, and its points go on the score as it lands.
  const beat = Math.min(230, 1900 / n);
  let sum = 0;
  const tally = n > 11 ? count(500, 900) : steps(word.toLowerCase().split('').map((c, i) => [300 + i * beat + 230, i === n - 1 ? score : (sum += points[c] || 0)]));
  s += T(24, 78, score, 74, 800, INK, 'start', 'd', `letter-spacing="-2" ${tally}`) + T(24 + String(score).length * 41 + 12, 47, 'points for', 22, 800, INK, 'start', 'd') + T(24 + String(score).length * 41 + 12, 71, 'one word', 22, 800, PK, 'start', 'd');
  if (n > 11) {
    // Too many letters for a marker each: one long sign instead.
    const sz = Math.min(38, 340 / (n * 0.68));
    const pwid = Math.min(372, n * sz * 0.68 + 34);
    s += mo('knock', 300, 420, R(200 - pwid / 2 + 26, 140, 10, 84, 2, '#B98552') + R(200 + pwid / 2 - 36, 140, 10, 84, 2, '#B98552') + R(200 - pwid / 2, 116, pwid, 58, 9, '#D9A871') + R(200 - pwid / 2, 112, pwid, 58, 9, '#F3D3A0') + T(200, 141 + sz * 0.35, word.toUpperCase(), f1(sz), 800, INK, 'middle', 'd'));
  } else word.toUpperCase().split('').forEach((c, i) => {
    const cx = x0 + i * slot + slot / 2;
    const y = 122 + (i % 2) * 7;
    const h = Math.min(54, w * 1.25);
    s += mo('knock', 300 + i * beat, 380, `<g transform="rotate(${[-3, 2, -1.5, 3][i % 4]} ${f1(cx)} ${y + h})">${P(`M${f1(cx - 4)},${f1(y + h - 2)} h8 v36 l-4,8 l-4,-8z`, '#B98552')}${R(cx - w / 2, y + 3, w, h, 6, '#D9A871')}${R(cx - w / 2, y, w, h, 6, '#F3D3A0')}${T(cx - w * 0.06, y + h * 0.66, c, f1(w * 0.68), 800, INK, 'middle', 'd')}${T(cx + w / 2 - 4, y + h - 5, points[c.toLowerCase()] || 0, f1(Math.max(8.5, w * 0.24)), 800, SOFT, 'end')}</g>`);
  });
  return frame(s, `The word ${word} spelled out in wooden garden markers, worth ${score} points.`, H);
}

// ---------------------------------------------------------------- reading era: a picnic radio tuned to your decade
export function radioScene(d) {
  const n = d.bins.length;
  let s = R(0, 0, 400, 340, 0, '#CDE9F3') + cloud(84, 40, 0.9) + P('M0,170 q110,-40 220,-12 q100,22 180,-10 V340 H0z', G4) + P('M0,230 q200,-26 400,0 v110 H0z', G3);
  // the blanket, in broad stripes
  s += P('M22,282 H378 L400,332 V340 H0 V332z', '#FFF6E4');
  for (let i = 0; i < 5; i++) s += P(`M${f1(22 + i * 79)},282 h40 L${f1(45 + i * 88)},340 h-45z`, '#F28CA9');
  // The needle sweeps the whole band before it settles, then the bird on top joins in.
  const TUNED = 2450;
  const bird = songbird(322, 97);
  // notes, floating up out of its beak
  const note = (x, y, c, k, r) => `<g transform="translate(${x},${y}) scale(${k}) rotate(${r})">${L('M7,0 V-26 q11,3 12,13', c, 3.6)}<ellipse cx="1" cy="1" rx="7.5" ry="5.6" transform="rotate(-18 1 1)" fill="${c}"/></g>`;
  s += mo('drift', TUNED + 100, 900, note(222, 66, INK, 0.75, 8), move(62, -4)) + mo('drift', TUNED + 300, 900, note(252, 62, PK, 1, -8), move(36, 0)) + mo('drift', TUNED + 500, 900, note(280, 36, INK, 0.7, 4), move(8, 24));
  // the radio
  s += `<ellipse cx="200" cy="302" rx="176" ry="11" fill="rgba(37,56,47,.2)"/>` + L('M118,100 V91 q0,-9 10,-9 H272 q10,0 10,9 V100', '#B98552', 9) + R(30, 100, 340, 200, 26, '#C23668') + R(30, 96, 340, 196, 26, '#EF6A97') + R(42, 108, 316, 172, 18, '#F791B2');
  s += mo('hop', TUNED + 100, 500, bird);
  // tuning window
  const wx = 54;
  const ww = 292;
  const slot = ww / n;
  s += R(wx, 118, ww, 66, 10, '#FFF9E8') + R(wx, 118, ww, 5, 2, 'rgba(37,56,47,.1)');
  for (let i = 0; i <= n * 4; i++) {
    const x = wx + 6 + (i * (ww - 12)) / (n * 4);
    s += L(`M${f1(x)},${i % 4 === 2 ? 130 : 135} V143`, 'rgba(37,56,47,.42)', 1.8);
  }
  d.bins.forEach((b, i) => {
    const x = wx + slot * (i + 0.5);
    const on = i === d.peak;
    const sz = n > 5 ? 13 : 14.5;
    if (on) s += T(x, 168, b.short, sz, 800, INK, 'middle', 'd') + mo('bloom', TUNED - 100, 380, R(x - Math.min(slot + 3, wide(b.short, sz + 1.5) + 12) / 2, 151, Math.min(slot + 3, wide(b.short, sz + 1.5) + 12), 25, 7, PK) + T(x, 168, b.short, sz + 1.5, 800, '#fff', 'middle', 'd'));
    else s += T(x, 168, b.short, sz, 800, b.n ? INK : 'rgba(37,56,47,.6)', 'middle', 'd');
  });
  const nx = wx + slot * (d.peak + 0.5);
  const [lo, hi] = [wx + slot * 0.5 - nx, wx + slot * (n - 0.5) - nx];
  s += mo('tune', 350, TUNED - 450, L(`M${f1(nx)},113 V149`, '#C2262E', 4) + P(`M${f1(nx - 7)},110 h14 l-7,10z`, '#C2262E'), `--a:${f1(lo)}px;--b:${f1(hi)}px;`);
  // speaker slats and two knobs
  s += R(54, 196, 176, 72, 12, '#C23668');
  for (let y = 206; y < 258; y += 11.5) s += R(66, y, 152, 5.5, 2.7, '#F791B2');
  const knob = (x, r, a) => `<circle cx="${x}" cy="233" r="${r}" fill="#C23668"/><circle cx="${x}" cy="230" r="${r}" fill="#FFF9E8"/><g transform="rotate(${a} ${x} 230)">${L(`M${x},${230 - r + 5} v${r * 0.45}`, INK, 4)}</g>`;
  s += knob(268, 24, -40) + mo('dial', 350, TUNED - 450, knob(324, 24, -70 + (d.peak / (n - 1)) * 140), `--a:${f1((-d.peak / (n - 1)) * 140)}deg;--b:${f1((1 - d.peak / (n - 1)) * 140)}deg;${from(324, 230)}`);
  return frame(s, `A garden radio with a tuner marked in decades, set to ${d.bins[d.peak].label}. ${d.bins.map((b) => `${b.label}: ${b.n}`).join('. ')}`);
}

// ---------------------------------------------------------------- where authors are from: the whole world, planted where your authors are
export const PLOTS = ['#F591B5', '#E4598D', '#B9245F'];
export const plotShade = (n, max) => (n >= max * 0.6 ? PLOTS[2] : n > 1 ? PLOTS[1] : PLOTS[0]);
const BOAT = [712, 382]; // map units
export function worldScene(rows) {
  const merged = new Map();
  rows.forEach((r) => {
    const m = mapName(r.label);
    if (m) merged.set(m, (merged.get(m) || 0) + r.count);
  });
  const lit = [...merged].map(([name, n]) => ({ name, n })).sort((p, q) => q.n - p.n);
  const max = Math.max(1, ...rows.map((r) => r.count));

  // Always the whole world, with the same strip of water on every side. An island nation out past the edge of the
  // frame widens it, so nobody's country is left off.
  const PAD = 20;
  let [l, t, r, b] = MAP_BOX;
  lit.forEach(({ name }) => {
    const [x, y] = COUNTRIES[name];
    [l, t, r, b] = [Math.min(l, x - 8), Math.min(t, y - 8), Math.max(r, x + 8), Math.max(b, y + 8)];
  });
  const u = (r - l) / (400 - PAD * 2); // one card pixel, in map units
  const H = Math.round((b - t) / u + PAD * 2);
  const X = (x) => PAD + (x - l) / u;
  const Y = (y) => PAD + (y - t) / u;

  const land = Object.values(COUNTRIES).filter((c) => c[2] > 60 && c[0] < r).map((c) => c[3]).join('');
  let g = `<path d="${land}" fill="#8CC68F" stroke="#8CC68F" stroke-width="${f1(0.9 * u)}" stroke-linejoin="round"/>`;
  lit.forEach((c, i) => {
    const [x, y, area, d] = COUNTRIES[c.name];
    const fill = plotShade(c.n, max);
    const at = 350 + Math.min(i, 9) * 170;
    // On a small country a cream outline would hide most of the colour, so there it goes round the outside instead,
    // under a slightly plumper shape. Islands too small to have a shape at all get a little patch of colour.
    const px = area / (u * u);
    const line = (c2, w) => `fill="${c2}" stroke="${c2}" stroke-width="${f1(w * u)}" stroke-linejoin="round"`;
    const patch = `x="${f1(x - 2 * u)}" y="${f1(y - 2 * u)}" width="${f1(4 * u)}" height="${f1(4 * u)}" rx="${f1(1.4 * u)}"`;
    let shape;
    if (!d || px < 3) shape = `<rect ${patch} ${line('#FFF6E4', 1.2)}/><rect ${patch} fill="${fill}"/>`;
    else if (px < 90) shape = `<path d="${d}" ${line('#FFF6E4', 1.9)}/><path d="${d}" ${line(fill, 0.8)}/>`;
    else shape = `<path d="${d}" fill="${fill}" stroke="#FFF6E4" stroke-width="${f1(0.6 * u)}" stroke-linejoin="round"/>`;
    g += mo('fade', at, 450, shape);
  });
  // One small boat, sailing up the open Atlantic to rest between North America and Africa, clear of land the whole way.
  const boat = mo('slide', 0, 5600, `<g transform="translate(${f1(X(BOAT[0]))},${f1(Y(BOAT[1]))}) scale(.34)">${L('M-34,17 q8,-6 16,0 q8,6 16,0 q8,-6 16,0 q8,6 16,0', '#E4F6F8', 2.8)}${mo('rock', 0, 1400, `${P('M-25,2 H27 C24,13 17,18 8,18 H-10 C-18,18 -23,12 -25,2z', '#A9562F')}${P('M-25,2 H27 L26,7 H-24z', CR)}${L('M1,2 V-42', '#6B4A33', 3)}${P('M4,-38 C17,-29 23,-15 22,-3 H4z', CR)}${P('M4,-27 C8,-27 13,-27 16,-26 C19,-21 21,-16 21.6,-12 H4z', '#EF6A97')}${P('M-2,-34 C-7,-20 -13,-9 -21,-3 H-2z', '#F7C65B')}${P('M1,-42 l11,3.5 l-11,3.5z', PK)}`, `--n:4;${from(0, 16)}`)}</g>`, `${move(62, H - Y(BOAT[1]) + 26)}--e:cubic-bezier(.3,.5,.4,1);`);
  const s = R(0, 0, 400, H, 0, '#6FB9C9') + `<g transform="translate(${PAD},${PAD}) scale(${(1 / u).toFixed(5)}) translate(${-l},${-t})">${g}</g>` + boat;
  return frame(s, `A map of the world with your authors' countries in pink. ${rows.map((x) => `${x.label}: ${x.count}`).join(', ')}`, H);
}

// ---------------------------------------------------------------- older than you: tree rings
export function ringScene(o) {
  const cx = 160;
  const cy = 186;
  const Z = 0.9;
  const ring = (r, sd) => {
    const n = 40;
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 1 + 0.022 * Math.sin(a * 3 + 1 + sd * 0.12) + 0.014 * Math.sin(a * 5 + 2.2) + 0.008 * Math.sin(a * 9 + sd * 0.5);
      p.push([cx + Math.cos(a) * r * Z * k * 1.04, cy + Math.sin(a) * r * Z * k * 0.97]);
    }
    const mid = (a, b) => `${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2)}`;
    let d = `M${mid(p[0], p[1])}`;
    for (let i = 1; i <= n; i++) d += `Q${f1(p[i % n][0])},${f1(p[i % n][1])} ${mid(p[i % n], p[(i + 1) % n])}`;
    return `${d}z`;
  };
  const at = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return [cx + Math.cos(a) * r * Z * 1.04, cy + Math.sin(a) * r * Z * 0.97];
  };
  // The trunk grows outward from the oldest book, one ring at a time, and marks the reader's year as it passes.
  const SPAN = o.ask ? 1000 : 1900;
  const ta = (r) => 250 + (r / 154) * SPAN;
  const gr = (r, x) => mo('ring', ta(r), 420, x, from(cx, cy));
  let s = R(0, 0, 400, 340, 0, '#CFE3C4') + P('M0,262 q100,-26 210,-8 q110,18 190,-10 V340 H0z', '#A9CC9F');
  s += `<ellipse cx="${cx + 8}" cy="${cy + 128}" rx="136" ry="16" fill="rgba(37,56,47,.16)"/>${gr(154, P(ring(154, 14), '#6B4428'))}${gr(147, P(ring(147, 14), '#8A5A36'))}${gr(138, P(ring(138, 13), '#F3D3A0'))}`;
  const RY = o.ask ? 0 : 138 * Math.max(0.16, Math.min(0.93, o.share));
  // rings every so often; those inside the pink one are older than the reader, so the wood is darker there
  for (let r = 126, i = 0; r > 12; r -= 12.5, i++) {
    if (RY && Math.abs(r - RY) < 6) continue;
    const inside = r < RY;
    s += gr(r, `<path d="${ring(r, 12 - i)}" fill="${inside ? (i % 2 ? '#E2AE6C' : '#D99F5B') : i % 2 ? '#F3D3A0' : '#EDC78E'}" stroke="${inside ? '#BC7F40' : '#D6A567'}" stroke-width="2"/>`);
    if (RY && r > RY && r - 12.5 < RY) s += gr(RY, P(ring(RY, 8), '#E2AE6C'));
  }
  s += P(ring(6, 1), '#8A5A36') + mo('fade', ta(154), 400, L(`M${at(20, 60).map(f1)} L${at(58, 64).map(f1)} M${at(96, 205).map(f1)} L${at(134, 203).map(f1)}`, '#B07A40', 2.2));
  if (RY) s += L(ring(RY, 8), PK, 6.5, drawn(ta(RY) + 200, 700));
  const done = ta(154) + 350;
  s += L('M66,86 q-14,-14 -10,-32', G2, 5, drawn(done, 400)) + [[57, 68, 32, 12, -160], [56, 58, 34, 12, -42], [56, 54, 32, 11, -104]].map((a, i) => mo('sprout', done + 250 + i * 110, 380, leaf(...a), from(a[0], a[1]))).join('') + mo('bloom', done + 300, 420, snail(186, 55, 0.75), from(186, 55));
  if (!o.ask) {
    const lab = (r, deg, y, a, b, on) => {
      const [x1, y1] = at(r, deg);
      return mo('fade', ta(r) + (on ? 650 : 350), 400, L(`M${f1(x1)},${f1(y1)} L300,${y}`, on ? PK : INK, 2.4) + `<circle cx="${f1(x1)}" cy="${f1(y1)}" r="4.5" fill="${on ? PK : INK}"/>` + R(294, y - 23, 98, 46, 10, on ? PK : CR) + T(343, y - 4, a, 17, 800, on ? '#fff' : INK, 'middle', 'd') + T(343, y + 13, b, 12, 700, on ? '#fff' : SOFT));
    };
    s += lab(0, 0, 236, o.oldest, 'your oldest') + lab(RY, -14, 146, o.birth, 'you arrived', 1) + lab(142, -38, 60, o.newest, 'your newest');
  } else {
    s += mo('bloom', done + 200, 450, R(272, 128, 112, 58, 12, PK) + P('M276,150 l-16,12 l18,6z', PK) + T(328, 153, 'Which ring', 16, 800, '#fff', 'middle', 'd') + T(328, 173, 'is yours?', 16, 800, '#fff', 'middle', 'd'), from(262, 162));
  }
  return frame(s, o.ask ? 'A slice of tree trunk, waiting for your birth year' : `A slice of tree trunk. The center is ${o.oldest}, the bark is ${o.newest}, and a pink ring marks ${o.birth}.`);
}

// ---------------------------------------------------------------- review temper: a hanging pothos with a leaf for every word
export const LEAVES = 9; // as many words as the vines hold at a readable size
export function pothosScene(p) {
  // One leaf, hanging from its stem at (0,0): broad shoulders, a tip that sweeps to one side, one half catching the light.
  const [D1, D2] = [['#2B6E49', '#38825A'], ['#235C40', '#2F7450']];
  const RIB = 'C4,24 4,46 11,68';
  const petal = (k, [c, c2], marks, flip) =>
    `<g transform="scale(${flip ? -k : k},${k})">${P(`M0,5 C-7,-4 -25,-6 -35,5 C-46,18 -39,36 -22,46 C-10,53 3,56 11,68 C4,46 4,24 0,5z`, c)}${P(`M0,5 C7,-4 23,-6 33,2 C45,12 45,30 34,42 C25,52 15,56 11,68 C4,46 4,24 0,5z`, c2)}${marks}${L('M1,13 C-8,10 -19,9 -29,13 M4,43 C-4,40 -14,37 -24,38 M1,13 C10,8 21,7 31,11 M4,43 C13,40 24,37 33,37', 'rgba(255,255,255,.13)', 1.5)}${L(`M0,5 ${RIB}`, 'rgba(255,255,255,.26)', 1.7)}</g>`;
  // golden pothos marbling: slim streaks that run out along the veins, kept clear of the word
  const marble = (i) =>
    [
      `${P('M-6,5 C-16,-1 -27,1 -34,9 C-26,5 -15,5 -6,5z M7,50 C16,50 26,46 34,38 C27,50 16,54 9,60z', '#B7D77F')}${P('M12,1 C21,-3 30,1 35,8 C28,4 20,4 12,1z', '#8FC06E')}`,
      `${P('M8,2 C18,-4 30,-1 37,9 C28,4 18,5 8,2z M2,50 C-8,49 -20,45 -28,38 C-18,40 -6,43 2,50z', '#B7D77F')}${P('M-12,1 C-22,-2 -31,2 -37,12 C-29,7 -21,5 -12,1z', '#8FC06E')}`,
      `${P('M-8,3 C-20,-2 -33,3 -39,16 C-31,9 -20,7 -8,3z M36,18 C40,26 36,36 28,44 C32,35 35,27 36,18z', '#B7D77F')}`,
    ][i % 3];
  // the same leaf once it has dried out: curled edge, brown veins, crisp tip
  const husk = `${P('M0,5 C-8,-2 -21,1 -29,7 C-35,12 -31,19 -35,26 C-34,37 -21,39 -15,47 C-7,53 1,58 7,71 C12,59 21,53 25,45 C31,41 28,34 33,28 C37,19 31,13 32,7 C25,0 10,-2 0,5z', '#C2A05A', 'stroke="#8A6A34" stroke-width="2.6" stroke-linejoin="round"')}${P('M0,5 C10,-2 25,0 32,7 C31,13 37,19 33,28 C28,34 31,41 25,45 C21,53 12,59 7,71 C2,48 3,26 0,5z', '#AF8C48')}${P('M7,71 C4,62 -2,57 -7,53 C0,54 6,52 14,55 C10,60 8,65 7,71z', '#7E5F2D')}${P('M-35,26 C-31,19 -35,12 -29,7 C-24,11 -25,20 -28,26 C-30,30 -34,31 -35,26z', '#8F6F38')}${L('M0,5 C3,26 2,48 6,66 M1,16 C-7,13 -14,14 -20,17 M2,44 C-4,41 -11,40 -17,41 M1,16 C9,13 17,13 23,15 M3,44 C10,41 17,40 22,40', 'rgba(94,68,28,.45)', 1.5)}`;
  const brown = (k, flip) => `<g transform="scale(${flip ? -k : k},${k})">${husk}</g>`;
  const DRY = '#9A7F4C';
  const alive = p.long.tone === 'love';
  const shortAlive = p.short.tone === 'love';
  let s = R(0, 0, 400, 340, 0, '#F9E4D4') + P('M0,0 H400 V340 H0z', '#F9E4D4');
  // late light through a window, falling across the wall
  s += P('M236,0 H330 L196,340 H84z', '#FFF3E6', 'opacity=".75"') + P('M346,0 H384 L262,340 H214z', '#FFF3E6', 'opacity=".75"');

  // ---- the vines ----
  // Each vine zigzags down its column. At every joint a stem reaches across to a leaf, and the vine carries on past the
  // leaf's narrow side to the next joint, so you can always follow a leaf back to the vine and the vine back to the pot.
  const COLS = [54, 150, 246];
  const ROW = 67;
  const top = 132;
  const off = [0, 10, 4];
  const words = p.long.words.slice(0, LEAVES);
  const at = (i) => {
    const c = i % 3;
    const row = Math.floor(i / 3);
    const side = (row + (c === 1 ? 1 : 0)) % 2 ? -1 : 1;
    const y = top + off[c] + row * ROW;
    return { c, row, side, y, nx: COLS[c] - side * 29, lx: COLS[c] + side * 8 };
  };
  const open = (i) => 780 + Math.floor(i / 3) * 620 + (i % 3) * 130;
  const green = alive ? '#5C9A48' : DRY;
  const starts = ['M92,50 C52,42', 'M150,60 C150,86', 'M208,50 C248,42'];
  let back = '';
  COLS.forEach((_, c) => {
    const n = Math.ceil((words.length - c) / 3);
    if (n < 1) return;
    const first = at(c);
    let d = `${starts[c]} ${first.nx},${first.y - 50} ${first.nx},${first.y - 14}`;
    for (let k = 1; k < n; k++) {
      const a = at((k - 1) * 3 + c);
      const b = at(k * 3 + c);
      d += ` C${a.nx},${a.y + 30} ${b.nx},${b.y - 44} ${b.nx},${b.y - 14}`;
    }
    const e0 = at((n - 1) * 3 + c);
    // a healthy vine ends in a new leaf, still rolled up
    d += ` q${-e0.side * 1},16 ${-e0.side * 2},26`;
    const [tx, ty] = [e0.nx - e0.side * 2, e0.y + 12];
    back += L(d, green, 4.2, drawn(250, 400 + n * 430, '--e:linear;'));
    if (alive) back += mo('sprout', 650 + n * 430, 420, P(`M${tx},${ty - 2} c${-e0.side * 7},6 ${-e0.side * 6},15 0,23 c${e0.side * 5},-8 ${e0.side * 5},-17 0,-23z`, '#8CC46A'), from(tx, ty));
  });
  const leaves = words
    .map((w, i) => {
      const { c, row, side, y, nx, lx } = at(i);
      const sz = Math.min(15, 47 / wide(w, 1));
      const stem = L(`M${nx},${f1(y - 14)} C${f1(nx + side * 10)},${f1(y - 25)} ${f1(lx - side * 4)},${f1(y - 21)} ${f1(lx)},${f1(y - 2)}`, green, 3.2);
      const joint = `<ellipse cx="${nx}" cy="${f1(y - 14)}" rx="3.6" ry="4.4" fill="${alive ? '#4B8439' : '#7E6536'}"/>`;
      const body = alive ? petal(0.94, (row + c) % 2 ? D2 : D1, marble(i), side < 0) : brown(0.94, side < 0);
      const g = `<g transform="translate(${f1(lx)},${f1(y - 8)}) rotate(${side * -4})">${body}${T(side * -0.5, alive ? 28 : 31, w, f1(alive ? sz : Math.min(sz, 14)), 700, alive ? '#fff' : '#3A2A10', 'middle', 'd')}</g>${stem}${joint}`;
      return mo(alive ? 'sprout' : 'wilt', open(i), alive ? 560 : 900, g, from(nx, y - 14));
    })
    .join('');

  // ---- the well-loved pot, hung from cords ----
  const wn = (x) => `${x.words.length} ${x.words.length === 1 ? 'word' : 'words'}`;
  const f1t = fit(p.long.title, 104, 3, 15, 7.5, 30);
  const plain = (x, y, r, k, i) => mo('sprout', 40 * i, 420, `<g transform="translate(${x},${y}) rotate(${r})">${alive ? petal(k, i % 2 ? D1 : D2, marble(i), x > 150) : brown(k, x > 150)}</g>`, from(150, 44));
  let pot = L('M92,46 L138,-6 M208,46 L162,-6', '#C08A5A', 3);
  // foliage: the back row stands up, the front row spills over the rim
  pot += [[122, 40, 148, 0.5], [178, 40, 212, 0.5], [150, 42, 180, 0.56], [104, 44, 112, 0.46], [196, 44, 248, 0.46]].map(([x, y, r, k], i) => plain(x, y, r, k, i)).join('');
  pot += P('M84,46 H216 C218,80 202,106 178,110 H122 C98,106 82,80 84,46z', '#E8825A') + P('M84,46 H108 C106,82 116,104 132,110 H122 C98,106 82,80 84,46z', '#F29B74') + P('M84,46 H216 C216.6,54 216,61 214.6,67 C196,75 178,60 158,68 C138,76 116,60 85.4,67 C84,60 83.4,54 84,46z', CR) + R(80, 39, 140, 12, 6, '#FFF9EE');
  pot += [[106, 42, 24, 0.42], [150, 40, -4, 0.4], [192, 42, -22, 0.42]].map(([x, y, r, k], i) => plain(x, y, r, k, i + 5)).join('');
  // ---- the few-words pot: one trailing stem and one leaf, as healthy as the review was happy ----
  const f2t = fit(p.short.title, 64, 4, 12, 6.5, 35);
  const word = p.short.word;
  const last = open(words.length - 1);
  const twig = shortAlive ? '#5C9A48' : DRY;
  let few = L('M302,50 L332,-6 M382,50 L352,-6', '#C08A5A', 2.6);
  if (shortAlive) few += [[322, 44, 146, 0.38], [362, 44, 214, 0.38], [342, 45, 180, 0.44]].map(([x, y, r, k], i) => mo('sprout', 60 * i, 420, `<g transform="translate(${x},${y}) rotate(${r})">${petal(k, i % 2 ? D1 : D2, marble(i), x > 342)}</g>`, from(342, 46))).join('') + L('M372,46 C384,38 392,46 392,60 C393,88 386,116 360,131', twig, 3.6);
  else few += L('M340,48 C341,30 336,22 326,17 M339,34 l8,-9', twig, 3) + L('M348,48 C350,18 390,14 392,54 C393,88 388,116 366,131', twig, 3.6);
  few += P('M294,50 H390 L380,113 q-1,8 -9,8 h-58 q-8,0 -9,-8z', '#8FBACB') + P('M294,50 H310 L319,121 h-6 q-8,0 -9,-8z', '#A9CDDA') + R(290, 43, 104, 12, 5, '#B9D8E2');
  few += lines(f2t, 342, 79) + T(342, 111, wn(p.short), 11, 700, INK);
  const lone = `<g transform="translate(${shortAlive ? 360 : 364},126) rotate(${shortAlive ? 4 : 9})">${shortAlive ? petal(0.86, D1, marble(0), false) : brown(0.92, false)}${T(-1, shortAlive ? 27 : 30, word, f1(Math.min(15, 48 / wide(word, 1))), 700, shortAlive ? '#fff' : '#3A2A10', 'middle', 'd')}</g>`;
  few += mo(shortAlive ? 'sprout' : 'wilt', Math.min(last, 2000), shortAlive ? 560 : 1300, lone, from(366, 124));
  s += back + pot + lines(f1t, 150, 81, INK) + leaves + few;
  s += T(150, 102, wn(p.long), 10.5, 700, INK);
  return frame(s, `A ${alive ? 'thriving' : 'dried out'} pothos with a leaf for each word of your review of ${p.long.title}, beside a pot with one ${shortAlive ? 'healthy' : 'dried out'} leaf for ${p.short.title}.`);
}

// ---------------------------------------------------------------- reader types: one small garden scene each
// Same sky, hills, planks, pots, book spines and faces as the cards before them. The subject always sits in the middle
// 190 units, so the summary poster can crop the same drawing.
const FIR = '#235C40';
const face = (x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})"><circle cx="-7.5" cy="0" r="3.4" fill="${INK}"/><circle cx="7.5" cy="0" r="3.4" fill="${INK}"/><circle cx="-8.6" cy="-1.2" r="1.2" fill="#fff"/><circle cx="6.4" cy="-1.2" r="1.2" fill="#fff"/>${L('M-4,6 q4,4 8,0', INK, 2)}</g>`;
const spine = (x, y, w, h, c) => R(x, y, w, h, 4, c) + R(x + 9, y, 5, h, 0, 'rgba(37,56,47,.18)') + R(x + w - 14, y, 5, h, 0, 'rgba(37,56,47,.18)');
const shade = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="7" fill="rgba(37,56,47,.16)"/>`;
const hills = (sky) => R(0, 0, 400, 250, 0, sky) + P('M0,150 q110,-36 220,-12 q100,20 180,-10 V250 H0z', G4) + P('M0,196 q200,-24 400,0 V250 H0z', G3);
const planks = (y) => R(0, y, 400, 250 - y, 0, '#C98F5E') + R(0, y, 400, 7, 0, '#DBA673') + L(`M40,${y + 24} q60,-5 130,0 M250,${y + 32} q50,-5 110,0`, '#B97F4E', 2.2);

// A conifer standing at (x, y): layered boughs that sweep out, droop and lift at the tip, lit from the left.
const fir = (x, y, h, w, n, [lit, dark, deep, glint]) => {
  const foot = -h * 0.1;
  const span = h * 0.9;
  const Y = (i, side) => foot - span + span * ((i + (side < 0 ? 0.32 * (1 - i / n) : 0)) / n) ** 0.94;
  const W = (i) => w * (i / n) ** 0.8 * (i === n ? 0.95 : i % 2 ? 1.04 : 0.96);
  const half = (side) => {
    let d = `M0,${f1(-h)}`;
    let inner = 0;
    for (let i = 1; i <= n; i++) {
      const [yy, ww, gap] = [Y(i, side), W(i), span / n];
      d += ` C${f1(side * (inner + ww * 0.08))},${f1(yy - gap * 0.62)} ${f1(side * ww * 0.72)},${f1(yy - gap * 0.12)} ${f1(side * ww)},${f1(yy - gap * 0.1)}`;
      inner = i === n ? 0 : ww * 0.52;
      d += ` C${f1(side * ww * 0.88)},${f1(yy + gap * 0.16)} ${f1(side * ww * 0.7)},${f1(yy + gap * 0.16)} ${f1(side * inner)},${f1(yy + gap * (i === n ? 0.2 : 0.04))}`;
    }
    return `${d}z`;
  };
  // the shadow each bough drops on the one below it, and a little light along the sunny side
  const sweep = (i, side, from0, to, lift, fill) => {
    const [yy, ww, gap] = [Y(i, side), W(i), span / n];
    return P(`M${f1(side * from0 * ww)},${f1(yy - gap * (0.42 + lift))} C${f1(side * ww * 0.3)},${f1(yy - gap * (0.2 + lift))} ${f1(side * ww * 0.5)},${f1(yy - gap * (0.02 + lift))} ${f1(side * to * ww)},${f1(yy - gap * (0.04 + lift))} C${f1(side * ww * 0.44)},${f1(yy + gap * (0.12 - lift))} ${f1(side * ww * 0.2)},${f1(yy + gap * (0.04 - lift))} ${f1(side * from0 * ww)},${f1(yy - gap * (0.42 + lift))}z`, fill);
  };
  let t = P(`M${f1(-w * 0.09)},${f1(foot - 4)} H${f1(w * 0.09)} L${f1(w * 0.11)},0 q${f1(-w * 0.11)},${f1(h * 0.012)} ${f1(-w * 0.22)},0z`, '#7A5236') + P(half(1), dark) + P(half(-1), lit);
  for (let i = 2; i <= n; i++) t += sweep(i, 1, 0.04, 0.66, 0, deep) + sweep(i, -1, 0.04, 0.6, 0, dark) + (i > 2 ? sweep(i, -1, 0.4, 0.8, 0.28, glint) : '');
  return `<g transform="translate(${x},${y})">${t}</g>`;
};

// something that isn't there until it falls into place
const fall = (at, dur, y, inner) => mo('fade', at, 90, mo('drop', at, dur, inner, `--y:${y}px;`));

// The bookworm's body curve, up out of its hole and over to where the head rests, sampled so the head can ride it.
const WORM = (() => {
  const segs = [[[228, 186], [228, 168], [228, 150], [228, 129]], [[228, 129], [232, 92], [262, 112], [256, 82]], [[256, 82], [252, 64], [230, 62], [195, 64]]];
  const pts = [];
  segs.forEach((p) => { for (let i = 0; i < 60; i++) { const t = i / 60; const u = 1 - t; pts.push([0, 1].map((k) => u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k])); } });
  pts.push([195, 64]);
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const all = len[len.length - 1];
  let head = '';
  let body = '';
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const k = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; // one unbroken push, easing in and out
    const at = Math.max(0, len.findIndex((v) => v >= k * all - 0.001));
    const pc = `${((t * 100)).toFixed(2)}%`;
    head += `${pc}{transform:translate(${f1(pts[at][0] - 195)}px,${f1(pts[at][1] - 64)}px)}`;
    body += `${pc}{stroke-dasharray:1 2;stroke-dashoffset:${(1 - k).toFixed(4)}}`;
  }
  return { d: segs.map((p, i) => `${i ? '' : `M${p[0]}`} C${p[1]} ${p[2]} ${p[3]}`).join(''), css: `@keyframes m-wormhead{${head}}@keyframes m-wormbody{${body}}` };
})();

// backdrops, so each reader type has a place of its own
const blades = (list, c) => list.map(([x, top, lean]) => P(`M${x - 9},236 Q${x - 5 + lean * 0.2},${(236 + 250 - top) / 2} ${x + lean * 1.6},${250 - top} Q${x + 7 + lean * 0.5},${(236 + 250 - top) / 2} ${x + 9},236z`, c)).join('');
const trunks = (list, c) => list.map(([x, w]) => P(`M${x - w / 2},-4 H${x + w / 2} Q${x + w / 2 - 1},130 ${x + w * 0.85},206 H${x - w * 0.85} Q${x - w / 2 + 1},130 ${x - w / 2},-4z`, c)).join('');
const bricks = (c) => {
  let d = '';
  for (let y = 24, r = 0; y < 210; y += 26, r++) {
    d += `M0,${y} H400 `;
    for (let x = r % 2 ? 30 : 0; x <= 400; x += 60) d += `M${x},${y - 26} V${y} `;
  }
  return L(d, c, 2.4);
};

const TYPE_ART = {
  // a door in the hedge, left ajar, with books waiting on the other side
  secret() {
    let s = R(0, 0, 400, 250, 0, '#CDE9F3');
    s += P('M0,62 q24,-16 50,-4 q28,-18 56,-2 q22,-30 94,-34 q72,4 94,34 q28,-16 56,2 q26,-12 50,4 V220 H0z', G2) + P('M0,128 q26,-20 56,-6 q30,-10 50,14 q26,10 24,44 V220 H0z M400,128 q-26,-20 -56,-6 q-30,-10 -50,14 q-26,10 -24,44 V220 H400z', G1, 'opacity=".5"');
    [[34, 84, -30], [82, 108, 24], [28, 150, 12], [96, 74, -50], [108, 160, -20], [318, 78, -40], [366, 100, 20], [302, 116, 30], [350, 152, -24], [124, 48, -20], [262, 44, 24]].forEach(([x, y, a], i) => { s += leaf(x, y, 24, 8, a, i % 2 ? G1 : G2, i % 2 ? G2 : G3); });
    s += P('M0,206 q200,-18 400,0 V250 H0z', G3) + P('M168,206 H232 L262,250 H138z', '#F1DDB8');
    s += P('M146,212 V108 C146,70 168,50 200,50 C232,50 254,70 254,108 V212z', CR) + P('M156,212 V110 C156,78 174,61 200,61 C226,61 244,78 244,110 V212z', '#FDE7B4') + P('M156,176 q44,-22 88,-6 V212 H156z', G4);
    s += spine(203, 198, 40, 13, PK) + spine(207, 185, 33, 13, '#8CC7E8') + spine(204, 172, 37, 13, '#F7C65B');
    s += `<clipPath id="ty-door"><path d="M150,230 V110 C150,76 174,61 200,61 C226,61 244,78 244,110 V230z"/></clipPath><g clip-path="url(#ty-door)">` + mo('door', 500, 1300, P('M156,212 V110 C156,84 168,68 186,63 L198,72 V222z', '#B97F4E') + P('M156,212 V110 C156,84 168,68 186,63 V218z', '#C98F5E') + L('M171,76 V214', '#B97F4E', 2.4) + P('M156,112 l42,-3 v9 l-42,2z M156,184 l42,6 v9 l-42,-7z', '#8A5F3E') + `<circle cx="190" cy="152" r="4" fill="#F7C65B"/>`, from(156, 150)) + '</g>';
    return s;
  },
  // a cactus in reading glasses, on the potting bench beside the books it was not sure about
  prickly() {
    let s = R(0, 0, 400, 250, 0, '#F9E4D4') + P('M236,0 H330 L240,250 H120z', '#FFF3E6', 'opacity=".75"') + planks(206) + shade(200, 214, 58);
    const c = ['#38825A', '#5DA57A'];
    let g = L('M168,118 H150 Q138,118 138,104 V92', c[0], 21) + L('M232,104 H248 Q260,104 260,90 V74', c[0], 21) + L('M145,92 V104', c[1], 5) + L('M255,76 V90', c[1], 5);
    g += P('M164,168 V70 C164,42 180,28 200,28 C220,28 236,42 236,70 V168z', c[0]) + P('M164,168 V70 C164,42 180,28 200,28 C186,40 182,54 182,74 V168z', c[1]);
    g += L('M200,28 v-9 M178,38 l-6,-7 M222,38 l6,-7 M164,128 l-8,3 M236,132 l8,3 M190,148 l3,8 M216,144 l-3,8 M138,82 v-8 M260,64 v-8 M128,96 l-7,-2 M270,80 l7,-2', '#CFE6B8', 2.6);
    s += mo('sprout', 250, 700, g, from(200, 168));
    // glasses, eyes and one raised eyebrow
    s += fall(1050, 480, -44, `<rect x="171" y="70" width="26" height="23" rx="9" fill="#FFFDF4" stroke="#B9245F" stroke-width="3.6"/><rect x="204" y="70" width="26" height="23" rx="9" fill="#FFFDF4" stroke="#B9245F" stroke-width="3.6"/>` + L('M197,79 q3.5,-3 7,0', '#B9245F', 3.6));
    s += mo('fade', 820, 160, `<circle cx="186" cy="83" r="4" fill="${INK}"/><circle cx="219" cy="83" r="4" fill="${INK}"/><circle cx="184.8" cy="81.6" r="1.3" fill="#fff"/><circle cx="217.8" cy="81.6" r="1.3" fill="#fff"/>` + L('M175,62 l17,3', FIR, 3.6) + L('M195,107 q6,-4 11,1', INK, 2.6) + mo('slide', 1750, 320, L('M208,58 q9,-8 18,-2', FIR, 3.6), move(0, 6)));
    s += P('M158,164 H242 L232,206 q-1,6 -7,6 H175 q-6,0 -7,-6z', '#E8825A') + P('M158,164 H176 L186,212 H175 q-6,0 -7,-6z', '#F29B74') + R(152, 156, 96, 16, 6, '#F29B74') + P('M158,172 H242 L240.6,178 q-20,8 -40,0 t-40.6,0z', 'rgba(37,56,47,.12)');
    return s + spine(304, 190, 80, 18, '#8CC7E8') + spine(310, 173, 68, 17, '#F6EAD2') + spine(306, 155, 74, 18, '#C3AFE6') + spine(14, 189, 80, 19, '#F28CA9');
  },
  // a caterpillar that has eaten its way through the reading pile
  worm() {
    const [a, b] = ['#A5CF6B', '#86B552'];
    let s = R(0, 0, 400, 250, 0, '#E3F1CF') + blades([[-6, 200, 24], [34, 150, -10], [62, 216, 14], [98, 120, -16], [300, 132, 18], [330, 212, -12], [366, 160, 14], [404, 220, -22]], '#BFDFA8') + blades([[8, 128, 20], [50, 92, -14], [84, 62, 12], [318, 74, 16], [350, 116, -16], [390, 140, -14]], '#93C68B') + P('M0,214 q200,-12 400,0 V250 H0z', G3) + shade(200, 226, 92);
    s += L('M134,176 C108,178 104,152 116,142', b, 22) + L('M133,173 C113,174 109,154 118,143', a, 13);
    s += spine(122, 192, 160, 32, '#8E77C2') + spine(130, 160, 146, 32, '#F7C65B') + spine(124, 128, 152, 32, PK) + `<ellipse cx="228" cy="129" rx="31" ry="7.5" fill="#8F1D49"/>`;
    // It comes out head first and the body follows the same curve, so head and body share one set of keyframes.
    const line = (cls, c, w) => `<path class="m ${cls}" pathLength="1" style="--t:500ms;--d:2300ms" d="${WORM.d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const headUp = mo('swing', 2500, 1100, L('M184,42 q-2,-12 -10,-15 M206,40 q3,-11 11,-13', b, 3.4), from(195, 44)) + `<circle cx="195" cy="64" r="27" fill="${b}"/><circle cx="193" cy="62" r="25" fill="${a}"/>${face(191, 62, 1.25)}`;
    s += `<style>${WORM.css}</style><clipPath id="ty-hole"><path d="M60,-40 H340 V129 H259 C255,139 201,139 197,129 H60z"/></clipPath><g clip-path="url(#ty-hole)">${line('m-wormbody', b, 30)}${line('m-wormbody', a, 18)}${mo('fade', 2500, 500, L('M218,113 q10,-3 21,3 M245,99 q10,-1 16,6 M243,72 q4,-7 3,-14', '#6F9C40', 2.4))}<g class="m m-wormhead" style="--t:500ms;--d:2300ms">${headUp}</g></g>`;
    return s + leaf(150, 124, 30, 10, -28);
  },
  // a rabbit in a burrow, with the next book in the series always waiting
  rabbit() {
    let s = R(0, 0, 400, 250, 0, '#CFEBE3') + P('M0,150 q110,-36 220,-12 q100,20 180,-10 V250 H0z', G4);
    s += P('M20,250 C40,150 110,92 196,92 C284,92 356,152 380,250z', G2) + P('M20,250 C40,150 110,92 196,92 C130,110 84,160 76,250z', G3) + P('M0,226 q200,-14 400,0 V250 H0z', G3);
    s += P('M128,228 V176 C128,134 158,112 194,112 C230,112 260,134 260,176 V228z', '#A2754F') + P('M138,228 V178 C138,142 164,122 194,122 C224,122 250,142 250,178 V228z', '#4E3526');
    const [f, d, pink] = ['#F3E3CB', '#DFC7A4', '#F5B3C4'];
    let g = P('M172,140 C158,112 154,74 166,66 C180,62 188,98 188,138z', d) + P('M174,136 C164,112 161,82 168,76 C176,76 181,104 182,134z', pink) + P('M216,140 C230,112 234,74 222,66 C208,62 200,98 200,138z', f) + P('M214,136 C224,112 227,82 220,76 C212,76 207,104 206,134z', pink);
    g += P('M150,232 C150,206 164,190 194,190 C224,190 238,206 238,232z', d) + `<ellipse cx="194" cy="164" rx="37" ry="33" fill="${f}"/><ellipse cx="194" cy="177" rx="17" ry="12" fill="#FFFDF4"/>` + face(194, 160, 1.5).replace(/<path[^>]*>/, '') + P('M189,170 h10 q0,6 -5,7 q-5,-1 -5,-7z', '#E4798F') + L('M194,177 v4 M194,181 q-4,4 -8,1 M194,181 q4,4 8,1', INK, 1.9);
    s += `<clipPath id="ty-den"><path d="M138,226 V178 C138,150 150,134 160,128 V20 H228 V128 C238,134 250,150 250,178 V226z"/></clipPath><g clip-path="url(#ty-den)">${mo('peek', 500, 1300, g, move(0, 170))}</g>`;
    s += P('M120,228 q74,-12 148,0 v10 H120z', G3) + `<g>${P('M158,226 q-2,-13 10,-13 q12,0 11,13z', f)}${P('M209,226 q-1,-13 11,-13 q12,0 10,13z', f)}</g>`;
    // the rest of the series
    [['1', 24, '#8CC7E8', 56], ['2', 24, '#F7C65B', 50], ['3', 24, PK, 54]].forEach(([t, h, c, w], i) => { const y = 208 - i * 24; s += fall(1700 + i * 260, 420, -60, spine(275 - w / 2 + (i % 2 ? 2 : 0), y, w, h, c) + T(276, y + 17.5, t, 15, 800, i === 1 ? INK : '#fff', 'middle', 'd')); });
    return s + grass(108, 243, 1, G1) + grass(92, 245, 0.8, G1);
  },
  // a basket after a good day out: a little of everything, books included
  forager() {
    let s = R(0, 0, 400, 250, 0, '#E9EFCB') + trunks([[52, 13], [126, 10], [262, 11], [350, 13]], '#CBD9AE') + trunks([[14, 26], [92, 18], [306, 20], [384, 28]], '#A98A66') + P('M0,190 q90,-12 200,-4 q110,8 200,-6 V250 H0z', '#8FB673') + P('M0,214 q200,-14 400,0 V250 H0z', '#7AA563') + shade(200, 226, 80);
    s += L('M134,158 C134,54 266,54 266,158', '#8A5F3E', 11) + L('M134,158 C134,54 266,54 266,158', '#B97F4E', 5);
    const cap = (x, y, k, c, c2) => `<g transform="translate(${x},${y}) scale(${k})">${P('M-9,0 C-8,-16 8,-16 9,0 L11,34 H-11z', '#FBEBD2')}${P('M-9,0 C-8,-10 -3,-12 -1,-12 L0,34 H-11z', '#EAD5B2')}${P('M-32,-6 C-30,-36 30,-36 32,-6 C22,3 -22,3 -32,-6z', c)}${P('M-32,-6 C-30,-32 6,-38 12,-27 C-8,-26 -20,-16 -20,-1 C-26,-2 -30,-4 -32,-6z', c2)}</g>`;
    const stood = (x, y, w, h, rot, c) => `<g transform="translate(${x},${y}) rotate(${rot})">${R(-w / 2, -h, w, h, 4, c)}${R(-w / 2, -h + 9, w, 5, 0, 'rgba(37,56,47,.18)')}${R(-w / 2, -h + 22, w, 5, 0, 'rgba(37,56,47,.18)')}</g>`;
    s += fall(300, 480, -120, stood(158, 188, 24, 90, -11, '#8CC7E8')) + fall(520, 480, -120, stood(186, 186, 22, 100, -2, PK)) + fall(740, 480, -120, leaf(212, 160, 66, 18, -72) + leaf(218, 164, 58, 16, -46));
    s += fall(960, 480, -120, cap(236, 136, 1, '#D9794F', '#E8956B')) + fall(1180, 480, -120, `<g transform="translate(172,146)">${P('M0,-16 C-22,-26 -34,-4 -26,14 C-20,30 -8,30 0,26 C8,30 20,30 26,14 C34,-4 22,-26 0,-16z', '#D6477A')}${P('M0,-16 C-22,-26 -34,-4 -26,14 C-22,25 -16,28 -10,28 C-20,12 -18,-8 0,-16z', '#EF6A97')}${L('M0,-15 q1,-9 7,-13', '#8A5F3E', 3.4)}</g>` + leaf(176, 124, 20, 7, -8)) + fall(1400, 480, -120, cap(212, 152, 0.72, '#E3A93C', '#F7C65B'));
    s += P('M118,160 H282 L266,218 q-2,8 -11,8 H145 q-9,0 -11,-8z', '#C98F5E') + P('M118,160 H146 L158,226 H145 q-9,0 -11,-8z', '#DBA673');
    s += L('M126,182 H274 M131,202 H269', '#A9703F', 3) + L('M164,166 L170,224 M200,166 V224 M236,166 L230,224', '#A9703F', 3) + R(110, 152, 180, 15, 7, '#DBA673') + R(110, 160, 180, 7, 3.5, '#C98F5E');
    return s + leaf(66, 232, 24, 9, 14, '#C9773E', '#DE9A5C') + leaf(330, 238, 26, 9, -18, '#C9773E', '#DE9A5C');
  },
  // first light, first post: the new book has only just arrived
  early() {
    let s = R(0, 0, 400, 250, 0, '#FFD9C7') + P('M0,96 q200,-40 400,0 V250 H0z', '#FFE6CF') + mo('slide', 200, 2600, '<circle cx="96" cy="126" r="34" fill="#FFC557"/><circle cx="96" cy="126" r="50" fill="#FFC557" opacity=".25"/>', `${move(0, 74)}--e:cubic-bezier(.2,.6,.3,1);`);
    s += P('M0,150 q110,-36 220,-12 q100,20 180,-10 V250 H0z', G4) + P('M0,196 q200,-24 400,0 V250 H0z', G3) + shade(212, 230, 40);
    s += P('M203,178 H223 V230 q-10,4 -20,0z', '#8A5F3E') + P('M203,178 H210 V232 q-4,0 -7,-2z', '#A2754F');
    // the postbox, door down, with a parcelled book poking out
    s += P('M160,184 V146 q0,-26 26,-26 H258 q26,0 26,26 V184z', '#4A86B5') + P('M136,184 V146 q0,-26 26,-26 q26,0 26,26 V184z', '#2F5F88') + P('M142,180 V147 q0,-20 20,-20 q20,0 20,20 V180z', '#25465F');
    s += '<clipPath id="ty-box"><path d="M60,100 H162 Q182,127 182,147 V200 H60z"/></clipPath><g clip-path="url(#ty-box)">' + mo('slide', 1500, 700, `${R(112, 152, 66, 26, 4, PK)}${R(112, 172, 66, 6, 2, '#FFF6E4')}${R(136, 152, 7, 26, 0, '#F7C65B')}`, move(72)) + '</g>' + P('M136,180 H188 V186 H136z', '#4A86B5') + P('M136,184 h52 l-7,13 h-38z', '#5B98C6');
    s += mo('swing', 2100, 700, R(252, 128, 5, 30, 2, '#FFF6E4') + R(252, 126, 20, 13, 2.5, '#F7C65B'), from(254, 158)) + `<circle cx="254" cy="158" r="3.6" fill="${INK}"/>`;
    s += mo('land', 500, 1100, songbird(222, 121, 1.5), move(150, -90));
    return s + grass(196, 236, 1, G1) + grass(232, 236, 0.9, G1);
  },
  // a leaf for a quill, at a writing desk by candlelight
  soul(small) {
    let s = R(0, 0, 400, 250, 0, '#D9CDEB') + `<circle cx="66" cy="92" r="86" fill="#F3E3D9" opacity=".55"/><circle cx="66" cy="92" r="52" fill="#FBE9C8" opacity=".8"/>` + planks(186);
    // the candle
    s += shade(66, 210, 34) + P('M34,200 H98 q-2,10 -12,10 H46 q-10,0 -12,-10z', '#D9A33A') + R(32, 196, 68, 6, 3, '#F0C45A') + R(55, 118, 22, 79, 3, '#FFF6E4') + R(69, 118, 8, 79, 3, '#EADFC8') + P('M55,122 q0,-5 11,-5 q11,0 11,5 v5 q-2,14 -5,1 q-6,3 -8,0 q-4,12 -9,-1z', '#FFFDF6') + L('M66,117 V109', INK, 2.4) + mo('swing', 200, 1600, P('M66,76 C76,90 79,98 74,106 q-8,8 -16,0 C53,98 57,90 66,76z', '#FFB43E') + P('M66,90 C71,98 72,102 69,106 q-3,3 -6,0 C60,102 61,98 66,90z', '#FFF0B8'), from(66, 108));
    s += shade(170, 210, 48);
    s += fall(350, 700, -70, `<g transform="translate(166,148) rotate(-58)">${P('M10,0 C38,-34 96,-34 146,-4 C100,30 40,30 10,0z', G1)}${P('M10,0 C38,-34 96,-34 146,-4z', G2)}${L('M-26,2 C30,2 90,0 138,-3', '#FFF6E4', 3.6)}${L('M48,0 l14,-16 M76,0 l14,-17 M104,-2 l12,-13 M42,1 l16,14 M70,0 l16,15 M98,-1 l14,12', 'rgba(255,255,255,.35)', 2)}</g>`);
    s += P('M146,162 H184 V172 C206,176 214,190 212,208 H118 C116,190 124,176 146,172z', '#3F6EA3') + P('M146,172 C124,176 116,190 118,208 H140 C136,192 142,180 158,172z', '#5B8FC7') + R(139, 154, 52, 13, 5, '#8E5D3A') + R(139, 154, 52, 5, 2.5, '#A9703F') + R(146, 184, 46, 16, 4, CR) + L('M154,192 H184', '#C9B89A', 2.4);
    // an open book, half written
    if (!small) s += P('M228,206 C246,192 270,194 286,204 C302,194 326,192 344,206 V216 C326,204 302,206 286,215 C270,206 246,204 228,216z', PK) + P('M232,202 C248,188 270,190 286,201 V211 C270,202 248,200 232,210z M340,202 C324,188 302,190 286,201 V211 C302,202 324,200 340,210z', CR) + L('M286,201 V211', '#D9CDB4', 2) + L('M244,200 q16,-6 30,1', '#C9B89A', 2, drawn(1150, 500)) + L('M298,201 q16,-7 28,-1', '#C9B89A', 2, drawn(1650, 500));
    return s;
  },
  // a pile of green books, widest at the bottom, standing in a row of firs like one of them
  ever(small) {
    let s = hills('#CDE9F3') + `<circle cx="74" cy="50" r="24" fill="#FFC557"/>` + (small ? '' : cloud(322, 48, 1.15) + L('M298,72 l-5,13 M318,74 l-5,13 M338,72 l-5,13 M308,96 l-5,13 M328,96 l-5,13', '#6FB1C9', 3));
    const far = ['#8FC79C', '#79B78A', '#6AA87C', '#A5D4AE'];
    s += small ? '' : fir(40, 184, 78, 21, 6, far) + fir(82, 180, 58, 16, 5, far) + fir(326, 180, 58, 16, 5, far) + fir(366, 184, 78, 21, 6, far);
    s += shade(200, 228, 58) + P('M189,200 H211 V226 q-11,5 -22,0z', '#8A5F3E') + P('M189,200 H197 V228 q-5,0 -8,-2z', '#A2754F');
    // [middle, width, height, cover, pages facing out?]
    const pile = [[200, 146, 22, '#2B6E49'], [203, 128, 19, '#7DBE86', 1], [197, 113, 20, '#3F7D5A'], [202, 97, 18, '#235C40', 1], [199, 82, 19, '#5E9A74'], [202, 66, 17, '#A5CF6B'], [199, 52, 17, '#2B6E49', 1], [201, 38, 16, '#5E9A74']];
    let y = 206;
    pile.forEach(([c, w, h, col, open], i) => {
      y -= h;
      let g = '';
      const x = c - w / 2;
      if (open) {
        // turned round, so the page edges show between the covers
        g += R(x + 3, y + 2, w - 8, h - 4, 2, '#FFF6E4') + L(`M${f1(x + 8)},${f1(y + h * 0.4)} H${f1(x + w - 7)} M${f1(x + 8)},${f1(y + h * 0.62)} H${f1(x + w - 7)}`, '#DCCDAE', 1.4) + R(x, y, w, 4.4, 2, col) + R(x, y + h - 4.4, w, 4.4, 2, col) + P(`M${f1(x + 7)},${f1(y)} h-3 q-6,${f1(h / 2)} 0,${f1(h)} h3 q-4,${f1(-h / 2)} 0,${f1(-h)}z`, col);
      } else g += spine(x, y, w, h, col) + (w > 60 ? L(`M${f1(c - w * 0.17)},${f1(y + h / 2)} H${f1(c + w * 0.17)}`, 'rgba(255,253,244,.8)', 2.8) : '');
      s += fall(300 + i * 170, 400, -60 - i * 4, g);
    });
    // the tip: one last book, left open face down
    s += fall(1720, 480, -70, P(`M200,${y - 30} L214,${y} H186z`, '#FFF6E4') + L(`M200,${y - 20} V${y - 3}`, '#DCCDAE', 1.4) + P(`M200,${y - 41} q3,0 4,3 L222,${y - 3} q1,4 -3,4 l-5,0 L200,${y - 29}z`, '#235C40') + P(`M200,${y - 41} q-3,0 -4,3 L178,${y - 3} q-1,4 3,4 l5,0 L200,${y - 29}z`, '#4E9268'));
    // a ribbon bookmark
    s += mo('unroll', 2250, 420, P('M230,169 h9 v26 l-4.500,-5 l-4.500,5z', PK), from(234, 169));
    return s;
  },
  // a bud taking its time, with a snail for company
  slow() {
    // a bare spring bed in front of a brick wall
    let s = R(0, 0, 400, 250, 0, '#E9B79C') + bricks('#DDA386') + P('M0,204 q50,-10 100,-3 q50,-9 100,-1 q50,-8 100,1 q50,-8 100,1 V250 H0z', '#8A5F3E') + P('M0,232 q100,-8 200,0 q100,8 200,-2 V250 H0z', '#744D33') + shade(200, 224, 46);
    s += L('M200,222 C204,180 194,150 200,104', G1, 9, drawn(300, 1500)) + mo('sprout', 900, 600, leaf(200, 188, 62, 19, -28), from(200, 188)) + mo('sprout', 1200, 600, leaf(199, 168, 56, 17, -150), from(199, 168));
    s += mo('sprout', 1700, 1100, P('M200,112 C176,104 172,70 200,34 C228,70 224,104 200,112z', '#EF6A97') + P('M200,112 C186,100 188,64 200,34 C172,70 176,104 200,112z', '#F791B2') + P('M200,116 C178,114 170,96 174,80 C184,90 192,98 200,112 C208,98 216,90 226,80 C230,96 222,114 200,116z', G2) + P('M200,116 C178,114 170,96 174,80 C184,90 192,98 200,112z', G3), from(200, 112));
    return s + mo('slide', 0, 5200, mo('crawl', 0, 650, snail(262, 224, 0.95, 1), `--n:8;${from(236, 224)}`), `${move(170)}--e:linear;`);
  },
};
export const typeScene = (id, name) => frame(TYPE_ART[id](), `${name}, your reader type`, 250);
/** The same scene, filling whatever box it is given. */
export const typeCrop = (id) => `<svg viewBox="100 0 200 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${TYPE_ART[id](true).replace(/class="m m-[a-z]+"/g, '').replace(/<style>.*?<\/style>/, '').replace(/ty-(door|hole|den|box)/g, 'tc-$1')}</svg>`;

// ---------------------------------------------------------------- the pictures at the top of the Year and Words pages
/** Three of the deck's own drawings, fanned like cards on a table. */
export function rowScene() {
  const card = (id, x, y, a) => `<g transform="translate(${x},${y}) rotate(${a})">${R(-52, -70, 112, 150, 12, 'rgba(37,56,47,.14)')}${R(-56, -75, 112, 150, 12, '#fff')}${typeCrop(id).replace('<svg ', '<svg x="-49" y="-68" width="98" height="136" ')}</g>`;
  return frame(R(0, 0, 400, 210, 0, '#CFEBE3') + card('rabbit', 98, 112, -8) + card('forager', 302, 112, 8) + card('worm', 200, 102, 0), 'Three illustrated cards from Year in Bloom: a rabbit, a bookworm and a forager.', 210);
}

/** An open book with your newest saved word marked on the page. */
export function wordsScene(word) {
  let s = R(0, 0, 400, 210, 0, '#FBD0DF');
  s += P('M44,182 L56,40 Q130,20 200,44 Q270,20 344,40 L356,182 Q276,164 200,188 Q124,164 44,182z', '#B9245F');
  s += P('M200,50 Q134,24 64,42 L54,170 Q130,152 200,176z', '#FFFDF6') + P('M200,50 Q266,24 336,42 L346,170 Q270,152 200,176z', '#FFFDF6') + P('M200,50 Q190,46 180,43 L178,169 Q190,172 200,176z', 'rgba(37,56,47,.08)') + L('M200,50 V176', 'rgba(37,56,47,.22)', 2);
  // lines of print follow the curve of the page
  s += [62, 78, 94, 110, 126, 142].map((y, i) => L(`M${80 - i * 1.4},${y} Q132,${y - 12} ${i === 5 ? 140 : 180},${y + (i === 5 ? -8 : 2)}`, '#D8D5C8', 4)).join('');
  const f = word ? fit(word, 104, 1, 23, 10) : null;
  s += [62, 126, 142].map((y, i) => L(`M220,${y + 2} Q268,${y - 12} ${i === 2 ? 292 : 320 + i},${y + (i === 2 ? -7 : 0)}`, '#D8D5C8', 4)).join('');
  if (f) {
    const w = Math.max(...f.ls.map((l) => wide(l, f.sz))) + 18;
    s += `<g transform="rotate(-1 270 92)">${P(`M${270 - w / 2},79 q${w / 2},-5 ${w},0 l-3,28 q${-w / 2},4 ${3 - w},1z`, '#FFD65C')}${lines(f, 270, 92)}</g>`;
  } else s += [78, 94, 110].map((y) => L(`M220,${y + 2} Q268,${y - 12} 321,${y}`, '#D8D5C8', 4)).join('');
  // the pencil that marked it
  s += `<g transform="translate(318,172) rotate(-24)">${R(-46, -6, 74, 12, 2, G2)}${R(-46, -2, 74, 4, 0, G1)}${R(-58, -6, 12, 12, 3, PK)}${P('M28,-6 L46,0 L28,6z', '#F3D3A4')}${P('M40,-2 L46,0 L40,2z', INK)}</g>`;
  return frame(s, word ? `An open book with the word ${word} highlighted.` : 'An open book and a pencil.', 210);
}
