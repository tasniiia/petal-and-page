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
const FONT = { d: "'Bricolage Grotesque'", h: "'Caveat'", n: "'Nunito Sans'" };

const T = (x, y, t, sz, w, fill, a, ff, ex) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${a || 'middle'}" ${ex || ''} style="font:${w || 700} ${sz}px ${FONT[ff || 'n']},sans-serif;fill:${fill || INK}">${e(t)}</text>`;
const L = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c || INK}" stroke-width="${w || 3}" stroke-linecap="round" stroke-linejoin="round" ${x || ''}/>`;
const P = (d, f, x) => `<path d="${d}" fill="${f}" ${x || ''}/>`;
const R = (x, y, w, h, r, f, x2) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${f}" ${x2 || ''}/>`;
const rise = (i, s, step = 90) => `<g class="pp-rise" style="animation-delay:${Math.min(i * step, 1200)}ms">${s}</g>`;
const head = (id, x, y, z) => `<svg x="${f1(x - z / 2)}" y="${f1(y - z / 2)}" width="${f1(z)}" height="${f1(z)}" viewBox="-30 -30 60 60" overflow="visible" aria-hidden="true"><use href="#hd-${id}"/></svg>`;
const leaf = (x, y, l, w, a, c1, c2) =>
  `<g transform="translate(${f1(x)},${f1(y)}) rotate(${a})">${P(`M0,0 C${l * 0.25},${-w} ${l * 0.75},${-w * 0.9} ${l},0 C${l * 0.75},${w * 0.9} ${l * 0.25},${w} 0,0z`, c1 || G2)}${P(`M0,0 C${l * 0.25},${-w} ${l * 0.75},${-w * 0.9} ${l},0z`, c2 || G3)}${L(`M2,0 H${l * 0.82}`, 'rgba(255,255,255,.35)', 1.4)}</g>`;

/** Shortens at a word, never mid-word unless one word is too long by itself. */
export const clip = (t, n) => {
  const s = String(t);
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > n * 0.45 ? cut.slice(0, sp) : cut).replace(/[\s,;:.-]+$/, '')}\u2026`;
};
/** Splits a title over at most `lines` lines of about `n` characters. */
const wrap = (t, n, lines) => {
  const out = [''];
  const words = String(t).split(' ');
  for (let i = 0; i < words.length; i++) {
    const cur = out[out.length - 1];
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (next.length <= n || !cur) out[out.length - 1] = next;
    else if (out.length < lines) out.push(words[i]);
    else {
      out[out.length - 1] = clip(`${cur} ${words.slice(i).join(' ')}`, n);
      break;
    }
  }
  return out.map((l) => clip(l, n));
};
const wide = (t, sz) => String(t).length * sz * 0.57;

// a wooden plant marker; `b` is a small second line
const tag = (x, y, a, b, rot = 0, o = {}) => {
  const ls = Array.isArray(a) ? a : [a];
  const sz = o.sz || 14;
  const w = o.w || Math.max(62, Math.max(...ls.map((l) => wide(l, sz)), b ? wide(b, 12) * 0.98 : 0) + 22);
  const h = ls.length * (sz + 2) + (b ? 15 : 0) + 11;
  return `<g transform="translate(${f1(x)},${f1(y)}) rotate(${rot})">${P(`M-5,0 h10 v${o.leg || 34} l-5,9 l-5,-9z`, '#B98552')}${R(-w / 2, -h, w, h + 4, 7, '#D9A871')}${R(-w / 2, -h, w, h, 7, '#EBC08B')}${ls.map((l, i) => T(0, -h + sz + 4 + i * (sz + 2), l, sz, 800, INK, 'middle', 'd')).join('')}${b ? T(0, -8, b, 12, 700, SOFT) : ''}</g>`;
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
  let s = R(0, 0, 400, H, 0, '#BFE3EE') + cloud(330, 46, 0.95) + P('M0,150 q100,-34 210,-12 q110,18 190,-8 V262 H0z', G4);
  for (let x = 6; x < 400; x += 32) s += P(`M${x},214 v-62 l10,-11 l10,11 v62z`, CR);
  s += R(0, 166, 400, 8, 0, '#F1EAD6') + R(0, 194, 400, 8, 0, '#F1EAD6');
  s += R(0, 206, 400, 56, 0, '#8A5F3E') + R(0, 206, 400, 7, 0, '#A2754F');
  s += T(24, 72, b.n, 74, 800, INK, 'start', 'd', 'letter-spacing="-2"');
  const nx = 24 + String(b.n).length * 41 + 12;
  s += T(nx, 45, b.n === 1 ? 'book' : 'books', 23, 800, PK, 'start', 'd') + T(nx, 70, `in ${b.days} ${b.days === 1 ? 'day' : 'days'}`, 23, 800, INK, 'start', 'd');
  b.plants.forEach((p, i) => {
    const x = n > 1 ? lx + i * step : 200;
    const h = 44 + p.pct * 66 - (stagger && i % 2 ? 18 : 0);
    const y = by - h;
    s += rise(i, `${L(`M${f1(x)},${by} V${f1(y + 6)}`, G1, 4)}${leaf(x, by - h * 0.3, sz * 0.5, sz * 0.18, i % 2 ? -36 : -144)}${head(p.flower, x, y, sz)}${p.vols > 1 ? R(x + sz * 0.1, y - sz * 0.72, 30, 18, 9, PK) + T(x + sz * 0.1 + 15, y - sz * 0.72 + 13.5, `\u00d7${p.vols}`, 12, 800, '#fff', 'middle', 'd') : ''}`);
  });
  s += T(20, 246, b.from, 14, 800, '#FBE3C0', 'start', 'd') + T(380, 246, b.to, 14, 800, '#FBE3C0', 'end', 'd') + L('M96,241 H304', 'rgba(251,227,192,.4)', 2.4);
  return frame(s, `${b.n} books finished between ${b.from} and ${b.to}, one flower for each. A taller stem is a longer book.`, H);
}

// ---------------------------------------------------------------- shelf time: a snail race, one snail per genre
export function snailScene(rows) {
  const lane = 58;
  const top = 14;
  const H = top + rows.length * lane + 12;
  const shells = [['#D9794F', '#9A4B2B'], ['#E3A93C', '#A8741B'], ['#D6477A', '#962D53'], ['#5B8FC7', '#355F8D'], ['#8E77C2', '#5F4A92']];
  let s = R(0, 0, 400, H, 0, '#9CCB9C');
  rows.forEach((r, i) => {
    const y = top + i * lane;
    if (i % 2) s += R(0, y, 400, lane, 0, '#8FC191');
    const end = 118 + (Math.max(4, r.pct) / 100) * 200;
    const gy = y + 48;
    s += L(`M22,${gy} H${f1(end - 14)}`, 'rgba(255,255,255,.62)', 7);
    s += T(22, y + 29, r.label, 16, 800, INK, 'start', 'd');
    s += rise(i, `${snail(end, gy + 3, 0.95, 0, shells[i % 5][0], shells[i % 5][1])}${T(end + 36, gy - 2, parseInt(r.count, 10), 17, 800, INK, 'start', 'd')}`, 140);
    s += grass(384, y + 22 + (i % 2) * 22, 0.7, G1);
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
    const ls = wrap(it.title, 15, cv ? 1 : 2);
    const art = cv
      ? `<image href="${cv}" x="${f1(cx - 29)}" y="${y + 24}" width="58" height="87" preserveAspectRatio="xMidYMid slice"/><rect x="${f1(cx - 29)}" y="${y + 24}" width="58" height="87" rx="2" fill="none" stroke="rgba(37,56,47,.25)"/>`
      : L(`M${f1(cx)},${y + 98} V${y + 58}`, G2, 4) + leaf(cx, y + 90, 22, 8, -30) + leaf(cx, y + 90, 22, 8, -150) + head(it.flower, cx, y + 54, 54);
    const ty = cv ? y + 126 : y + (ls.length > 1 ? 113 : 119);
    s += rise(i, `<g transform="rotate(${[-2, 1.4, -1.2, 1.8, -1.6][i % 5]} ${f1(cx)} ${y + h / 2})">${R(x + 3, y + 5, w, h, 4, 'rgba(60,34,14,.28)')}${R(x, y, w, h, 4, CR)}${P(`M${f1(x)},${y + 16} v-12 q0,-4 4,-4 h${w - 8} q4,0 4,4 v12z`, d)}${L(`M${f1(x + 6)},${y + 8} H${f1(x + w - 6)}`, 'rgba(255,255,255,.55)', 1.6)}${art}${ls.map((l, k) => T(cx, ty + k * 13, l, 12, 800, INK, 'middle', 'd')).join('')}${P(`M${f1(x)},${y + h - 27} h${w} v23 q0,4 -4,4 h-${w - 8} q-4,0 -4,-4z`, c)}${T(cx, y + h - 8.5, `${it.days} ${it.days === 1 ? 'day' : 'days'}`, 15, 800, INK, 'middle', 'd')}</g>`, 110);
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
  s += P('M126,298 L250,276 v14 L132,306z', G1, 'opacity=".42"') + P(`${d}z`, G1, 'opacity=".42"');
  s += P('M116,300 C112,240 122,190 128,130 L144,130 C138,190 132,240 138,300z', G2) + L('M122,296 C120,240 129,190 134,134', G3, 3);
  s += leaf(125, 248, 82, 26, -158) + leaf(130, 214, 78, 25, -24) + leaf(130, 176, 56, 18, -150) + head(h.flower, 134, 92, 170) + P('M96,304 q30,-16 64,0z', '#8A5F3E');
  s += P('M286,290 q24,-14 50,0z', '#8A5F3E') + L('M311,284 C310,256 306,238 316,226 q10,-10 20,-2', G2, 5) + leaf(310, 268, 26, 9, -150) + leaf(310, 260, 24, 8, -28);
  s += P('M334,214 q15,2 14,16 q-2,11 -12,10 q-9,-3 -8,-14 q1,-8 6,-12z', G3) + P('M336,239 q5,8 9,1 q2,-5 -1,-8 q-4,8 -8,7z', '#F5BE3E');
  const a = wrap(h.first, 13, 2);
  const tw = Math.max(62, ...a.map((l) => wide(l, 14))) + 22;
  s += tag(Math.max(62, tw / 2 + 9), 288, a, '5 out of 5', -4) + tag(226, 300, 'The next one', `${h.nextRating} out of 5`, 3) + snail(352, 328, 0.66, 1);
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
    s += P(`M${f1(x - 12)},${f1(y)} h24 l-12,25z`, c);
  });
  const by = 268;
  s += L(`M330,262 q34,10 40,-8 q2,-14 -10,-14 q-8,2 -4,10`, G1, 4) + leaf(350, 262, 40, 16, 20);
  s += rise(1, pumpkin(246, by, R0), 200);
  // rosette
  s += rise(4, `<g transform="translate(300,170)">${P('M-10,10 l-10,42 l13,-8 l7,12 l5,-46z', '#A82D5B')}${P('M10,10 l10,42 l-13,-8 l-7,12 l-5,-46z', '#C23668')}${P(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const k = i % 2 ? 22 : 28; return `${i ? 'L' : 'M'}${f1(Math.cos(a) * k)},${f1(Math.sin(a) * k)}`; }).join('') + 'z', PK)}<circle r="18" fill="${CR}"/>${T(0, 6.5, '1st', 17, 800, PK, 'middle', 'd')}</g>`, 160);
  s += rise(0, pumpkin(72, by, r1), 200) + leaf(72 + r1, by - 2, 24, 9, -12);
  const sg = (x, it) => {
    const t = clip(it.title, 19);
    const w = Math.max(112, wide(t, 14) + 20);
    return R(x - w / 2, 282, w, 47, 8, '#D9A871') + R(x - w / 2, 279, w, 47, 8, '#EBC08B') + T(x, 298, t, 14, 800, INK, 'middle', 'd') + T(x, 316, `${it.pages.toLocaleString('en-US')} pages`, 13, 700, SOFT);
  };
  s += sg(92, b.shortest) + sg(278, b.longest);
  return frame(s, `A tiny pumpkin for ${b.shortest.title}, ${b.shortest.pages} pages, beside a prize pumpkin for ${b.longest.title}, ${b.longest.pages} pages.`);
}

// ---------------------------------------------------------------- devoted fan: a bench with their name on it, and their books on the seat
export function benchScene(f) {
  const seat = 238;
  const books = f.books;
  const mx = Math.max(...books.map((b) => b.pages));
  // thickness follows page count, then the whole pile is fitted to the space above the seat
  const raw = books.map((b) => 15 + (b.pages / mx) * 17);
  const k = Math.min(1.12, 186 / raw.reduce((a, x) => a + x, 0));
  let s = R(0, 0, 400, 340, 0, '#D3EBDD') + `<circle cx="336" cy="62" r="30" fill="#FFD27A"/>` + cloud(262, 44, 0.75) + P('M0,196 q100,-34 210,-10 q110,20 190,-8 V340 H0z', G4) + P('M0,284 q200,-14 400,0 v56 H0z', G3);
  // a tree leaning over the bench
  s += P('M-6,300 C10,220 6,130 -10,60 L22,60 C28,130 30,220 46,300z', '#8A5F3E') + P('M-20,-10 H150 q14,26 -10,42 q4,30 -28,34 q-14,22 -42,12 q-22,18 -46,6 q-14,8 -24,4z', '#4E8F6B') + P('M-20,-10 H112 q8,20 -14,30 q-2,22 -28,22 q-16,16 -38,8 q-16,10 -32,2z', '#69AB82');
  // the bench
  const wood = (y, h, c) => R(56, y, 316, h, 5, c);
  s += R(76, 166, 11, 134, 3, '#7A4E34') + R(341, 166, 11, 134, 3, '#7A4E34');
  s += wood(170, 17, '#C98F5E') + wood(194, 17, '#D29A69');
  const nm = clip(f.author, 26);
  const nsz = Math.min(15, 132 / (nm.length * 0.57));
  s += wood(seat, 14, '#E0AA78') + wood(seat + 14, 6, '#B97F4E') + R(70, seat + 18, 13, 52, 3, '#8A5F3E') + R(345, seat + 18, 13, 52, 3, '#8A5F3E');
  // the pile
  let y = seat;
  const cx = 154;
  const cols = [CR, '#8CC7E8', '#F7C65B', '#9BCFA6', '#C3AFE6'];
  books.forEach((b, i) => {
    const h = raw[i] * k;
    y -= h;
    const w = 178 - ((i * 37) % 22);
    const x = cx - w / 2 + (((i * 53) % 15) - 7);
    const loved = b.rating === 5;
    const c = loved ? '#F28CA9' : cols[i % 5];
    const room = w - 28;
    const sz = Math.max(Math.min(10.5, h * 0.62), Math.min(14.5, h * 0.62, room / ((b.title || ' ').length * 0.55)));
    s += rise(i, `${R(x, y, w, h - 1, 3.5, c)}${R(x + 7, y, 4, h - 1, 0, 'rgba(37,56,47,.18)')}${R(x + w - 11, y, 4, h - 1, 0, 'rgba(37,56,47,.18)')}${sz > 8 ? T(x + w / 2, y + h / 2 + sz * 0.34 - 0.5, clip(b.title || '', Math.floor(room / (sz * 0.54))), f1(sz), 800, INK, 'middle', 'd') : ''}`, 120);
  });
  // a cat, asleep on the other end
  s += rise(books.length, `<g transform="translate(300,${seat})">${P('M-46,0 C-54,-34 -22,-48 8,-44 C38,-40 50,-22 46,0z', '#E9A45B')}${P('M-46,0 C-50,-24 -34,-36 -18,-34 C-26,-20 -22,-6 -8,0z', '#F3B975')}${P('M-52,-14 l-2,-19 l12,8 q8,-3 15,0 l11,-9 l0,20 q2,18 -18,18 q-19,0 -18,-18z', '#F3B975')}${L('M-46,-10 q3,3 7,0 M-32,-10 q3,3 7,0', INK, 2)}${L('M-38,-5 h4', '#C9774F', 2.4)}${L('M44,-4 q14,2 8,-12', '#E9A45B', 8)}${L('M8,-42 q4,8 0,14 M22,-38 q4,8 1,13', '#C9834A', 3.4)}</g>`, 120);
  s += T(338, 178, 'z', 16, 800, INK, 'middle', 'd', 'opacity=".55"') + T(350, 164, 'z', 12, 800, INK, 'middle', 'd', 'opacity=".55"');
  // the brass plate on the front of the seat
  s += L('M120,258 v12 M300,258 v12', '#7A4E34', 2.4) + R(116, 268, 188, 40, 8, '#D9A33A') + R(119, 271, 182, 34, 6, '#F5CF6B') + T(210, 286, nm, f1(nsz), 800, INK, 'middle', 'd') + T(210, 300, 'reserved', 11.5, 700, SOFT);
  s += grass(24, 326, 1.1, G1) + grass(92, 332, 0.9, G1) + grass(332, 330, 1.1, G1) + grass(384, 322, 0.9, G1);
  return frame(s, `A garden bench reserved for ${f.author}, with a pile of their books on the seat: ${books.map((b) => b.title).join(', ')}. Pink spines were rated 5 out of 5.`);
}

// ---------------------------------------------------------------- comeback: a bulb that waited out the winter
export function bulbScene(c) {
  let s = R(0, 0, 400, 340, 0, '#CFE4EC') + P('M0,84 q70,-30 150,-10 q120,28 250,-8 v60 H0z', '#E3F0F3');
  s += L('M44,92 V44 M44,66 l-14,-14 M44,58 l13,-14 M78,86 V54 M78,72 l11,-11 M78,66 l-9,-10', '#9DB6BE', 3.4);
  const flake = (x, y, r) => [0, 60, 120].map((a) => `<path d="M${-r},0 H${r}" transform="translate(${x},${y}) rotate(${a})" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`).join('');
  s += flake(118, 30, 7) + flake(368, 40, 7) + flake(18, 26, 5.5) + flake(232, 18, 5.5);
  s += P('M0,122 q100,-14 200,0 q100,12 200,-4 V340 H0z', '#7A4E34') + P('M0,232 q110,-16 210,2 q100,16 190,-4 V340 H0z', '#694027') + P('M0,300 q120,-12 220,2 q90,12 180,-4 V340 H0z', '#573319');
  s += tag(196, 90, wrap(c.title, 14, 2), '', -5);
  s += P('M0,112 q40,-12 90,-4 q60,-12 110,2 q50,-8 90,-2 q14,2 26,-4 q40,-8 84,2 v22 q-30,12 -60,3 q-30,14 -64,3 q-34,12 -72,2 q-38,12 -76,1 q-40,11 -76,0 q-30,6 -52,-1z', '#fff');
  s += P('M26,270 q6,-14 22,-11 q16,3 13,14 q-4,9 -20,8 q-16,-1 -15,-11z', '#8F6A50') + P('M204,312 q8,-11 24,-7 q12,5 7,13 q-7,7 -20,5 q-13,-3 -11,-11z', '#7D5A42') + P('M352,208 q7,-9 19,-5 q9,5 5,12 q-6,6 -16,4 q-10,-4 -8,-11z', '#96715A');
  s += T(128, 224, c.big, 100, 800, '#FBE3C0', 'middle', 'd', 'letter-spacing="-3"') + T(128, 252, c.unit, 19, 800, '#F0CDA2', 'middle', 'd');
  s += L('M52,314 q16,-16 32,0 q16,14 32,0 q10,-9 20,-4', '#E79A93', 11) + L('M92,319 q3,3 8,3', '#C9756E', 2.4) + L('M130,309 q3,3 6,1', INK, 2.2);
  s += L('M296,266 q-4,20 -20,32 M302,268 q-2,26 -6,44 M309,268 q4,24 10,38 M315,265 q8,18 24,26', '#EBD3AE', 3);
  s += P('M305,176 C301,198 268,206 268,238 C268,262 286,270 305,270 C324,270 342,262 342,238 C342,206 309,198 305,176z', '#D98A4E') + P('M305,176 C303,204 288,214 288,240 C288,258 295,268 305,270 C286,270 268,262 268,238 C268,206 301,198 305,176z', '#EDA868') + L('M311,206 q15,16 14,38', '#B86C36', 2.6);
  s += rise(3, `${P('M299,196 C296,150 298,110 301,66 h8 C311,110 314,150 311,196z', G2)}${leaf(303, 142, 78, 15, -116)}${leaf(307, 138, 82, 15, -60)}${head(c.flower, 305, 44, 78)}`, 160);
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
  const pad = (x, it) => {
    const y = 262;
    let p = `<ellipse cx="${x}" cy="${y + 7}" rx="72" ry="21" fill="rgba(20,60,76,.25)"/><ellipse cx="${x}" cy="${y}" rx="72" ry="21" fill="#5DA46F"/><ellipse cx="${x}" cy="${y - 3}" rx="66" ry="17" fill="#79BE86"/>${P(`M${x},${y - 3} L${x + 34},${y + 17} L${x + 58},${y + 10}z`, '#5B9FB6')}${L(`M${x},${y - 3} l-52,-5 M${x},${y - 3} l-36,12 M${x},${y - 3} l40,-11`, 'rgba(255,255,255,.3)', 1.8)}`;
    if (both) p += R(x - 27 + 3, y - 86, 56, 84, 4, 'rgba(20,60,76,.25)') + `<image href="${coverOf(it)}" x="${x - 28}" y="${y - 90}" width="56" height="84" preserveAspectRatio="xMidYMid slice"/><rect x="${x - 28}" y="${y - 90}" width="56" height="84" rx="2" fill="none" stroke="rgba(37,56,47,.3)"/>`;
    else p += tag(x, y - 42, wrap(it.title, 13, 2), '', x < 200 ? -3 : 3, { leg: 30 });
    return p + R(x - 38, 291, 76, 32, 16, it === j.to ? PK : CR) + T(x, 313, it.year, 19, 800, it === j.to ? '#fff' : INK, 'middle', 'd');
  };
  s += pad(86, early) + pad(314, late);
  const trail = back ? 'M306,150 C286,74 250,42 212,40' : 'M94,150 C114,74 150,42 188,40';
  s += L(trail, 'rgba(255,255,255,.85)', 5);
  // the frog, mid-leap, facing right (flipped when it leaps back in time)
  const frog = `<g transform="translate(200,58) scale(${back ? -1.2 : 1.2},1.2) rotate(8)">${L('M-22,6 L-52,2 L-40,18 L-64,28', '#4E8F55', 9)}${L('M-64,28 l-10,-3 M-64,28 l-8,6', '#4E8F55', 4)}${P('M-34,8 C-34,-16 -8,-24 14,-22 C36,-20 44,-6 38,4 C30,18 -28,24 -34,8z', '#6DB55F')}${P('M-26,12 C-8,20 24,16 38,4 C34,18 -14,26 -26,12z', '#E6EFB4')}${L('M16,10 L34,24 L46,18', '#4E8F55', 7)}${L('M46,18 l8,-3 M46,18 l7,4', '#4E8F55', 3.6)}<circle cx="22" cy="-23" r="9.5" fill="#6DB55F"/><circle cx="23" cy="-24" r="6" fill="#fff"/><circle cx="25" cy="-24" r="3.2" fill="${INK}"/>${L('M24,-2 q9,2 14,-5', INK, 2.4)}<ellipse cx="17" cy="-5" rx="5" ry="3" fill="#F2A0A9" opacity=".8"/></g>`;
  s += rise(2, frog, 200);
  s += T(200, 142, j.gap, 58, 800, INK, 'middle', 'd', 'letter-spacing="-1.5"') + T(200, 163, 'years in one leap', 15, 800, INK, 'middle', 'd');
  return frame(s, `A frog leaps ${j.gap} years, from ${j.from.title}, ${j.from.year}, to ${j.to.title}, ${j.to.year}.`);
}

// ---------------------------------------------------------------- page to screen: movie night in the garden
export function movieScene(sc) {
  const H = 226;
  let s = R(0, 0, 400, H, 0, '#23405A') + P('M352,22 a18,18 0 1 0 18,25 a15,15 0 0 1 -18,-25z', '#F7DE9A') + P('M0,150 q100,-22 200,-8 q110,14 200,-8 V226 H0z', '#1F5A4A');
  const tree = (x) => L(`M${x},196 V52`, '#6B4A33', 11) + P(`M${x - 44},66 q-8,-30 22,-36 q6,-26 32,-20 q28,0 28,26 q22,12 6,34 q-16,18 -44,12 q-34,8 -44,-16z`, '#2F7A5B') + P(`M${x - 28},50 q6,-20 26,-22`, 'none', 'stroke="#4E9A78" stroke-width="4" stroke-linecap="round"');
  s += tree(54) + tree(346);
  s += L('M54,58 Q200,34 346,58', '#C9A77A', 2.6) + P('M92,54 Q200,38 308,54 V158 Q200,166 92,158z', '#FFF9E8') + P('M92,54 Q200,38 308,54 V62 Q200,46 92,62z', '#E8DEC2');
  s += T(200, 118, sc.count, 62, 800, PK, 'middle', 'd', 'letter-spacing="-1.5"') + T(200, 141, `of ${sc.total} books hit the screen`, 14, 800, INK, 'middle', 'd');
  s += P('M200,198 L96,160 Q200,168 304,160z', '#FFF3C2', 'opacity=".16"');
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
  s += L('M122,284 C116,240 124,200 120,150', G1, 8) + leaf(120, 246, 62, 20, -26) + leaf(120, 226, 58, 19, -154) + head(h.right.flower, 120, 118, 122);
  s += [[36, 70, 1, -20, '#F5BE3E', '#E09A2D'], [200, 62, 0.95, 24, '#EF7FA3', '#D6477A'], [44, 168, 0.9, 14, '#5B8FC7', '#3F6EA3'], [196, 172, 0.85, -18, '#F5BE3E', '#E09A2D'], [118, 32, 0.9, 6, '#8E77C2', '#6A54A0']].map((b, i) => rise(i, butterfly(...b), 120)).join('');
  // the rare one, under glass
  s += `<ellipse cx="314" cy="277" rx="54" ry="10" fill="rgba(37,56,47,.18)"/>` + R(264, 262, 100, 13, 5, '#B98552') + P('M288,262 q26,-12 52,0z', '#8A5F3E');
  s += L('M314,258 C312,240 316,228 314,214', G1, 4) + leaf(314, 244, 24, 8, -32) + leaf(314, 238, 22, 8, -150) + head(h.left.flower, 314, 206, 42);
  s += P('M272,262 V200 q0,-46 42,-46 q42,0 42,46 V262z', 'rgba(255,255,255,.32)', 'stroke="#fff" stroke-width="3.5"') + L('M284,240 V204 q1,-22 15,-32', '#fff', 4.5) + R(306, 139, 16, 14, 7, '#EBF4F2', 'stroke="#fff" stroke-width="3"');
  const lab = (x, n, t) => {
    const w = 156;
    return R(x - w / 2, 288, w, 44, 9, CR) + T(x, 307, `${n} readers`, 16, 800, INK, 'middle', 'd') + T(x, 324, clip(t, 23), 12.5, 700, SOFT);
  };
  s += lab(104, h.right.text, h.right.label) + lab(300, h.left.text, h.left.label);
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
  s += T(24, 78, score, 74, 800, INK, 'start', 'd', 'letter-spacing="-2"') + T(24 + String(score).length * 41 + 12, 47, 'points for', 22, 800, INK, 'start', 'd') + T(24 + String(score).length * 41 + 12, 71, 'one word', 22, 800, PK, 'start', 'd');
  if (n > 11) {
    // Too many letters for a marker each: one long sign instead.
    const sz = Math.min(38, 340 / (n * 0.68));
    const pwid = Math.min(372, n * sz * 0.68 + 34);
    s += R(200 - pwid / 2 + 26, 140, 10, 84, 2, '#B98552') + R(200 + pwid / 2 - 36, 140, 10, 84, 2, '#B98552');
    s += rise(1, R(200 - pwid / 2, 116, pwid, 58, 9, '#D9A871') + R(200 - pwid / 2, 112, pwid, 58, 9, '#F3D3A0') + T(200, 141 + sz * 0.35, word.toUpperCase(), f1(sz), 800, INK, 'middle', 'd'));
  } else word.toUpperCase().split('').forEach((c, i) => {
    const cx = x0 + i * slot + slot / 2;
    const y = 122 + (i % 2) * 7;
    const h = Math.min(54, w * 1.25);
    s += rise(i, `<g transform="rotate(${[-3, 2, -1.5, 3][i % 4]} ${f1(cx)} ${y + h})">${P(`M${f1(cx - 4)},${f1(y + h - 2)} h8 v36 l-4,8 l-4,-8z`, '#B98552')}${R(cx - w / 2, y + 3, w, h, 6, '#D9A871')}${R(cx - w / 2, y, w, h, 6, '#F3D3A0')}${T(cx - w * 0.06, y + h * 0.66, c, f1(w * 0.68), 800, INK, 'middle', 'd')}${T(cx + w / 2 - 4, y + h - 5, points[c.toLowerCase()] || 0, f1(Math.max(8.5, w * 0.24)), 800, SOFT, 'end')}</g>`, 80);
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
  // antenna, with a singer on the end
  s += L('M318,96 L364,40', '#8E9C98', 4) + `<g transform="translate(362,30)">${P('M20,-4 l22,-10 l-6,14z', '#3F6EA3')}${P('M22,-2 C20,-22 -4,-30 -16,-22 C-28,-14 -24,8 -8,12 C8,15 20,8 22,-2z', '#5B8FC7')}${P('M-12,-23 C-30,-18 -24,8 -8,12 C0,4 0,-16 -12,-23z', '#FBE3C0')}${P('M-24,-14 l-13,-5 l5,8z M-24,-10 l-11,5 l10,1z', '#F5BE3E')}<circle cx="-14" cy="-13" r="2.8" fill="${INK}"/>${L('M2,-4 q8,9 17,2', '#3F6EA3', 3)}</g>`;
  // notes
  const note = (x, y, c, k, r) => `<g transform="translate(${x},${y}) scale(${k}) rotate(${r})">${L('M7,0 V-26 q11,3 12,13', c, 3.6)}<ellipse cx="1" cy="1" rx="7.5" ry="5.6" transform="rotate(-18 1 1)" fill="${c}"/></g>`;
  s += rise(4, note(276, 62, PK, 1.05, -8), 130) + rise(6, note(232, 82, INK, 0.8, 8), 130) + rise(8, note(304, 34, INK, 0.7, 4), 130);
  // the radio
  s += `<ellipse cx="200" cy="302" rx="176" ry="11" fill="rgba(37,56,47,.2)"/>` + L('M92,104 V84 q0,-14 14,-14 H190 q14,0 14,14 V104', '#B98552', 9) + R(30, 100, 340, 200, 26, '#C23668') + R(30, 96, 340, 196, 26, '#EF6A97') + R(42, 108, 316, 172, 18, '#F791B2');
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
    if (on) s += R(x - Math.min(slot + 3, wide(b.short, sz + 1.5) + 12) / 2, 151, Math.min(slot + 3, wide(b.short, sz + 1.5) + 12), 25, 7, PK);
    s += T(x, 168, b.short, on ? sz + 1.5 : sz, 800, on ? '#fff' : b.n ? INK : 'rgba(37,56,47,.6)', 'middle', 'd');
  });
  const nx = wx + slot * (d.peak + 0.5);
  s += `<g class="pp-rise" style="animation-delay:420ms">${L(`M${f1(nx)},113 V149`, '#C2262E', 4)}${P(`M${f1(nx - 7)},110 h14 l-7,10z`, '#C2262E')}</g>`;
  // speaker slats and two knobs
  s += R(54, 196, 176, 72, 12, '#C23668');
  for (let y = 206; y < 258; y += 11.5) s += R(66, y, 152, 5.5, 2.7, '#F791B2');
  const knob = (x, r, a) => `<circle cx="${x}" cy="233" r="${r}" fill="#C23668"/><circle cx="${x}" cy="230" r="${r}" fill="#FFF9E8"/><g transform="rotate(${a} ${x} 230)">${L(`M${x},${230 - r + 5} v${r * 0.45}`, INK, 4)}</g>`;
  s += knob(268, 24, -40) + knob(324, 24, -70 + (d.peak / (n - 1)) * 140);
  s += grass(16, 268, 1, G1) + grass(386, 262, 1, G1) + grass(12, 236, 0.8, G2);
  return frame(s, `A garden radio with a tuner marked in decades, set to ${d.bins[d.peak].label}. ${d.bins.map((b) => `${b.label}: ${b.n}`).join('. ')}`);
}

// ---------------------------------------------------------------- where authors are from: the world as a garden pond with lawns
export const PLOTS = ['#F591B5', '#E4598D', '#B9245F'];
export const plotShade = (n, max) => (n >= max * 0.6 ? PLOTS[2] : n > 1 ? PLOTS[1] : PLOTS[0]);
export function worldScene(rows) {
  const H = 272;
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
  const vh = vw / AR;
  const vx = vw >= 940 ? 58 : Math.max(30, Math.min(985 - vw, (l + r) / 2 - vw / 2));
  const vy = (t + b) / 2 - vh / 2;
  const u = vw / 400; // one card pixel, in map units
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
    g += rise(i, d ? pathAt(d, 0, fill, area < 90 ? fill : '#FFF6E4', (area < 90 ? 3 : area < 600 ? 0.6 : 1.3) * u) : `<path d="M${x},${f1(y - 6 * u)} l${f1(6 * u)},${f1(6 * u)} l${f1(-6 * u)},${f1(6 * u)} l${f1(-6 * u)},${f1(-6 * u)}z" fill="${fill}" stroke="#FFF6E4" stroke-width="${f1(1.3 * u)}"/>`, 90);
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
    const w = wide(text, 13) + 16;
    const [px, py] = spots[i];
    for (const [dx, up] of [[0, 15], [w * 0.3, 15], [-w * 0.3, 15], [0, 27], [w * 0.36, 27], [-w * 0.36, 27]]) {
      const box = [px + dx - w / 2, py - up - 21, w, 21];
      if (box[0] < 6 || box[0] + w > 394 || box[1] < 6) continue;
      if (boxes.some((o) => box[0] < o[0] + o[2] + 4 && o[0] < box[0] + w + 4 && box[1] < o[1] + o[3] + 4 && o[1] < box[1] + 25)) continue;
      if (spots.some(([a, z], j) => j !== i && a > box[0] - 3 && a < box[0] + w + 3 && z > box[1] - 4 && z < box[1] + 26)) continue;
      boxes.push(box);
      signs += rise(i + 2, `${L(`M${f1(px)},${f1(py + 3)} V${f1(box[1] + 18)}`, '#8A5F3E', 4)}${R(box[0], box[1] + 3, w, 21, 5, '#D9A871')}${R(box[0], box[1], w, 21, 5, '#F3CF9E')}${T(box[0] + w / 2, box[1] + 15.3, text, 13, 800, INK, 'middle', 'd')}`, 90);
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
  [[372, 175], [112, 250], [418, 318], [672, 318], [230, 345], [820, 160]].forEach(([mx, my]) => {
    const [x, y] = [X(mx), Y(my)];
    if (x < 34 || x > 366 || y < 30 || y > H - 22 || !clear(x, y, 22)) return;
    if (!boat) {
      sea += `<g transform="translate(${f1(x)},${f1(y)})">${P('M-22,0 h44 l-10,13 h-24z', '#fff')}${P('M-22,0 L0,-22 V0z', '#F2EBDD')}${P('M0,-22 L22,0 H0z', '#fff')}${L('M-28,17 q7,-5 14,0 q7,5 14,0 q7,-5 14,0 q7,5 14,0', '#DFF3F5', 2.6)}</g>`;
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
  let s = R(0, 0, 400, 340, 0, '#CFE3C4') + P('M0,262 q100,-26 210,-8 q110,18 190,-10 V340 H0z', '#A9CC9F');
  s += `<ellipse cx="${cx + 8}" cy="${cy + 128}" rx="136" ry="16" fill="rgba(37,56,47,.16)"/>${P(ring(154, 14), '#6B4428')}${P(ring(147, 14), '#8A5A36')}${P(ring(138, 13), '#F3D3A0')}`;
  const RY = o.ask ? 0 : 138 * Math.max(0.16, Math.min(0.93, o.share));
  // rings every so often; those inside the pink one are older than the reader, so the wood is darker there
  for (let r = 126, i = 0; r > 12; r -= 12.5, i++) {
    if (RY && Math.abs(r - RY) < 6) continue;
    const inside = r < RY;
    s += `<path d="${ring(r, 12 - i)}" fill="${inside ? (i % 2 ? '#E2AE6C' : '#D99F5B') : i % 2 ? '#F3D3A0' : '#EDC78E'}" stroke="${inside ? '#BC7F40' : '#D6A567'}" stroke-width="2"/>`;
    if (RY && r > RY && r - 12.5 < RY) s += P(ring(RY, 8), '#E2AE6C');
  }
  s += P(ring(6, 1), '#8A5A36') + L(`M${at(20, 60).map(f1)} L${at(58, 64).map(f1)} M${at(96, 205).map(f1)} L${at(134, 203).map(f1)}`, '#B07A40', 2.2);
  if (RY) s += `<path class="pp-rise" style="animation-delay:500ms" d="${ring(RY, 8)}" fill="none" stroke="${PK}" stroke-width="6.5"/>`;
  s += L('M66,86 q-14,-14 -10,-32', G2, 5) + leaf(57, 68, 32, 12, -160) + leaf(56, 58, 34, 12, -42) + leaf(56, 54, 32, 11, -104) + snail(186, 55, 0.75);
  if (!o.ask) {
    const lab = (r, deg, y, a, b, on) => {
      const [x1, y1] = at(r, deg);
      return L(`M${f1(x1)},${f1(y1)} L300,${y}`, on ? PK : INK, 2.4) + `<circle cx="${f1(x1)}" cy="${f1(y1)}" r="4.5" fill="${on ? PK : INK}"/>` + R(294, y - 23, 98, 46, 10, on ? PK : CR) + T(343, y - 4, a, 17, 800, on ? '#fff' : INK, 'middle', 'd') + T(343, y + 13, b, 12, 700, on ? '#fff' : SOFT);
    };
    s += lab(0, 0, 236, o.oldest, 'your oldest') + lab(RY, -14, 146, o.birth, 'you arrived', 1) + lab(142, -38, 60, o.newest, 'your newest');
  } else {
    s += R(272, 128, 112, 58, 12, PK) + P('M276,150 l-16,12 l18,6z', PK) + T(328, 153, 'Which ring', 16, 800, '#fff', 'middle', 'd') + T(328, 173, 'is yours?', 16, 800, '#fff', 'middle', 'd');
  }
  return frame(s, o.ask ? 'A slice of tree trunk, waiting for your birth year' : `A slice of tree trunk. The center is ${o.oldest}, the bark is ${o.newest}, and a pink ring marks ${o.birth}.`);
}

// ---------------------------------------------------------------- review temper: a trailing pothos with a leaf for every word
export function pothosScene(p) {
  const greens = ['#3E8E58', '#2F7A4C', '#4A9A5E'];
  const heart = 'M-2,-15 C-13,-25 -39,-21 -38,-2 C-37,14 -12,19 7,34 C15,21 39,14 38,-4 C37,-23 11,-26 -2,-15z';
  // one glossy heart leaf, splashed with cream the way a golden pothos is
  const pl = (x, y, r, k, word, i, dry) =>
    `<g transform="translate(${f1(x)},${f1(y)}) rotate(${r}) scale(${k})">${P(heart, dry ? '#C9B36B' : greens[i % 3])}${dry ? '' : L('M-1,-12 Q0,10 6,29', 'rgba(255,255,255,.28)', 1.6) + P(i % 2 ? 'M-33,-9 C-28,-18 -20,-19 -14,-16 C-22,-14 -27,-11 -30,-4z M9,24 C15,18 24,15 30,10 C25,17 17,19 12,27z M20,-17 C27,-16 31,-12 32,-7 C27,-11 24,-13 20,-17z' : 'M33,-10 C29,-19 20,-20 13,-17 C21,-15 27,-11 30,-5z M-4,22 C-11,17 -21,14 -29,8 C-23,16 -13,19 -7,24z M-22,-16 C-28,-14 -31,-10 -32,-5 C-28,-9 -26,-12 -22,-16z', '#D3E487')}${word ? T(0, 5.5, word, f1(Math.min(21, 66 / (word.length * 0.42))), 700, dry ? INK : '#fff', 'middle', 'h') : L('M0,-12 V22', 'rgba(255,255,255,.4)', 1.8)}</g>`;
  let s = R(0, 0, 400, 340, 0, '#FBE9D3');
  // wall panelling
  for (let x = 0; x < 400; x += 80) s += R(x + 78, 0, 2.5, 340, 0, '#F2DCC0');
  const cols = [54, 135, 216, 297];
  const drop = [0, 9, 3, 12]; // each vine hangs a little differently
  const rowY = [142, 193, 244, 295];
  const side = (r) => (r % 2 ? 11 : -11);
  const words = p.long.words.map((w) => clip(w, 13));
  const show = words.slice(0, 16);
  if (words.length > 16) show[15] = `${show[15].replace(/[.,;:!?\u2026]+$/, '')}\u2026`;
  // vines first, then the shelf over them, so they spill from behind its edge
  cols.forEach((x, c) => {
    const len = Math.ceil((show.length - c) / 4);
    if (len < 1) return;
    let d = `M${142 + c * 14},62 C${142 + c * 14},92 ${x},80 ${x},${112 + drop[c]}`;
    let stems = '';
    for (let i = 0; i < len; i++) {
      // the vine swings away from each leaf, so it stays in view
      d += ` q${side(i) * -4.2},25 0,51`;
      stems += L(`M${f1(x - side(i) * 1.5)},${rowY[i] - 20 + drop[c]} Q${x},${rowY[i] - 30 + drop[c]} ${f1(x + side(i))},${rowY[i] - 11 + drop[c]}`, '#5E9A4F', 3);
    }
    s += L(d, '#5E9A4F', 4.4) + stems;
  });
  s += L('M348,64 C350,90 366,96 364,128', '#A08A58', 3.6);
  // the shelf, with a brass label under each plant
  s += R(0, 74, 400, 9, 0, '#E0AA78') + R(0, 83, 400, 34, 0, '#C98F5E');
  const wn = (x) => `${x.words.length} ${x.words.length === 1 ? 'word' : 'words'}`;
  const b2 = clip(p.short.title, 15);
  const a2 = clip(p.long.title, 24);
  s += T(16, 98, a2, 14, 800, INK, 'start', 'd') + T(16, 112, wn(p.long), 12, 700, 'rgba(37,56,47,.85)', 'start') + T(386, 98, b2, 14, 800, INK, 'end', 'd') + T(386, 112, wn(p.short), 12, 700, 'rgba(37,56,47,.85)', 'end');
  // a full, happy pot
  s += [[118, 30, -46, 0.5], [212, 28, 44, 0.5], [138, 16, -20, 0.52], [192, 14, 22, 0.52], [165, 22, 0, 0.6], [104, 46, -70, 0.42], [226, 46, 66, 0.42]].map(([x, y, r, k], i) => pl(x, y, r, k, '', i)).join('');
  s += P('M120,36 h90 l-10,34 q-1,5 -7,5 h-56 q-6,0 -7,-5z', CR) + R(114, 30, 102, 13, 6, '#F4EBDA') + L('M128,52 q9,-7 18,0 q9,7 18,0 q9,-7 18,0 q9,7 18,0', PK, 3.4);
  // and one that didn't get much love
  s += P('M326,44 h44 l-6,27 q-1,4 -5,4 h-22 q-4,0 -5,-4z', '#8FA6A0') + R(321, 38, 54, 11, 5, '#A7BBB5') + L('M348,40 q-2,-14 6,-20 M349,30 l-8,-7', '#A08A58', 3.4);
  const sw = p.short.words;
  s += pl(362, 146, 8, 0.86, sw.length === 1 ? clip(sw[0], 13) : `${clip(sw[0], 13).replace(/[.,;:!?\u2026]+$/, '')}\u2026`, 0, 1);
  s += show.map((w, i) => rise(i, pl(cols[i % 4] + side(Math.floor(i / 4)), rowY[Math.floor(i / 4)] + drop[i % 4], (Math.floor(i / 4) % 2 ? -9 : 9) + (i % 3) * 3 - 3, 0.86, w, i + Math.floor(i / 4)), 60)).join('');
  return frame(s, `A trailing pothos with a leaf for each word of your review of ${p.long.title}, beside a pot with a single leaf for ${p.short.title}.`);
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
    if (h) {
      g += L(`M${f1(x)},176 V${f1(y)}`, G1, 4);
      if (h > 26) for (let k = 0; k * 24 < h - 26; k++) g += leaf(x, 164 - k * 24, 19, 7, k % 2 ? -28 : -152);
      g += on ? head('sunflower', x, y - 6, 54) : leaf(x, y + 3, 16, 6.5, -52) + leaf(x, y + 3, 16, 6.5, -128);
    }
    g += P(`M${f1(x - 15)},178 h30 l-4,25 q-1,4 -5,4 h-12 q-4,0 -5,-4z`, pots[i]) + R(x - 18, 172, 36, 9, 3.5, pots[i]) + R(x - 18, 172, 36, 9, 3.5, 'rgba(255,255,255,.22)');
    s += rise(i, g, 90);
    s += T(x, 236, b.letter, 14, 800, '#fff', 'middle', 'd') + T(x, 253, b.count, 13, 700, on ? '#FFE08A' : 'rgba(255,255,255,.82)');
  });
  return `<svg viewBox="0 0 360 ${H}" width="100%" style="display:block" role="img" aria-label="Seven pots on a windowsill, one for each weekday. ${bk.map((b) => `${b.letter} ${b.count}`).join(', ')}">${s}</svg>`;
}
