// The garden scenes behind the Year in Bloom cards. Each one is a drawing made from the reader's own numbers.
// A flower appears only where it stands for a book. No dotted textures and no tight groups of small circles.
import { COUNTRIES, MAP_TOP, MAP_BOTTOM, mapName } from '../../../lib/worldMap';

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
  let s = R(0, 0, 400, H, 0, '#BFE3EE') + mo('slide', 300, 2500, '<circle cx="352" cy="46" r="24" fill="#FFC557"/>', `${move(-330)}--e:linear;`) + cloud(284, 40, 0.8) + P('M0,150 q100,-34 210,-12 q110,18 190,-8 V262 H0z', G4);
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
    s += grass(384, y + 26 + (i % 2) * 30, 0.7, G1);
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
  s += L('M-4,14 Q200,66 404,14', '#8A5F3E', 2.4);
  flags.forEach((c, i) => {
    const t = (i + 0.5) / 8;
    const x = -4 + t * 408;
    const y = 14 + 2 * t * (1 - t) * 52;
    s += mo('hang', 150 + i * 70, 420, P(`M${f1(x - 12)},${f1(y)} h24 l-12,25z`, c), from(x, y));
  });
  const by = 262;
  s += L(`M330,262 q34,10 40,-8 q2,-14 -10,-14 q-8,2 -4,10`, G1, 4) + leaf(350, 262, 40, 16, 20);
  // Both start the same size. One stops, and the other keeps on swelling.
  s += mo('swell', 500, 1700, pumpkin(246, by, R0), `--s:${(r1 / R0).toFixed(3)};${from(246, by)}`);
  // rosette
  s += mo('stamp', 2250, 420, `<g transform="translate(300,170)">${P('M-10,10 l-10,42 l13,-8 l7,12 l5,-46z', '#A82D5B')}${P('M10,10 l10,42 l-13,-8 l-7,12 l-5,-46z', '#C23668')}${P(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const k = i % 2 ? 22 : 28; return `${i ? 'L' : 'M'}${f1(Math.cos(a) * k)},${f1(Math.sin(a) * k)}`; }).join('') + 'z', PK)}<circle r="18" fill="${CR}"/>${T(0, 6.5, '1st', 17, 800, PK, 'middle', 'd')}</g>`, from(300, 170));
  s += mo('bloom', 300, 400, pumpkin(72, by, r1) + leaf(72 + r1, by - 2, 24, 9, -12), from(72, by));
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
  let s = R(0, 0, 400, 340, 0, '#D3EBDD') + `<circle cx="336" cy="62" r="30" fill="#FFD27A"/>` + cloud(262, 44, 0.75) + P('M0,196 q100,-34 210,-10 q110,20 190,-8 V340 H0z', G4) + P('M0,284 q200,-14 400,0 v56 H0z', G3);
  // a tree leaning over the bench
  s += P('M-6,300 C10,220 6,130 -10,60 L22,60 C28,130 30,220 46,300z', '#8A5F3E') + P('M-20,-10 H150 q14,26 -10,42 q4,30 -28,34 q-14,22 -42,12 q-22,18 -46,6 q-14,8 -24,4z', '#4E8F6B') + P('M-20,-10 H112 q8,20 -14,30 q-2,22 -28,22 q-16,16 -38,8 q-16,10 -32,2z', '#69AB82');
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
  s += grass(24, 326, 1.1, G1) + grass(92, 332, 0.9, G1) + grass(332, 330, 1.1, G1) + grass(384, 322, 0.9, G1);
  return frame(s, `A garden bench reserved for ${f.author}, with a pile of their books on the seat: ${books.map((b) => b.title).join(', ')}. Pink spines were rated 5 out of 5.`);
}

// ---------------------------------------------------------------- comeback: a bulb that waited out the winter
export function bulbScene(c) {
  let s = R(0, 0, 400, 340, 0, '#CFE4EC') + P('M0,84 q70,-30 150,-10 q120,28 250,-8 v60 H0z', '#E3F0F3');
  s += L('M44,92 V44 M44,66 l-14,-14 M44,58 l13,-14 M78,86 V54 M78,72 l11,-11 M78,66 l-9,-10', '#9DB6BE', 3.4);
  const flake = (x, y, r) => [0, 60, 120].map((a) => `<path d="M${-r},0 H${r}" transform="translate(${x},${y}) rotate(${a})" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`).join('');
  // Snow falls while the days count up. Nothing shows above ground until they have all passed.
  s += [[118, 30, 7], [368, 40, 7], [18, 26, 5.5], [232, 18, 5.5]].map(([x, y, q], i) => mo('slide', 1500 + i * 130, 900, flake(x, y, q), `${move(-8, -y - 20)}--e:linear;`)).join('');
  s += [[60, 0], [150, 260], [262, 90], [336, 400], [96, 620], [212, 760], [300, 940], [28, 1050], [180, 1200]].map(([x, t]) => mo('snow', 100 + t, 1100, flake(x, 0, 6))).join('');
  s += mo('slide', 3000, 500, tag(196, 90, fit(c.title, 116, 4, 14, 10), '', -5), `${move(0, 74)}--e:cubic-bezier(.3,1.4,.5,1);`);
  s += P('M0,122 q100,-14 200,0 q100,12 200,-4 V340 H0z', '#7A4E34') + P('M0,232 q110,-16 210,2 q100,16 190,-4 V340 H0z', '#694027') + P('M0,300 q120,-12 220,2 q90,12 180,-4 V340 H0z', '#573319');
  s += P('M0,112 q40,-12 90,-4 q60,-12 110,2 q50,-8 90,-2 q14,2 26,-4 q40,-8 84,2 v22 q-30,12 -60,3 q-30,14 -64,3 q-34,12 -72,2 q-38,12 -76,1 q-40,11 -76,0 q-30,6 -52,-1z', '#fff');
  s += P('M26,270 q6,-14 22,-11 q16,3 13,14 q-4,9 -20,8 q-16,-1 -15,-11z', '#8F6A50') + P('M204,312 q8,-11 24,-7 q12,5 7,13 q-7,7 -20,5 q-13,-3 -11,-11z', '#7D5A42') + P('M352,208 q7,-9 19,-5 q9,5 5,12 q-6,6 -16,4 q-10,-4 -8,-11z', '#96715A');
  s += T(128, 224, c.big, 100, 800, '#FBE3C0', 'middle', 'd', `letter-spacing="-3" ${count(200, 1900, 1)}`) + T(128, 252, c.unit, 19, 800, '#F0CDA2', 'middle', 'd');
  s += mo('nudge', 2200, 900, L('M52,314 q16,-16 32,0 q16,14 32,0 q10,-9 20,-4', '#E79A93', 11) + L('M92,319 q3,3 8,3', '#C9756E', 2.4) + L('M130,309 q3,3 6,1', INK, 2.2));
  s += ['M296,266 q-4,20 -20,32', 'M302,268 q-2,26 -6,44', 'M309,268 q4,24 10,38', 'M315,265 q8,18 24,26'].map((d, i) => L(d, '#EBD3AE', 3, drawn(300 + i * 250, 1400))).join('');
  s += P('M305,176 C301,198 268,206 268,238 C268,262 286,270 305,270 C324,270 342,262 342,238 C342,206 309,198 305,176z', '#D98A4E') + P('M305,176 C303,204 288,214 288,240 C288,258 295,268 305,270 C286,270 268,262 268,238 C268,206 301,198 305,176z', '#EDA868') + L('M311,206 q15,16 14,38', '#B86C36', 2.6);
  s += `${mo('grow', 2150, 700, P('M299,196 C296,150 298,110 301,66 h8 C311,110 314,150 311,196z', G2), from(305, 196))}${mo('sprout', 2600, 450, leaf(303, 142, 78, 15, -116), from(303, 142))}${mo('sprout', 2700, 450, leaf(307, 138, 82, 15, -60), from(307, 138))}${mo('bloom', 2700, 650, head(c.flower, 305, 44, 78))}`;
  return frame(s, `A bulb spent ${c.big} ${c.unit}, then broke through the snow as a flower marked ${c.title}.`);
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
  const leaping = `<g transform="translate(0,-18)">${L('M-22,6 L-52,2 L-40,18 L-64,28', leg, 9)}${L('M-64,28 l-10,-3 M-64,28 l-8,6', leg, 4)}${P('M-34,8 C-34,-16 -8,-24 14,-22 C36,-20 44,-6 38,4 C30,18 -28,24 -34,8z', '#6DB55F')}${P('M-26,12 C-8,20 24,16 38,4 C34,18 -14,26 -26,12z', '#E6EFB4')}${L('M16,10 L34,24 L46,18', leg, 7)}${L('M46,18 l8,-3 M46,18 l7,4', leg, 3.6)}${eye(22, -23)}${L('M24,-2 q9,2 14,-5', INK, 2.4)}<ellipse cx="17" cy="-5" rx="5" ry="3" fill="#F2A0A9" opacity=".8"/></g>`;
  const sitting = `${P('M-27,-3 C-34,-26 -12,-41 10,-40 C31,-39 36,-24 25,-14 L20,-2z', '#6DB55F')}${P('M8,-14 C18,-12 27,-16 29,-23 C30,-14 24,-6 19,-2 H4z', '#E6EFB4')}${L('M15,-15 L18,-3 h9', leg, 6)}<ellipse cx="-11" cy="-12" rx="17" ry="11.5" fill="${leg}"/>${L('M-22,-3 H4', leg, 6.5)}${eye(13, -42)}${L('M17,-24 q8,2 13,-4', INK, 2.4)}<ellipse cx="11" cy="-26" rx="5" ry="3" fill="#F2A0A9" opacity=".8"/>`;
  // across (steady), up and over (gravity), nose up then nose down; and two poses that swap at take-off and landing
  s += `<g transform="translate(${xb},${yb})">${mo('slide', T0, LEAP, mo('arc', T0, LEAP, `<g transform="scale(${back ? -1 : 1},1)">${mo('hide', T0, LEAP, mo('crouch', T0 - 330, 330, mo('crouch', land, 420, sitting, from(0, 0)), from(0, 0)))}${mo('show', T0, LEAP, mo('pitch', T0, LEAP, leaping))}</g>`, `--ya:${f1(ya - yb)}px;--yp:${f1(peak - yb + 18)}px;`), `${move(xa - xb)}--e:linear;`)}</g>`;
  const lift = Math.min(perch(j.from), perch(j.to)) < 172 && !both ? 24 : 0; // tall signs: the number moves up out of their way
  s += T(200, 142 - lift, j.gap, 58, 800, INK, 'middle', 'd', `letter-spacing="-1.5" ${count(T0, LEAP, 1)}`) + T(200, 163 - lift, 'years in one leap', 15, 800, INK, 'middle', 'd');
  return frame(s, `A frog leaps ${j.gap} years, from ${j.from.title}, ${j.from.year}, to ${j.to.title}, ${j.to.year}.`);
}

// ---------------------------------------------------------------- page to screen: movie night in the garden
export function movieScene(sc) {
  const H = 226;
  let s = R(0, 0, 400, H, 0, '#23405A') + mo('slide', 100, 1400, P('M352,22 a18,18 0 1 0 18,25 a15,15 0 0 1 -18,-25z', '#F7DE9A'), move(-14, 46)) + P('M0,150 q100,-22 200,-8 q110,14 200,-8 V226 H0z', '#1F5A4A');
  const tree = (x) => L(`M${x},196 V52`, '#6B4A33', 11) + P(`M${x - 44},66 q-8,-30 22,-36 q6,-26 32,-20 q28,0 28,26 q22,12 6,34 q-16,18 -44,12 q-34,8 -44,-16z`, '#2F7A5B') + P(`M${x - 28},50 q6,-20 26,-22`, 'none', 'stroke="#4E9A78" stroke-width="4" stroke-linecap="round"');
  s += tree(54) + tree(346);
  // The sheet unrolls, the projector flickers on, and the count appears in the light.
  s += L('M54,58 Q200,34 346,58', '#C9A77A', 2.6, drawn(100, 450)) + mo('unroll', 550, 700, P('M92,54 Q200,38 308,54 V158 Q200,166 92,158z', '#FFF9E8') + P('M92,54 Q200,38 308,54 V62 Q200,46 92,62z', '#E8DEC2'), from(200, 46));
  s += mo('flicker', 1400, 600, P('M200,198 L96,160 Q200,168 304,160z', '#FFF3C2', 'opacity=".16"'));
  s += mo('flicker', 1500, 600, T(200, 118, sc.count, 62, 800, PK, 'middle', 'd', `letter-spacing="-1.5" ${count(1600, 900)}`) + T(200, 141, `of ${sc.total} books hit the screen`, 14, 800, INK, 'middle', 'd'));
  s += R(182, 194, 34, 18, 4, '#D9794F') + R(176, 212, 46, 5, 2, '#8A5F3E') + R(193, 187, 13, 9, 3, '#F5BE3E');
  // two garden chairs and a picnic basket
  const chair = (x, c) => P(`M${x},206 l-9,-30 h26 l5,30z`, c) + L(`M${x - 4},206 l-6,14 M${x + 20},206 l6,14 M${x - 12},200 h38`, '#B98552', 4);
  s += chair(98, '#F28CA9') + chair(284, '#7FC4B8') + grass(30, 216, 1, '#3E8A6B') + grass(372, 214, 1, '#3E8A6B') + grass(148, 218, 0.8, '#3E8A6B') + grass(252, 218, 0.8, '#3E8A6B');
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
  let s = R(0, 0, 400, H, 0, '#CBE6F2') + cloud(338, 44, 0.8) + P('M0,150 q110,-32 210,-12 q110,18 190,-8 V250 H0z', G4);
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
  s += grass(20, 238, 0.9, G3) + grass(380, 236, 0.9, G3);
  return frame(s, `The word ${word} spelled out in wooden garden markers, worth ${score} points.`, H);
}

// ---------------------------------------------------------------- reading era: a picnic radio tuned to your decade
export function radioScene(d) {
  const n = d.bins.length;
  let s = R(0, 0, 400, 340, 0, '#CDE9F3') + cloud(70, 52, 0.9) + cloud(196, 30, 0.6) + P('M0,170 q110,-40 220,-12 q100,22 180,-10 V340 H0z', G4) + P('M0,230 q200,-26 400,0 v110 H0z', G3);
  // the blanket, in broad stripes
  s += P('M22,282 H378 L400,332 V340 H0 V332z', '#FFF6E4');
  for (let i = 0; i < 5; i++) s += P(`M${f1(22 + i * 79)},282 h40 L${f1(45 + i * 88)},340 h-45z`, '#F28CA9');
  // The needle sweeps the whole band before it settles, then the bird on top joins in.
  const TUNED = 2450;
  const bird = `<g transform="translate(326,97)">${L('M-5,-6 V-1 M4,-6 V-1 M-9,-1 H-3 M0,-1 H6', '#B9772F', 2.4)}${P('M-20,-41 C-26,-41 -30,-39 -32,-36 C-28,-35 -24,-35 -20,-35z', '#F5BE3E')}${P('M-20,-36 C-25,-35 -27,-34 -28,-31 C-25,-30 -22,-30 -19,-32z', '#E5A42B')}${P('M-23,-35 C-23,-45 -15,-50 -7,-49 C2,-48 6,-41 12,-35 C20,-28 27,-21 33,-17 L52,-11 C55,-9 54,-5 50,-5 L30,-6 C22,-3 12,-2 2,-3 C-12,-4 -22,-12 -23,-23 C-23.6,-28 -23,-31 -23,-35z', '#5B8FC7')}${P('M-23.2,-26 C-16,-30 -9,-26 -5,-18 C-2,-11 4,-6 12,-3.2 C8,-2.6 5,-2.7 2,-3 C-12,-4 -22.6,-12 -23.2,-26z', '#FBE3C0')}${P('M-1,-27 C8,-29 16,-22 24,-15 C29,-11 34,-10 38,-9 C25,-5 9,-7 2,-14 C-3,-18 -4,-24 -1,-27z', '#3F6EA3')}<circle cx="-12.5" cy="-39" r="2.9" fill="${INK}"/><circle cx="-13.5" cy="-40" r="1" fill="#fff"/><ellipse cx="-9" cy="-32.5" rx="3" ry="2" fill="#F28CA9"/></g>`;
  // notes, floating up out of its beak
  const note = (x, y, c, k, r) => `<g transform="translate(${x},${y}) scale(${k}) rotate(${r})">${L('M7,0 V-26 q11,3 12,13', c, 3.6)}<ellipse cx="1" cy="1" rx="7.5" ry="5.6" transform="rotate(-18 1 1)" fill="${c}"/></g>`;
  s += mo('drift', TUNED + 100, 900, note(226, 84, INK, 0.75, 8), move(62, -22)) + mo('drift', TUNED + 300, 900, note(252, 62, PK, 1, -8), move(36, 0)) + mo('drift', TUNED + 500, 900, note(280, 36, INK, 0.7, 4), move(8, 24));
  // the radio
  s += `<ellipse cx="200" cy="302" rx="176" ry="11" fill="rgba(37,56,47,.2)"/>` + L('M92,104 V84 q0,-14 14,-14 H190 q14,0 14,14 V104', '#B98552', 9) + R(30, 100, 340, 200, 26, '#C23668') + R(30, 96, 340, 196, 26, '#EF6A97') + R(42, 108, 316, 172, 18, '#F791B2');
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
  s += grass(16, 268, 1, G1) + grass(386, 262, 1, G1) + grass(12, 236, 0.8, G2);
  return frame(s, `A garden radio with a tuner marked in decades, set to ${d.bins[d.peak].label}. ${d.bins.map((b) => `${b.label}: ${b.n}`).join('. ')}`);
}

// ---------------------------------------------------------------- where authors are from: the world as a garden pond with lawns
export const PLOTS = ['#F591B5', '#E4598D', '#B9245F'];
export const plotShade = (n, max) => (n >= max * 0.6 ? PLOTS[2] : n > 1 ? PLOTS[1] : PLOTS[0]);
export function worldScene(rows) {
  let H = 272;
  const merged = new Map();
  rows.forEach((r) => {
    const m = mapName(r.label);
    if (m) merged.set(m, (merged.get(m) || 0) + r.count);
  });
  const lit = [...merged].map(([name, n]) => ({ name, n })).sort((p, q) => q.n - p.n);
  const max = Math.max(1, ...rows.map((r) => r.count));

  // Frame the countries that matter, with room above for their signs.
  const AR = 400 / H;
  let [l, t, r, b] = [40, MAP_TOP, 980, MAP_BOTTOM];
  if (lit.length) {
    const bb = lit.map((c) => COUNTRIES[c.name][4]);
    l = Math.min(...bb.map((q) => q[0])) - 30;
    t = Math.min(...bb.map((q) => q[1])) - 44;
    r = Math.max(...bb.map((q) => q[2])) + 30;
    b = Math.max(...bb.map((q) => q[3])) + 26;
  }
  const vw = Math.min(940, Math.max(r - l, (b - t) * AR, 420));
  const vx = vw >= 940 ? 58 : Math.max(30, Math.min(985 - vw, (l + r) / 2 - vw / 2));
  const u = vw / 400; // one card pixel, in map units
  // Keep the land filling the picture: a strip of water above for the signs, a strip below, and no more than that.
  // A view of the whole world is wider than it is tall, so its picture is shorter and the list gets the space.
  const [above, below] = [26, 20];
  H = Math.min(H, Math.round((MAP_BOTTOM - MAP_TOP) / u + above + below));
  const vh = H * u;
  const vy = Math.max(MAP_TOP - above * u, Math.min(MAP_BOTTOM + below * u - vh, (t + b) / 2 - vh / 2));
  const X = (x) => (x - vx) / u;
  const Y = (y) => (y - vy) / u;

  const isLit = new Set(lit.map((c) => c.name));
  const all = Object.entries(COUNTRIES).filter(([, c]) => c[3]);
  const land = all.map(([, c]) => c[3]).join('');
  const lift = 5 * u;
  const pathAt = (d, dy, fill, stroke, w) => `<path transform="translate(0,${f1(dy)})" d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${f1(w)}" stroke-linejoin="round"/>`;
  let g = pathAt(land, lift, '#A9DCE3', '#A9DCE3', 13 * u) + pathAt(land, lift, '#8A5F3E', '#8A5F3E', 2.6 * u) + pathAt(land, 0, '#8CC68F', '#8CC68F', 2.6 * u);
  lit.forEach((c, i) => {
    const [x, y, area, d] = COUNTRIES[c.name];
    const fill = plotShade(c.n, max);
    g += mo('fade', 350 + Math.min(i, 9) * 190, 450, d ? pathAt(d, 0, fill, area < 90 ? fill : '#FFF6E4', (area < 90 ? 3 : area < 600 ? 0.6 : 1.3) * u) : `<path d="M${x},${f1(y - 6 * u)} l${f1(6 * u)},${f1(6 * u)} l${f1(-6 * u)},${f1(6 * u)} l${f1(-6 * u)},${f1(-6 * u)}z" fill="${fill}" stroke="#FFF6E4" stroke-width="${f1(1.3 * u)}"/>`);
  });

  // Signs for the biggest few: each stands on its own country and never covers another one's.
  const boxes = [];
  const spots = lit.map((c) => [X(COUNTRIES[c.name][0]), Y(COUNTRIES[c.name][1])]);
  let signs = '';
  lit.slice(0, 7).forEach((c, i) => {
    if (boxes.length >= 5) return;
    const name = { 'United Kingdom': 'UK', 'United States': 'USA', 'United Arab Emirates': 'UAE' }[c.name] || c.name;
    if (name.length > 13) return;
    const text = `${name} ${c.n}`;
    const w = wide(text, 13) + 24;
    const [px, py] = spots[i];
    for (const [dx, up] of [[0, 15], [w * 0.3, 15], [-w * 0.3, 15], [0, 27], [w * 0.36, 27], [-w * 0.36, 27]]) {
      const box = [px + dx - w / 2, py - up - 24, w, 24];
      if (box[0] < 6 || box[0] + w > 394 || box[1] < 6) continue;
      if (boxes.some((o) => box[0] < o[0] + o[2] + 4 && o[0] < box[0] + w + 4 && box[1] < o[1] + o[3] + 4 && o[1] < box[1] + 28)) continue;
      if (spots.some(([a, z], j) => j !== i && a > box[0] - 3 && a < box[0] + w + 3 && z > box[1] - 4 && z < box[1] + 29)) continue;
      boxes.push(box);
      signs += mo('stake', 480 + i * 190, 400, `${L(`M${f1(px)},${f1(py + 3)} V${f1(box[1] + 18)}`, '#8A5F3E', 4)}${R(box[0], box[1] + 3, w, 24, 6, '#D9A871')}${R(box[0], box[1], w, 24, 6, '#F3CF9E')}${T(box[0] + w / 2, box[1] + 16.6, text, 13, 800, INK, 'middle', 'd')}`);
      return;
    }
  });
  const clear = (x, y, rad) => !boxes.some((o) => x > o[0] - rad && x < o[0] + o[2] + rad && y > o[1] - rad && y < o[1] + o[3] + rad + 14);

  // Trees on the lawns nobody is from yet
  let trees = '';
  let nT = 0;
  all.filter(([nme, c]) => !isLit.has(nme) && c[2] > 1500).sort((p, q) => q[1][2] - p[1][2]).forEach(([, c]) => {
    const [x, y] = [X(c[0]), Y(c[1])];
    if (nT > 8 || x < 14 || x > 386 || y < 24 || y > H - 8 || !clear(x, y, 10)) return;
    const k = nT % 2;
    trees += L(`M${f1(x)},${f1(y + 4)} v-8`, '#7A4E34', 3) + (k ? P(`M${f1(x - 8)},${f1(y - 3)} L${f1(x)},${f1(y - 23)} L${f1(x + 8)},${f1(y - 3)}z`, G1) : `<ellipse cx="${f1(x)}" cy="${f1(y - 12)}" rx="8.5" ry="10" fill="${G2}"/>`);
    nT++;
  });
  // A paper boat and ripples, wherever there is open water in view
  let sea = '';
  let boat = false;
  // each spot comes with the open water it is reached from, so the boat never crosses land
  [[372, 175, 0.2, 1], [112, 250, -1, 0], [418, 318, 0, 1], [672, 318, 0, 1], [230, 345, -0.3, 1], [820, 160, 1, 0]].forEach(([mx, my, ox, oy]) => {
    const [x, y] = [X(mx), Y(my)];
    if (x < 34 || x > 366 || y < 30 || y > H - 22 || !clear(x, y, 22)) return;
    // never moored on top of a country that counts
    if (spots.some(([p, q]) => Math.abs(p - x) < 40 && q > y - 50 && q < y + 24)) return;
    if (!boat) {
      sea += mo('slide', 0, 2800, `<g transform="translate(${f1(x)},${f1(y)})">${L('M-34,17 q8,-6 16,0 q8,6 16,0 q8,-6 16,0 q8,6 16,0', '#E4F6F8', 2.8)}${mo('rock', 0, 700, `${P('M-25,2 H27 C24,13 17,18 8,18 H-10 C-18,18 -23,12 -25,2z', '#A9562F')}${P('M-25,2 H27 L26,7 H-24z', CR)}${L('M1,2 V-42', '#6B4A33', 3)}${P('M4,-38 C17,-29 23,-15 22,-3 H4z', CR)}${P('M4,-27 C8,-27 13,-27 16,-26 C19,-21 21,-16 21.6,-12 H4z', '#EF6A97')}${P('M-2,-34 C-7,-20 -13,-9 -21,-3 H-2z', '#F7C65B')}${P('M1,-42 l11,3.5 l-11,3.5z', PK)}`, `--n:4;${from(0, 16)}`)}</g>`, `${move(ox * (oy ? H - y : ox < 0 ? x + 40 : 440 - x), oy * (H - y + 40))}--e:cubic-bezier(.3,.5,.4,1);`);
      boat = true;
    } else sea += L(`M${f1(x - 13)},${f1(y)} q6.5,-5 13,0 q6.5,5 13,0`, '#A9DCE3', 3);
  });
  const s = R(0, 0, 400, H, 0, '#6FB9C9') + `<g transform="scale(${(1 / u).toFixed(5)}) translate(${f1(-vx)},${f1(-vy)})">${g}</g>` + sea + trees + signs;
  return frame(s, `The world as a garden: lawns for land, a pond for the sea. ${rows.map((x) => `${x.label}: ${x.count}`).join(', ')}`, H);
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

// ---------------------------------------------------------------- reader type: seven pots on a windowsill, one per weekday
export function sillScene(hist) {
  const H = 262;
  const bk = hist.buckets;
  const mx = Math.max(...bk.map((b) => b.count), 1);
  const top = bk.reduce((m, b, i) => (b.count > bk[m].count ? i : m), 0);
  const pots = ['#D9794F', '#7FC4B8', '#E3A93C', '#8E77C2', '#5B8FC7', '#D98AA3', '#C98F5E'];
  let s = R(0, 0, 360, H, 0, '#F6E6C8') + R(14, 12, 332, 196, 10, '#fff') + R(22, 20, 154, 180, 5, '#CBE6F2') + R(184, 20, 154, 180, 5, '#CBE6F2');
  s += P('M22,160 q80,-26 154,-10 v45 q0,5 -5,5 h-144 q-5,0 -5,-5z M184,148 q80,-14 154,8 v39 q0,5 -5,5 h-144 q-5,0 -5,-5z', G4) + `<g transform="translate(66,54) scale(.7)">${cloud(0, 0, 1)}</g>`;
  s += R(0, 206, 360, 12, 0, '#C98F5E') + R(0, 218, 360, 44, 0, '#A9703F');
  bk.forEach((b, i) => {
    const x = 32 + i * 49.3;
    const on = i === top;
    const h = b.count ? 10 + (b.count / mx) * 98 : 0;
    const y = 172 - h;
    let g = '';
    // Every plant grows at the same pace, so the busiest day is still climbing after the rest have stopped.
    const t = 250 + (h / 108) * 2000;
    if (h) {
      g += L(`M${f1(x)},176 V${f1(y)}`, G1, 4, drawn(250, t - 250, '--e:linear;'));
      if (h > 26) for (let k = 0; k * 24 < h - 26; k++) g += mo('sprout', 250 + ((k * 24 + 22) / 108) * 2000, 380, leaf(x, 164 - k * 24, 19, 7, k % 2 ? -28 : -152), from(x, 164 - k * 24));
      g += on ? mo('bloom', t - 50, 650, head('sunflower', x, y - 6, 54)) : mo('slide', 250, t - 250, leaf(x, y + 3, 16, 6.5, -52) + leaf(x, y + 3, 16, 6.5, -128), `${move(0, 172 - y)}--e:linear;`);
    }
    g += P(`M${f1(x - 15)},178 h30 l-4,25 q-1,4 -5,4 h-12 q-4,0 -5,-4z`, pots[i]) + R(x - 18, 172, 36, 9, 3.5, pots[i]) + R(x - 18, 172, 36, 9, 3.5, 'rgba(255,255,255,.22)');
    s += g;
    s += T(x, 236, b.letter, 14, 800, '#fff', 'middle', 'd') + T(x, 253, b.count, 13, 700, on ? '#FFE08A' : 'rgba(255,255,255,.82)', 'middle', 'n', b.count ? count(250, t - 250, 1) : '');
  });
  return `<svg viewBox="0 0 360 ${H}" width="100%" style="display:block" role="img" aria-label="Seven pots on a windowsill, one for each weekday. ${bk.map((b) => `${b.letter} ${b.count}`).join(', ')}">${s}</svg>`;
}
