// Year in Bloom "Story Cut": turns story data (buildStory.js) into the cards you tap through.
// Every card is a small string template so the same markup can be shown on screen and exported as an image.
import BQ from './bouquet';
import { siteUrl } from '../../../lib/share';
import { LEAVES, bingeScene, snailScene, packetScene, shadowScene, pumpkinScene, benchScene, seedScene, frogScene, movieScene, clocheScene, plotShade, worldScene, markerScene, radioScene, ringScene, typeScene, typeCrop, pothosScene } from './scenes';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ESC[c]);

const hd = (f, s) => `<svg viewBox="-30 -30 60 60" width="${s}" height="${s}" aria-hidden="true"><use href="#hd-${f}"/></svg>`;
const bud = (s) =>
  `<svg viewBox="-10 -14 20 28" width="${s * 0.6}" height="${s * 0.84}" aria-hidden="true"><path d="M0 12C-8 4-8 -6 0 -13C8 -6 8 4 0 12Z" fill="#9BD0A8"/><path d="M0 12C-4 6-4 -2 0 -13" stroke="#4A8A5C" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;
const dl = (i, step, cap) => `animation-delay:${Math.min(i * (step || 70), cap || 1200)}ms`;
const band = (inner, dark, cls) => `<div class="hb${dark ? ' dk' : ''}${cls ? ` ${cls}` : ''}">${inner}</div>`;
const scene = (svg) => band(svg, 0, 'gsc');
const cvOf = (D, it) => (D.covers && it && D.covers[it.ck]) || null;
// A card that shows several covers shows them only when every one has loaded; otherwise it keeps its flowers.
const allCov = (D, items) => items.length > 0 && items.every((it) => cvOf(D, it));
const plural = (n, one, many) => (n === 1 ? one : many || `${one}s`);

const SCRABBLE = { a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3, n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10 };

// ---------------------------------------------------------------------------
// cards
// ---------------------------------------------------------------------------

function coldOpen(D) {
  const c = D.cold;
  return {
    t: D.title,
    cold: 1,
    custom: () =>
      `<div class="cold"><h1>${esc(c.line1)}<br>${esc(c.line2)}</h1><div class="cbq">${BQ(c.flowers, 7, { ov: 0.9, dense: 0.92, big: 1.06 })}</div><div class="cs">${c.stats
        .map((x) => `<div><b data-count="1" data-at="400" data-ms="${Math.min(24, c.flowers.length) * 70 + 200}">${esc(x[0])}</b><span>${esc(x[1])}</span></div>`)
        .join('')}</div></div>`,
  };
}

function binge(D) {
  const b = D.binge;
  return {
    t: 'The binge',
    hero: () => scene(bingeScene(b)),
    h: 'Your busiest stretch',
    body: () =>
      `<ul class="rl scl" tabindex="0" aria-label="All ${b.n} books in this stretch">${b.rows
        .map((r) => `<li>${hd(r.flower, 24)}<b>${esc(r.label)}</b><em${r.multi ? ' class="mu"' : ''}>${esc(r.when)}</em></li>`)
        .join('')}</ul>${b.rows.length > 4 ? `<p class="mo" hidden></p>` : ''}`,
    p: `${b.pages.toLocaleString()} pages, ${b.pace ? `a book every ${b.pace} ${b.pace === 1 ? 'day' : 'days'}` : 'all in a row'}.`,
  };
}

function shelf(D) {
  const s = D.shelf;
  return { t: 'Shelf time', hero: () => scene(snailScene(s.rows)), h: s.headline, p: s.body };
}

function fastest(D) {
  const f = D.fastest;
  return { t: 'Fastest finishes', hero: () => scene(packetScene(f.items, (it) => cvOf(D, it))), h: f.headline, p: f.body };
}

function hangover(D) {
  const h = D.hangover;
  return {
    t: 'Book hangover', pay: 1900,
    hero: () => scene(shadowScene(h)),
    h: 'The book after a favorite has it rough',
    stat: `${h.drop} lower`,
    sl: 'on average, for whatever you read after a 5 out of 5',
    p: `The biggest drop came right after ${h.first}.`,
  };
}

function comeback(D) {
  const c = D.comeback;
  return {
    t: 'The comeback book', pay: 2500,
    hero: () => scene(seedScene(c)),
    h: 'The book that ended your longest gap',
    stat: c.date,
    sl: `${c.year}, the day you finished it`,
    p: c.after ? `${c.after} more ${plural(c.after, 'book')} followed in the next three months.` : 'Nothing else followed for three months.',
  };
}

function older(D) {
  const o = D.older;
  if (o.ask)
    return {
      t: 'Older than you',
      hero: () => scene(ringScene(o)),
      h: 'How old is your shelf?',
      body: () =>
        '<form class="byr" data-byr="1" novalidate><label for="byr">What year were you born?</label><div><input id="byr" name="year" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="bday-year" placeholder="Year"/><button type="submit">Find my ring</button></div><p class="byr-e" role="alert"></p></form>',
      p: 'This stays on your device.',
      ask: 1,
    };
  return {
    t: 'Older than you',
    hero: () => scene(ringScene(o)),
    h: o.headline,
    stat: o.stat,
    sl: o.statLabel,
    p: o.body,
    pay: 2300,
    edit: 1,
  };
}

function bookends(D) {
  const b = D.bookends;
  return { t: 'The bookends', pay: 2000, hero: () => scene(pumpkinScene(b)), h: 'Your longest and shortest books', stat: `${b.ratio}\u00d7`, sl: 'as many pages in your longest book as your shortest', p: b.body };
}

function fan(D) {
  const f = D.fan;
  return {
    t: 'The devoted fan', pay: 1900,
    hero: () => scene(benchScene(f)),
    h: f.headline,
    stat: `${f.count} books`,
    sl: 'by one author',
    p: f.five ? `Pink ${plural(f.five, 'spine')} earned a full 5 out of 5.` : 'Thicker spines are longer books.',
  };
}

function screen(D) {
  const s = D.screen;
  const list = (tab) => {
    const cur = tab === 'film' ? s.film : s.tv;
    const n = tab === 'film' ? s.filmCount : s.tvCount;
    return `<div class="tabs"><button type="button" data-t="film" class="${tab === 'film' ? 'on' : ''}">Film <i>${s.filmCount}</i></button><button type="button" data-t="tv" class="${tab === 'tv' ? 'on' : ''}">TV <i>${s.tvCount}</i></button></div><ul class="sl2 scl" tabindex="0" aria-label="All ${n} titles">${cur
      .map((x) => `<li><span>${esc(x.label)}</span><em>${x.year || ''}</em></li>`)
      .join('')}</ul>${cur.length > 5 ? `<p class="mo" hidden></p>` : ''}`;
  };
  return {
    t: 'Page to screen',
    hero: () => scene(movieScene(s)),
    h: s.headline,
    body: () => list(s.tab || (s.film.length ? 'film' : 'tv')),
    list,
    p: s.body,
    screen: 1,
  };
}

function hype(D) {
  const h = D.hype;
  return { t: 'Hype and hidden gems', pay: 2100, hero: () => scene(clocheScene(h)), h: h.headline, stat: h.ratio, sl: 'the readers, from one end of your shelf to the other', p: h.body };
}

function places(D) {
  const pl = D.places;
  const max = Math.max(1, ...pl.rows.map((r) => r.count));
  const many = pl.rows.length > 8;
  return {
    t: 'Where your authors are from',
    hero: () => scene(worldScene(pl.rows)),
    h: pl.headline,
    body: () =>
      `<div class="mpl${many ? ' scl' : ''}"${many ? ' tabindex="0"' : ''} aria-label="Authors from each country">${pl.rows
        .map((r) => `<div><i style="background:${plotShade(r.count, max)}"></i><span>${esc(r.label)}</span><b>${r.count}</b></div>`)
        .join('')}</div>${many ? `<p class="mo" hidden></p>` : ''}`,
    p: 'Counted by author citizenship, from Wikidata.',
  };
}

// Keep the last three words of a line together, so text never wraps to a lone word or two.
const bindEnd = (t) => String(t).replace(/ (\S+) (\S+) (\S+)$/, ' $1\u00A0$2\u00A0$3');

// The bunches need something to stand in.
const JAR = '<svg class="jar" viewBox="0 0 60 62" aria-hidden="true"><path d="M12,8 H48 V14 Q56,18 56,28 V52 Q56,60 48,60 H12 Q4,60 4,52 V28 Q4,18 12,14z" fill="#A9D3DE" opacity=".72"/><path d="M4,32 H56 V52 Q56,60 48,60 H12 Q4,60 4,52z" fill="#6FB1C9" opacity=".45"/><path d="M12,28 V48" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/><rect x="9" y="4" width="42" height="7" rx="3.500" fill="#D9EEF2"/></svg>';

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
      const run = `data-count="1" data-at="350" data-ms="${Math.min(24, g.n) * 70 + 150}" data-linear="1"`; // counts along with its flowers
      bq += `<div><div class="gbq" style="width:${w}px">${BQ(list, i + 5, {})}${g.n < 3 ? '' : JAR}</div></div>`;
      tx += `<div><b style="color:${g.color}" ${run}>${g.pct}%</b><span>${esc(g.label)}</span><em ${run}>${g.n} ${g.n === 1 ? 'author' : 'authors'}</em></div>`;
    });
    const cols = `style="grid-template-columns:repeat(${v.groups.length},minmax(0,1fr));${v.groups.length < 3 ? `max-width:${v.groups.length * 140}px;margin-inline:auto` : ''}"`;
    return `<div class="gb1" ${cols}>${bq}</div><div class="gb2" ${cols}>${tx}</div>`;
  };
  return {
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

function scrabble(D) {
  const s = D.scrabble;
  const top = s.words[0];
  return {
    t: 'Your best Scrabble word',
    hero: () => scene(markerScene(top.word, top.score, SCRABBLE)),
    h: top.word.length > 12 ? 'Your highest-scoring word' : `\u201c${top.word}\u201d is your highest-scoring word`,
    body: () =>
      s.words.length > 1
        ? `<p class="gl2">Next in the row</p><ul class="mk">${s.words
            .slice(1, 5)
            .map((x, i) => `<li class="pp-rise" style="animation-delay:${2300 + i * 110}ms"><b>${esc(x.word)}</b><i>${x.score}</i></li>`)
            .join('')}</ul>`
        : '',
    p: `${s.total.toLocaleString('en-US')} points across ${s.count} saved ${plural(s.count, 'word')}, using Scrabble tile values.`,
  };
}

function era(D) {
  const e = D.era;
  return { t: 'Your reading era', pay: 2300, hero: () => scene(radioScene(e)), h: e.headline, stat: e.stat, sl: e.statLabel, p: e.body };
}

function jump(D) {
  const j = D.jump;
  return { t: 'The time jump', hero: () => scene(frogScene(j, (it) => (allCov(D, [j.from, j.to]) ? cvOf(D, it) : null))), h: j.headline, p: j.body };
}

function review(D) {
  const r = D.review;
  return {
    t: 'Review temper', pay: 2100,
    hero: () => scene(pothosScene(r.pair)),
    h: r.kind === 'grumble' ? 'You write more when a book lets you down' : 'You write more about books you love',
    stat: `${r.ratio}\u00d7 more`,
    sl: r.kind === 'grumble' ? 'words for the books you didn\u2019t love' : 'words for the books you love',
    p: r.pair.long.words.length > LEAVES ? `The first ${LEAVES} words you wrote, one on each leaf.` : 'Every leaf is a word you wrote.',
  };
}

function readerType(D) {
  const t = D.type;
  return {
    t: 'Your reader type',
    custom: () =>
      `<div class="cold pers"><h1>${esc(t.name)}</h1><p class="tg">${esc(t.tagline)}</p><div class="sill">${typeScene(t.id, t.name)}</div><ul class="tr3">${t.facts
        .map((f, i) => `<li class="pp-rise" style="animation-delay:${1500 + i * 160}ms"><b>${esc(f.big)}</b><span>${esc(f.text)}</span></li>`)
        .join('')}</ul></div></div>`,
  };
}

function outro(D) {
  return { f: 'sunflower', t: D.title, intro: 1, out: 1, h: 'That\u2019s all of it', p: 'You can save any card as an image to share.' };
}

// ---------------------------------------------------------------------------
// the summary poster
// ---------------------------------------------------------------------------

export function recapHtml(D) {
  const s = D.summary;
  return `<div class="rc rcn"><div class="sm-in"><div class="sm-top"><b>${esc(s.title)}</b><span>${esc(s.label)}</span></div><div class="sm-stats${s.stats.reduce((n, x) => n + String(x[0]).length, 0) > 13 ? ' sm-wide' : ''}">${s.stats.map((x) => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div><div class="sm-hero"><div class="sm-bq">${BQ(s.flowers, 4, { ov: 0.8, dx: 1, dy: 0.72, big: 1.12 })}</div><div class="sm-list"><h4>${s.key.length > 1 ? 'Most-read genres' : 'Most-read genre'}</h4><ul class="sm-key">${s.key.slice(0, 4)
    .map((g) => `<li>${hd(g.flower, 26)}<div><b>${esc(g.label)}</b><span>${g.count} ${g.count === 1 ? 'book' : 'books'}</span></div></li>`)
    .join('')}</ul></div></div><div class="sm-type" style="--tb:${s.type.bg}">${typeCrop(s.type.id)}<div class="tx"><span>Your reader type</span><b>${esc(s.type.name)}</b><p>${esc(s.type.tagline)}</p></div></div><div class="sm-tiles">${s.tiles
    .map((t) => `<div><b>${esc(t.big)}</b><em>${esc(t.text)}</em></div>`)
    .join('')}</div><div class="sm-foot"><p>Grow yours with <a href="${esc(siteUrl() || '/')}" target="_blank" rel="noopener">Petal &amp; Page</a></p></div></div></div>`;
}

// ---------------------------------------------------------------------------
// the deck
// ---------------------------------------------------------------------------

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
  if (D.hangover) slides.push(hangover(D));
  if (D.bookends) slides.push(bookends(D));
  if (D.fan) slides.push(fan(D));
  if (D.comeback) slides.push(comeback(D));
  if (D.jump) slides.push(jump(D));
  if (D.screen) slides.push(screen(D));
  if (D.hype) slides.push(hype(D));
  if (D.places) slides.push(places(D));
  if (D.voices) slides.push(voices(D));
  if (D.scrabble) slides.push(scrabble(D));
  if (D.era) slides.push(era(D));
  if (D.older) slides.push(older(D));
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
    h += `<div class="chd"><b>${esc(s.cold ? 'Year in Bloom' : s.t)}</b><span>${cur + 1} of ${slides.length}</span></div>`;
    if (s.custom) h += `<div class="cu">${s.custom()}</div>`;
    else {
      h += `<div class="cl"><h2>${esc(s.h)}</h2></div>`;
      if (s.hero) h += s.hero();
      h += `<div class="cb${s.pay ? ' pay' : ''}"${s.pay ? ` style="--pay:${s.pay}ms"` : ''}><div class="my">`;
      if (s.pre) h += `<div class="pre">${s.pre()}</div>`;
      if (s.stat) h += `<div class="stb"><b>${esc(s.stat)}</b><span>${esc(s.sl)}</span></div>`;
      if (s.body) h += `<div class="ch">${s.body()}</div>`;
      h += `<p>${esc(bindEnd(s.p || ''))}${s.edit ? ' <button class="lnk" type="button" data-byr-edit="1">Change year</button>' : ''}</p></div></div>`;
    }
    h += `<div class="cf">${hd('peony', 16)}Petal &amp; Page${s.ask ? '' : '<button class="shp" type="button" data-sh="1">Share this card</button>'}</div></div>`;
    return h;
  }

  return { slides, render };
}
