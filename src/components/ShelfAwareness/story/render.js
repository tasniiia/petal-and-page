// Year in Bloom "Story Cut": turns story data (buildStory.js) into the cards you tap through.
// Every card is a small string template so the same markup can be shown on screen and exported as an image.
import BQ from './bouquet';
import { WORLD } from '../../../lib/worldDots';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ESC[c]);

const hd = (f, s) => `<svg viewBox="-30 -30 60 60" width="${s}" height="${s}" aria-hidden="true"><use href="#hd-${f}"/></svg>`;
const bud = (s) =>
  `<svg viewBox="-10 -14 20 28" width="${s * 0.6}" height="${s * 0.84}" aria-hidden="true"><path d="M0 12C-8 4-8 -6 0 -13C8 -6 8 4 0 12Z" fill="#9BD0A8"/><path d="M0 12C-4 6-4 -2 0 -13" stroke="#4A8A5C" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;
const dl = (i, step, cap) => `animation-delay:${Math.min(i * (step || 70), cap || 1200)}ms`;
const band = (inner, dark, cls) => `<div class="hb${dark ? ' dk' : ''}${cls ? ` ${cls}` : ''}">${inner}</div>`;
const bigtxt = (n, u, s) => `<div class="bn"><span class="n"${s ? ` style="font-size:${s}px"` : ''}>${n}</span><span class="u">${u}</span></div>`;
const bar = (p, h) => `<div class="tk" style="height:${h || 10}px"><span style="width:${p}%"></span></div>`;
const cvOf = (D, it) => (D.covers && it && D.covers[it.ck]) || null;
const plural = (n, one, many) => (n === 1 ? one : many || `${one}s`);

const SCRABBLE = { a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3, n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10 };

// ---------------------------------------------------------------------------
// cards
// ---------------------------------------------------------------------------

function coldOpen(D) {
  const c = D.cold;
  return {
    f: 'sunflower',
    t: D.title,
    cold: 1,
    custom: () =>
      `<div class="cold"><p class="k">${esc(c.kicker)}</p><h1>${esc(c.line1)}<br>${esc(c.line2)}</h1><div class="cbq">${BQ(c.flowers, 7, { ov: 0.9, dense: 0.92, big: 1.06 })}</div><div class="cs">${c.stats
        .map((x) => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`)
        .join('')}</div></div>`,
  };
}

function plant(f, h, w, i) {
  const cx = w / 2;
  const hs = w * 0.78;
  return `<svg class="pp-rise" style="${dl(i, 90)}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M${cx} ${h}V${hs / 2}" stroke="#5FA374" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M${cx} ${h * 0.72}q-${w * 0.42} -${h * 0.04} -${w * 0.4} -${h * 0.2}q${w * 0.34} 0 ${w * 0.4} ${h * 0.2}z" fill="#7DBB8E"/><path d="M${cx} ${h * 0.55}q${w * 0.42} -${h * 0.04} ${w * 0.4} -${h * 0.2}q-${w * 0.34} 0 -${w * 0.4} ${h * 0.2}z" fill="#6AAE7F"/><g transform="translate(${cx} ${hs / 2}) scale(${hs / 60})"><use href="#hd-${f}"/></g></svg>`;
}

function binge(D) {
  const b = D.binge;
  const n = b.plants.length;
  const W = 360;
  const H = 160;
  const L = 28;
  const R = 332;
  const B = 126;
  const step = n > 1 ? (R - L) / (n - 1) : 0;
  const sz = n > 1 ? Math.max(24, Math.min(42, step * 1.55)) : 52;
  const stagger = n > 1 && step < sz * 0.78;
  let g = '';
  b.plants.forEach((p, i) => {
    const x = n > 1 ? L + i * step : (L + R) / 2;
    const h = 34 + p.pct * 70 - (stagger && i % 2 ? 14 : 0);
    const hy = B - h;
    const d = i * 90;
    g += `<g class="pp-rise" style="${dl(i, 90)}"><path d="M${x.toFixed(1)},${B} L${x.toFixed(1)},${(hy + sz * 0.3).toFixed(1)}" stroke="#6DB383" stroke-width="3.2" stroke-linecap="round" fill="none"/><path d="M${x.toFixed(1)},${(B - h * 0.38).toFixed(1)} q${(sz * 0.3).toFixed(1)},-2 ${(sz * 0.36).toFixed(1)},-${(sz * 0.3).toFixed(1)} q-${(sz * 0.3).toFixed(1)},0 -${(sz * 0.36).toFixed(1)},${(sz * 0.3).toFixed(1)}z" fill="#7FBE91"/><svg x="${(x - sz / 2).toFixed(1)}" y="${(hy - sz / 2).toFixed(1)}" width="${sz}" height="${sz}" viewBox="-30 -30 60 60" aria-hidden="true"><use href="#hd-${p.flower}"/></svg>${p.vols > 1 ? `<g transform="translate(${(x + sz * 0.22).toFixed(1)} ${(hy - sz * 0.62).toFixed(1)})"><rect x="-13" y="-9" width="26" height="16" rx="8" fill="#EF6A97"/><text x="0" y="3" text-anchor="middle" class="bzx">&#215;${p.vols}</text></g>` : ''}</g>`;
  });
  const svg = `<svg class="bz-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${n} books finished between ${esc(b.from)} and ${esc(b.to)}; a taller stem is a longer book" width="100%"><line x1="${L - 16}" x2="${R + 16}" y1="${B}" y2="${B}" stroke="#7A604A" stroke-width="5" stroke-linecap="round"/>${g}<text x="${L - 10}" y="${B + 24}" class="bzd">${esc(b.from)}</text><text x="${R + 10}" y="${B + 24}" text-anchor="end" class="bzd">${esc(b.to)}</text><line x1="${L + 46}" x2="${R - 46}" y1="${B + 19}" y2="${B + 19}" stroke="rgba(255,255,255,.28)" stroke-width="2" stroke-linecap="round"/></svg>`;
  const top = `<div class="bz-top"><b>${b.n}</b><span><i>${b.n === 1 ? 'book' : 'books'}</i>in ${b.days} ${b.days === 1 ? 'day' : 'days'}</span></div>`;
  return {
    f: 'sunflower',
    t: 'The binge',
    hero: () => band(`${top}${svg}`, 1, 'bz'),
    h: 'Your busiest stretch',
    body: () =>
      `<ul class="rl scl" tabindex="0" aria-label="All ${b.n} books in this stretch">${b.rows
        .map((r) => `<li>${hd(r.flower, 24)}<b>${esc(r.label)}</b><em${r.multi ? ' class="mu"' : ''}>${esc(r.when)}</em></li>`)
        .join('')}</ul>${b.rows.length > 4 ? `<p class="mo">Scroll for all ${b.rows.length}</p>` : ''}`,
    p: `${b.pages.toLocaleString()} pages, ${b.pace ? `a book every ${b.pace} ${b.pace === 1 ? 'day' : 'days'}` : 'all in a row'}.`,
  };
}

function shelf(D) {
  const s = D.shelf;
  return {
    f: s.rows[0]?.flower || 'cornflower',
    t: 'Shelf time',
    h: s.headline,
    body: () =>
      `<ul class="rb">${s.rows
        .map((r) => `<li><span class="w7">${hd(r.flower, 30)}</span><div><div class="rt"><span>${esc(r.label)}</span><b>${esc(r.count)}</b></div>${bar(Math.max(3, r.pct), 8)}</div></li>`)
        .join('')}</ul>`,
    p: s.body,
  };
}

function fastest(D) {
  const f = D.fastest;
  return {
    f: 'dahlia',
    t: 'Fastest finishes',
    h: f.headline,
    body: () =>
      `<ol class="f5">${f.items
        .map((b, i) => {
          const z = Math.round(58 - i * 6);
          return `<li class="pp-rise" style="${dl(i, 110)}"><span class="rk">${i + 1}</span><div><b>${esc(b.title)}</b><em>${esc(b.author)}</em></div><span class="dy"><b>${b.days}</b> ${b.days === 1 ? 'day' : 'days'}</span>${cvOf(D, b) ? `<span class="fz cvr"><img class="cvi" src="${cvOf(D, b)}" alt=""><i class="cvb">${hd(b.flower, 22)}</i></span>` : `<span class="fz" style="width:${z}px">${hd(b.flower, z)}</span>`}</li>`;
        })
        .join('')}</ol>`,
    p: f.body,
  };
}

function bookends(D) {
  const b = D.bookends;
  const W = 360;
  const H = 304;
  const base = 200;
  const maxP = Math.max(b.longest.pages, b.shortest.pages);
  const bw = 108;
  const bh = 162;
  const thick = (p) => 7 + (p / maxP) * 26;
  const trunc = (t) => (t.length > 22 ? `${t.slice(0, 21)}\u2026` : t);
  let k = 0;
  const book = (it, cx) => {
    const t = thick(it.pages);
    const total = bw + t;
    const x0 = cx - total / 2;
    const y0 = base - bh;
    const c = cvOf(D, it);
    const id = `bk${k++}`;
    const face = c
      ? `<clipPath id="${id}"><rect x="${x0.toFixed(1)}" y="${y0}" width="${bw}" height="${bh}" rx="5"/></clipPath><image href="${c}" x="${x0.toFixed(1)}" y="${y0}" width="${bw}" height="${bh}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/><rect x="${x0.toFixed(1)}" y="${y0}" width="${bw}" height="${bh}" rx="5" fill="none" stroke="rgba(37,56,47,.28)"/>`
      : `<rect x="${x0.toFixed(1)}" y="${y0}" width="${bw}" height="${bh}" rx="5" fill="#F3E7C8" stroke="rgba(37,56,47,.22)"/><svg x="${(x0 + bw / 2 - 30).toFixed(1)}" y="${y0 + bh / 2 - 30}" width="60" height="60" viewBox="-30 -30 60 60" aria-hidden="true"><use href="#hd-${it.flower}"/></svg>`;
    const side = `<path d="M${(x0 + bw - 3).toFixed(1)},${y0 + 3} h${(t + 3).toFixed(1)} v${bh - 6} h-${(t + 3).toFixed(1)}z" fill="#E4D6B2" stroke="rgba(37,56,47,.22)"/><path d="M${(x0 + bw + t * 0.33).toFixed(1)},${y0 + 8} v${bh - 16} M${(x0 + bw + t * 0.66).toFixed(1)},${y0 + 8} v${bh - 16}" stroke="rgba(37,56,47,.14)" stroke-width="1.4"/>`;
    const badge = c ? `<circle cx="${(x0 + 4).toFixed(1)}" cy="${base - 8}" r="18" fill="#fff"/><svg x="${(x0 - 11).toFixed(1)}" y="${base - 23}" width="30" height="30" viewBox="-30 -30 60 60" aria-hidden="true"><use href="#hd-${it.flower}"/></svg>` : '';
    return (
      `<ellipse cx="${cx.toFixed(1)}" cy="${base + 3}" rx="${(total / 2 + 8).toFixed(1)}" ry="4" fill="rgba(37,56,47,.14)"/>${side}${face}${badge}` +
      `<text x="${cx.toFixed(1)}" y="${base + 36}" text-anchor="middle" class="bkn">${it.pages.toLocaleString()}</text>` +
      `<text x="${cx.toFixed(1)}" y="${base + 51}" text-anchor="middle" class="bku">pages</text>` +
      `<text x="${cx.toFixed(1)}" y="${base + 70}" text-anchor="middle" class="bkt">${esc(trunc(it.title))}</text>`
    );
  };
  const svg = `<svg class="bks" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(b.longest.title)}, ${b.longest.pages} pages, next to ${esc(b.shortest.title)}, ${b.shortest.pages} pages" width="100%">${book(b.shortest, 92)}${book(b.longest, 266)}<g><circle cx="180" cy="${base - 62}" r="23" fill="#EF6A97"/><text x="180" y="${base - 55}" text-anchor="middle" class="bkx">${b.ratio}&#215;</text></g></svg>`;
  return {
    f: 'peony',
    t: 'The bookends',
    hero: () => band(svg, 0, 'bkb'),
    h: b.headline,
    p: b.body,
  };
}

function fan(D) {
  const f = D.fan;
  const mx = Math.max(...f.books.map((b) => b.pages));
  const mn = Math.min(...f.books.map((b) => b.pages));
  const col = ['#2D5A3F', '#5E9A74', '#B7CFBE', '#E8C874', '#C9775B'];
  const spines = f.books
    .map((b, i) => {
      const ht = 34 + (mx === mn ? 0.5 : (b.pages - mn) / (mx - mn)) * 84;
      return `<div class="sc"><span class="sb" style="animation-delay:${i * 130 + 500}ms">${b.rating === 5 ? hd(f.flower, 38) : bud(34)}</span><i class="ssp pp-grow" style="height:${ht}px;background:${col[i % 5]};animation-delay:${i * 130}ms"></i></div>`;
    })
    .join('');
  return {
    f: 'sunflower',
    t: 'The devoted fan',
    hero: () =>
      band(
        `${bigtxt(f.count, 'books by one author', 60)}<div class="sr"><div class="srk">${spines}</div><div class="ssl2"></div><p class="scp">Taller spine, longer book. A bloom means 5 out of 5.</p></div><p class="nm">${esc(f.author)}</p>${f.runners ? `<p class="ru">${esc(f.runners)}</p>` : ''}`
      ),
    h: f.headline,
    p: f.body,
  };
}

function screen(D) {
  const s = D.screen;
  const list = (tab) => {
    const cur = tab === 'film' ? s.film : s.tv;
    const n = tab === 'film' ? s.filmCount : s.tvCount;
    return `<div class="tabs"><button type="button" data-t="film" class="${tab === 'film' ? 'on' : ''}">Film <i>${s.filmCount}</i></button><button type="button" data-t="tv" class="${tab === 'tv' ? 'on' : ''}">TV <i>${s.tvCount}</i></button></div><ul class="sl2 scl" tabindex="0" aria-label="All ${n} titles">${cur
      .map((x) => `<li><span>${esc(x.label)}</span><em>${x.year || ''}</em></li>`)
      .join('')}</ul>${cur.length > 5 ? `<p class="mo">Scroll for all ${cur.length}</p>` : ''}`;
  };
  return {
    f: 'cosmos',
    t: 'Page to screen',
    hero: () =>
      band(
        `${bigtxt(s.count, `of ${s.total} books on screen`)}<div class="reel"><div class="rh"></div><div class="rm"><span class="pp-slide" style="width:${Math.max(8, s.pct)}%">${s.pct}%</span></div><div class="rh"></div></div><p class="fl">${s.filmCount} on film \u00b7 ${s.tvCount} on TV</p>`,
        0,
        'pt'
      ),
    h: s.headline,
    body: () => list(s.tab || (s.film.length ? 'film' : 'tv')),
    list,
    p: s.body,
    screen: 1,
  };
}

function hype(D) {
  const h = D.hype;
  const col = ['#2D5A3F', '#4A3F36', '#9AA89F'];
  const donut = () => {
    const tot = h.segments.reduce((a, s) => a + s.value, 0) || 1;
    const r = 40;
    const c = 2 * Math.PI * r;
    let acc = 0;
    let out = `<div class="dn"><svg width="96" height="96" viewBox="0 0 96 96"><g transform="rotate(-90 48 48)"><circle cx="48" cy="48" r="40" fill="none" stroke="rgba(31,58,46,.1)" stroke-width="16"/>`;
    h.segments.forEach((s, i) => {
      const d = (s.value / tot) * c;
      out += `<circle cx="48" cy="48" r="40" fill="none" stroke="${col[i % 3]}" stroke-width="16" stroke-dasharray="${d} ${c - d}" stroke-dashoffset="${-acc}"/>`;
      acc += d;
    });
    out += `</g><text x="48" y="48" text-anchor="middle" dominant-baseline="central" font-size="18" font-weight="700" fill="#1F3A2E">${esc(h.center)}</text></svg><ul>${h.segments
      .map((s, i) => `<li><i style="background:${col[i % 3]}"></i><span>${esc(s.label)}: <b>${s.value}</b></span></li>`)
      .join('')}</ul></div>`;
    return out;
  };
  return {
    f: 'cosmos',
    t: 'Hype and hidden gems',
    hero: () =>
      band(
        `<div class="duo"><div>${hd('cornflower', 66)}<p class="dn1">${esc(h.left.text)}</p><p class="du">readers shelved it</p><p class="dl">${esc(h.left.label)}</p></div><div class="rt2 pp-rise">${esc(h.ratio)}</div><div>${hd('cosmos', 112)}<p class="dn1">${esc(h.right.text)}</p><p class="du">readers shelved it</p><p class="dl">${esc(h.right.label)}</p></div></div>`
      ),
    h: h.headline,
    body: donut,
    p: h.body,
  };
}

function places(D) {
  const pl = D.places;
  const MW = 340;
  const PITCH = MW / WORLD.cols;
  const MH = Math.round(WORLD.rows * PITCH);
  const mx = (lon) => ((lon - WORLD.lon0) / WORLD.step) * PITCH + PITCH / 2;
  const my = (lat) => ((WORLD.lat0 - lat) / WORLD.step) * PITCH + PITCH / 2;
  const maxN = Math.max(1, ...pl.pins.map((p) => p.count));
  const wmap = () => {
    let s = `<div class="wm" style="aspect-ratio:${MW}/${MH}"><svg viewBox="0 0 ${MW} ${MH}" aria-hidden="true">${WORLD.runs
      .map((r) => {
        const y = r[0] * PITCH + PITCH / 2;
        return `<line x1="${r[1] * PITCH + PITCH / 2}" x2="${r[2] * PITCH + PITCH / 2}" y1="${y}" y2="${y}" stroke="#8FB59C" stroke-width="${PITCH * 0.7}" stroke-linecap="round" stroke-dasharray="0 ${PITCH}"/>`;
      })
      .join('')}</svg>`;
    pl.pins.forEach((p, i) => {
      const z = 24 + 16 * (p.count / maxN);
      s += `<span class="pp-rise" style="position:absolute;left:${(mx(p.lon) / MW) * 100}%;top:${(my(p.lat) / MH) * 100}%;width:${z}px;height:${z}px;margin:-${z / 2}px 0 0 -${z / 2}px;animation-delay:${300 + i * 130}ms">${hd('cosmos', z)}</span>`;
    });
    return `${s}</div>`;
  };
  const top = Math.max(1, ...pl.rows.map((r) => r.count));
  return {
    f: 'cosmos',
    t: 'Passport stamps',
    hero: () => band(bigtxt(pl.countries, pl.countries === 1 ? 'country' : 'countries') + wmap(), 0, 'pt'),
    h: pl.headline,
    body: () =>
      `<div class="pl scl" tabindex="0" aria-label="All ${pl.countries} countries">${pl.rows
        .map((r, i) => `<div class="pp-rise" style="${dl(i, 90)}"><div class="rt"><span>${esc(r.label)}</span><b>${r.count}</b></div>${bar(Math.max(6, (r.count / top) * 100), 6)}</div>`)
        .join('')}</div>${pl.rows.length > 4 ? `<p class="mo">Scroll for all ${pl.rows.length} countries</p>` : ''}`,
    p: pl.body,
  };
}

// Keep the last three words of a line together, so text never wraps to a lone word or two.
const bindEnd = (t) => String(t).replace(/ (\S+) (\S+) (\S+)$/, ' $1\u00A0$2\u00A0$3');

function voices(D) {
  const v = D.voices;
  const maxN = Math.max(...v.groups.map((g) => g.n));
  const bqs = () => {
    let bq = '';
    let tx = '';
    v.groups.forEach((g, i) => {
      const list = [];
      for (let k = 0; k < g.n; k++) list.push(g.flowers[k % g.flowers.length]);
      const w = Math.round(46 + 66 * Math.sqrt(g.n / maxN));
      bq += `<div class="pp-rise" style="${dl(i, 160)}"><div class="gbq" style="width:${w}px">${BQ(list, i + 5, {})}</div></div>`;
      tx += `<div class="pp-rise" style="${dl(i, 160)}"><b style="color:${g.color}">${g.pct}%</b><span>${esc(g.label)}</span><em>${g.n} ${g.n === 1 ? 'author' : 'authors'}</em></div>`;
    });
    const cols = `style="grid-template-columns:repeat(${v.groups.length},minmax(0,1fr));${v.groups.length < 3 ? `max-width:${v.groups.length * 140}px;margin-inline:auto` : ''}"`;
    return `<div class="gb1" ${cols}>${bq}</div><div class="gb2" ${cols}>${tx}</div>`;
  };
  return {
    f: 'lily',
    t: 'Who wrote your books',
    hero: () => band(bqs(), 0, 'gbd'),
    h: v.headline,
    body: () =>
      `<p class="gl2">Most-read in each group</p><ul class="mr">${v.groups
        .map(
          (g, i) =>
            `<li class="pp-rise" style="${dl(i, 120)}"><i style="background:${g.color}"></i><div><b>${esc(g.top.name)}</b><span>${esc(g.label)}</span></div><em>${g.top.books} ${g.top.books === 1 ? 'book' : 'books'}</em></li>`
        )
        .join('')}</ul>`,
    p: v.body,
  };
}

function tiles(w) {
  const z = Math.min(42, Math.floor(330 / (w.length * 1.12)));
  return `<div class="tr">${w
    .toUpperCase()
    .split('')
    .map(
      (c, i) =>
        `<span class="tile" style="width:${z}px;height:${z}px;font-size:${z * 0.6}px;animation-delay:${i * 90 + 200}ms">${esc(c)}<sub style="font-size:${Math.max(9, z * 0.27)}px">${SCRABBLE[c.toLowerCase()] || 0}</sub></span>`
    )
    .join('')}</div>`;
}

function scrabble(D) {
  const s = D.scrabble;
  const top = s.words[0];
  return {
    f: 'orchid',
    t: 'Vocabulary power score',
    hero: () => band(`<div class="bn"><span class="n" style="font-size:56px">${top.score}</span><span class="u">points, your best word</span></div>`, 0, 'pt'),
    pre: () => tiles(top.word),
    h: `\u201c${top.word}\u201d is your highest-scoring word`,
    body: () =>
      s.words.length > 1
        ? `<p class="gl2">The next best</p><ul class="vw">${s.words
            .slice(1, 5)
            .map((x, i) => `<li class="pp-rise" style="${dl(i, 90)}"><span>${esc(x.word)}</span><div class="tk" style="height:8px"><span style="width:${(x.score / top.score) * 100}%"></span></div><b>${x.score}</b></li>`)
            .join('')}</ul>`
        : '',
    p: `Your Scrabble Power is ${s.total.toLocaleString('en-US')} points across ${s.count} logged ${plural(s.count, 'word')}. A little arbitrary, and a lot of fun.`,
  };
}

function era(D) {
  const e = D.era;
  const W = 360;
  const H = 236;
  const L = 16;
  const R = 344;
  const B = 198;
  const hh = 100;
  const decs = e.decades;
  const d0 = decs[0][0] - 10;
  const d1 = decs[decs.length - 1][0] + 10;
  const mx = Math.max(...decs.map((d) => d[1]), 1);
  const X = (y) => L + ((y + 5 - d0) / (d1 - d0)) * (R - L);
  const Y = (c) => B - (c / mx) * hh;
  const pts = decs.map((d) => [X(d[0]), Y(d[1])]);
  pts.unshift([L, B]);
  pts.push([R, B]);
  let p = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[i];
    const c = pts[i + 1];
    const d = pts[Math.min(pts.length - 1, i + 2)];
    const t = 0.18;
    p += ` C${(b[0] + (c[0] - a[0]) * t).toFixed(1)},${(b[1] + (c[1] - a[1]) * t).toFixed(1)} ${(c[0] - (d[0] - b[0]) * t).toFixed(1)},${(c[1] - (d[1] - b[1]) * t).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`;
  }
  const area = `${p} L${R},${B} L${L},${B}Z`;
  const cut = Math.max(L + 30, Math.min(R - 30, X(2000) - 5));
  const peaks = [...decs].sort((a, b) => b[1] - a[1]).slice(0, 3).filter((d) => d[1] > 0);
  const species = ['dahlia', 'cosmos', 'poppy'];
  const fl = (f, dec, cnt, size, stem, delay) => {
    const x = X(dec);
    const y = Y(cnt) + 3;
    const top = y - stem;
    return `<g transform="translate(${x.toFixed(1)} 0)"><g class="eflw" style="animation-delay:${delay}ms"><path d="M0 ${y.toFixed(1)}V${(top + size * 0.3).toFixed(1)}" stroke="#3F8F58" stroke-width="2.4" stroke-linecap="round"/><path d="M0 ${(y - stem * 0.35).toFixed(1)}q-9 -2 -11 -11q8 0 11 11z" fill="#6DB383"/><g transform="translate(0 ${top.toFixed(1)}) scale(${size / 60})"><use href="#hd-${f}"/></g></g></g>`;
  };
  const span = d1 - d0;
  const step = span > 140 ? 50 : span > 70 ? 20 : 10;
  const ticks = [];
  for (let y = Math.ceil(d0 / step) * step; y <= d1; y += step) ticks.push(y);
  const tickEls = ticks.map((y) => `<text x="${X(y).toFixed(1)}" y="${B + 18}" text-anchor="middle" class="etk">${y}s</text>`).join('');
  const flowers = peaks.map((d, i) => fl(species[i], d[0], d[1], 26 + 12 * (d[1] / mx), 22, 900 + i * 200)).join('');
  const svg = `<svg class="era" viewBox="0 0 ${W} ${H}" role="img" aria-label="Words by the decade their book was published. ${e.before} before 2000, ${e.since} since." width="100%"><defs><clipPath id="ec1"><rect x="0" y="0" width="${cut.toFixed(1)}" height="${H}"/></clipPath><clipPath id="ec2"><rect x="${cut.toFixed(1)}" y="0" width="${W}" height="${H}"/></clipPath></defs><g class="ehill"><path d="${area}" fill="#C9D9BE" clip-path="url(#ec1)"/><path d="${area}" fill="#6DB383" clip-path="url(#ec2)"/></g><line x1="${cut.toFixed(1)}" x2="${cut.toFixed(1)}" y1="14" y2="${B}" stroke="#244B34" stroke-width="1.6" stroke-dasharray="5 4" stroke-linecap="round"/><text x="${(cut - 8).toFixed(1)}" y="24" text-anchor="end" class="esum"><tspan class="en">${e.before}</tspan> ${plural(e.before, 'word')}</text><text x="${(cut + 8).toFixed(1)}" y="24" class="esum"><tspan class="en g">${e.since}</tspan> ${plural(e.since, 'word')}</text><text x="${(cut - 8).toFixed(1)}" y="39" text-anchor="end" class="esub">before 2000</text><text x="${(cut + 8).toFixed(1)}" y="39" class="esub">2000 and later</text><line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="#244B34" stroke-width="2" stroke-linecap="round"/>${flowers}${tickEls}</svg>`;
  return {
    f: 'cherry',
    t: 'Your reading era',
    hero: () => band(svg, 0, 'era'),
    h: e.headline,
    stat: e.stat,
    sl: e.statLabel,
    p: e.body,
  };
}

function jump(D) {
  const j = D.jump;
  const W = 360;
  const H = 214;
  const L = 34;
  const R = 326;
  const AX = 168;
  const a = j.from.year;
  const b = j.to.year;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const pad = Math.max((hi - lo) * 0.16, 3);
  const d0 = lo - pad;
  const d1 = hi + pad;
  const X = (y) => L + ((y - d0) / (d1 - d0)) * (R - L);
  const span = d1 - d0;
  const step = span >= 160 ? 50 : span >= 70 ? 25 : span >= 34 ? 10 : 5;
  const xa = X(a);
  const xb = X(b);
  let ticks = '';
  for (let y = Math.ceil(d0 / step) * step; y <= d1; y += step) {
    const x = X(y);
    ticks += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${AX}" y2="${AX + 6}" stroke="#244B34" stroke-width="2" stroke-linecap="round"/>`;
    if (y <= new Date().getFullYear() && Math.abs(x - xa) > 30 && Math.abs(x - xb) > 30) ticks += `<text x="${x.toFixed(1)}" y="${AX + 21}" text-anchor="middle" class="jtk">${y}</text>`;
  }
  let ck = 0;
  const plant = (x, it) => {
    const c = cvOf(D, it);
    const yr = `<text x="${x.toFixed(1)}" y="${AX + 40}" text-anchor="middle" class="jyr">${it.year}</text>`;
    if (c) {
      // A cover stands on the timeline like a book on a shelf, with the genre's flower pinned to its corner.
      const bw = 62;
      const bh = 93;
      const bx = x - bw / 2;
      const by = AX - bh;
      const id = `jc${ck++}`;
      return (
        `<rect x="${(bx + 3).toFixed(1)}" y="${by + 3}" width="${bw}" height="${bh}" rx="5" fill="rgba(37,56,47,.16)"/>` +
        `<clipPath id="${id}"><rect x="${bx.toFixed(1)}" y="${by}" width="${bw}" height="${bh}" rx="5"/></clipPath>` +
        `<image href="${c}" x="${bx.toFixed(1)}" y="${by}" width="${bw}" height="${bh}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` +
        `<rect x="${bx.toFixed(1)}" y="${by}" width="${bw}" height="${bh}" rx="5" fill="none" stroke="rgba(37,56,47,.28)"/>` +
        `<circle cx="${(bx + 4).toFixed(1)}" cy="${AX - 8}" r="18" fill="#fff"/>` +
        `<svg x="${(bx - 11).toFixed(1)}" y="${AX - 23}" width="30" height="30" viewBox="-30 -30 60 60" aria-hidden="true"><use href="#hd-${it.flower}"/></svg>` +
        yr
      );
    }
    return (
      `<path d="M${x.toFixed(1)},${AX} L${x.toFixed(1)},112" stroke="#5E9A74" stroke-width="4" stroke-linecap="round" fill="none"/>` +
      `<path d="M${x.toFixed(1)},146 q-20,-4 -24,-22 q20,0 24,22z" fill="#7FBE91"/><path d="M${x.toFixed(1)},134 q20,-4 24,-20 q-20,-2 -24,20z" fill="#9BCFA6"/>` +
      `<svg x="${(x - 29).toFixed(1)}" y="68" width="58" height="58" viewBox="-30 -30 60 60" aria-hidden="true"><use href="#hd-${it.flower}"/></svg>` +
      yr
    );
  };
  const mid = (xa + xb) / 2;
  const dir = xb >= xa ? 1 : -1;
  const x0 = xa + dir * 16;
  const x1 = xb - dir * 16;
  // The arrowhead follows the curve: a filled triangle turned to the arc's direction at its end.
  const cy = -34;
  const ey = 62;
  const tl = Math.hypot(x1 - mid, ey - cy);
  const tx = (x1 - mid) / tl;
  const ty = (ey - cy) / tl;
  const nx = -ty;
  const ny = tx;
  const bx = x1 - tx * 15;
  const by = ey - ty * 15;
  const arc = `M${x0.toFixed(1)},${ey} Q${mid.toFixed(1)},${cy} ${(x1 - tx * 6).toFixed(1)},${(ey - ty * 6).toFixed(1)}`;
  const ah = `M${x1.toFixed(1)},${ey} L${(bx + nx * 8).toFixed(1)},${(by + ny * 8).toFixed(1)} L${(bx - nx * 8).toFixed(1)},${(by - ny * 8).toFixed(1)} Z`;
  const svg = `<svg class="jmp" viewBox="0 0 ${W} 216" role="img" aria-label="${j.gap} years between ${esc(j.from.title)}, published ${a}, and ${esc(j.to.title)}, published ${b}" width="100%"><path d="${arc}" fill="none" stroke="#D6477A" stroke-width="4" stroke-linecap="round"/><path d="${ah}" fill="#D6477A" stroke="#D6477A" stroke-width="3" stroke-linejoin="round"/><text x="${mid.toFixed(1)}" y="50" text-anchor="middle" class="jgp">${j.gap}</text><text x="${mid.toFixed(1)}" y="65" text-anchor="middle" class="jgl">years apart</text><line x1="${L - 14}" x2="${R + 14}" y1="${AX}" y2="${AX}" stroke="#244B34" stroke-width="3" stroke-linecap="round"/>${ticks}${plant(xa, j.from)}${plant(xb, j.to)}</svg>`;
  return {
    f: 'cherry',
    t: 'The time jump',
    hero: () => band(svg, 0, 'jb'),
    h: j.headline,
    body: () =>
      `<ul class="jl">${[j.from, j.to]
        .map((it, i) => `<li class="pp-rise" style="${dl(i, 140)}"><span>${hd(it.flower, 38)}</span><div><b>${esc(it.title)}</b><em>${esc(it.author)}</em></div><i>${it.year}</i></li>`)
        .join('')}</ul>`,
    p: j.body,
  };
}

function review(D) {
  const r = D.review;
  const note = (fl, rt, words, n, col, del) => {
    const wd = [100, 92, 97, 84, 95, 88, 100, 78, 93, 90, 98, 82, 96, 86, 94, 70];
    let lines = '';
    for (let i = 0; i < n; i++) lines += `<i class="pp-slide" style="width:${i === n - 1 ? 46 : wd[i % wd.length]}%;background:${col};animation-delay:${del + i * 70}ms"></i>`;
    return `<div class="nt"><div class="nh">${hd(fl, 30)}<div><b>${esc(rt)}</b><span>${words} ${plural(words, 'word')}</span></div></div><div class="nl">${lines}</div></div>`;
  };
  const n = (w) => Math.max(2, Math.min(16, Math.round(w / 7)));
  return {
    f: 'rose',
    t: 'Review temper',
    hero: () =>
      band(
        `<div class="bn"><span class="n" style="font-size:58px">${r.ratio}\u00d7</span><span class="u">${esc(r.unit)}</span></div><div class="nts">${note('rose', '5 out of 5', r.high, n(r.high), '#2D5A3F', 200)}${note('daffodil', '3 out of 5 or less', r.low, n(r.low), '#C9775B', 200)}</div>`,
        0,
        'pt'
      ),
    h: r.headline,
    p: r.body,
  };
}

function hist(h) {
  const mxv = Math.max(...h.buckets.map((b) => b.count), 1);
  return `<div class="hi"><div class="hc">${h.buckets
    .map((b, i) => {
      const ht = Math.max((b.count / mxv) * 96, 6);
      const pk = b.count === mxv;
      return `<div><em${pk ? ' class="pk"' : ''}>${b.count}</em><span class="pp-rise" style="${dl(i, 90, 900)}">${pk ? hd('sunflower', 44) : bud(Math.round(16 + (10 * b.count) / mxv))}</span><i class="pp-grow" style="height:${ht}px;animation-delay:${i * 60}ms"></i></div>`;
    })
    .join('')}</div><div class="sl"></div><div class="hl">${h.buckets.map((b) => `<span>${esc(b.letter)}</span>`).join('')}</div></div>`;
}

function readerType(D) {
  const t = D.type;
  return {
    f: 'sunflower',
    t: 'Your reader type',
    custom: () =>
      `<div class="cold pers"><p class="k">Your reader type</p><h1>${esc(t.name)}</h1><p class="tg">${esc(t.tagline)}</p><div class="hb pband"><p class="gl2">When you finish a book</p>${hist(t.hist)}</div><ul class="tr3">${t.facts
        .map((f, i) => `<li class="pp-rise" style="${dl(i, 120)}"><b>${esc(f.big)}</b><span>${esc(f.text)}</span></li>`)
        .join('')}</ul></div>`,
  };
}

function outro(D) {
  return { f: 'sunflower', t: D.title, intro: 1, out: 1, h: 'That\u2019s your shelf.', p: 'Pick the cards you love most and save them to share.' };
}

// ---------------------------------------------------------------------------
// the summary poster
// ---------------------------------------------------------------------------

export function recapHtml(D) {
  const s = D.summary;
  return `<div class="rc rcn"><div class="sm-in"><div class="sm-top"><span>Year in Bloom</span><b>${esc(s.label)}</b></div><div class="sm-hero"><div class="sm-bq">${BQ(s.flowers, 4, { ov: 0.8, dx: 1, dy: 0.72, big: 1.12 })}</div><ul class="sm-key">${s.key.slice(0, 4)
    .map((g) => `<li>${hd(g.flower, 26)}<div><b>${esc(g.label)}</b><span>${g.count} ${g.count === 1 ? 'book' : 'books'}</span></div></li>`)
    .join('')}</ul></div>${
    s.type
      ? `<div class="sm-type"><span>Your reader type</span><b style="font-size:${s.type.name.length <= 15 ? 7.4 : s.type.name.length <= 19 ? 6.3 : s.type.name.length <= 24 ? 5.3 : 4.6}cqw">${esc(s.type.name)}</b><p>${esc(bindEnd(s.type.tagline))}</p></div>`
      : ''
  }<div class="sm-stats">${s.stats.map((x) => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div><div class="sm-tiles">${s.tiles
    .map((t) => `<div style="background:${t.bg}"><b>${esc(t.big)}</b><em>${esc(t.text)}</em></div>`)
    .join('')}</div><div class="sm-foot"><span>Petal &amp; Page</span><i>Made from a Goodreads export</i></div></div></div>`;
}

// ---------------------------------------------------------------------------
// the deck
// ---------------------------------------------------------------------------

const THEMES = ['#FBD0DF', '#CFEBE3', '#FFD9B8', '#CDE6F5', '#FFC9BD', '#E4DBF5'];
const DARK = '#25382F';
// Warm and cool alternate so no two neighbours match.
const WARM = ['#FBD0DF', '#FFD9B8', '#FFC9BD'];
const COOL = ['#CFEBE3', '#CDE6F5', '#E4DBF5'];

export function buildDeck(D) {
  const slides = [];
  slides.push(coldOpen(D));
  if (D.binge) slides.push(binge(D));
  if (D.shelf) slides.push(shelf(D));
  if (D.fastest) slides.push(fastest(D));
  if (D.bookends) slides.push(bookends(D));
  if (D.fan) slides.push(fan(D));
  if (D.jump) slides.push(jump(D));
  if (D.screen) slides.push(screen(D));
  if (D.hype) slides.push(hype(D));
  if (D.places) slides.push(places(D));
  if (D.voices) slides.push(voices(D));
  if (D.scrabble) slides.push(scrabble(D));
  if (D.era) slides.push(era(D));
  if (D.review) slides.push(review(D));
  if (D.type) slides.push(readerType(D));
  slides.push(outro(D));

  // Alternate warm and cool through the middle cards. Dark cards (opening and reader type) reset the pattern.
  let w = 0;
  let c = 0;
  let warm = true;
  let last = null;
  slides.forEach((s) => {
    if (s.cold || s.custom) {
      s.th = DARK;
      return;
    }
    if (s.out) return;
    const list = warm ? WARM : COOL;
    let pick;
    for (let k = 0; k < list.length; k++) {
      const cand = list[((warm ? w : c) + k) % list.length];
      if (cand !== last) {
        pick = cand;
        break;
      }
    }
    if (warm) w++;
    else c++;
    s.th = pick;
    last = pick;
    warm = !warm;
  });

  const progress = (cur) => `<div class="prog">${slides.map((_, i) => `<i class="${i < cur ? 'on' : i === cur ? 'cur' : ''}"></i>`).join('')}</div>`;

  function render(cur) {
    const s = slides[cur];
    if (s.out) {
      return `<div class="card out">${progress(cur)}<div class="ocard">${recapHtml(D)}</div><div class="dacts"><button class="btn" id="sh" type="button">Share</button><button class="btn soft" id="sv" type="button">Save image</button></div></div>`;
    }
    const dk = s.th === DARK;
    let h = `<div class="card${dk ? ' dk' : ''}" style="--th:${s.th}">${progress(cur)}`;
    h += `<div class="chd">${hd(s.f, 38)}<b>${esc(s.cold ? 'Year in Bloom' : s.t)}</b><span>${cur + 1} of ${slides.length}</span></div>`;
    if (s.custom) h += `<div class="cu">${s.custom()}</div>`;
    else {
      h += `<div class="cl"><h2>${esc(s.h)}</h2></div>`;
      if (s.hero) h += s.hero();
      h += '<div class="cb"><div class="my">';
      if (s.pre) h += `<div class="pre">${s.pre()}</div>`;
      if (s.stat) h += `<div class="stb"><b>${esc(s.stat)}</b><span>${esc(s.sl)}</span></div>`;
      if (s.body) h += `<div class="ch">${s.body()}</div>`;
      h += `<p>${esc(s.p || '')}</p></div></div>`;
    }
    h += `<div class="cf">${hd('peony', 16)}Petal &amp; Page<button class="shp" type="button" data-sh="1">Share this card</button></div></div>`;
    return h;
  }

  return { slides, render };
}
