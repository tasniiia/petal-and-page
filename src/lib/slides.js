// Turns raw metrics (metrics.js) and "connect the dots" insights (insights.js)
// into an ordered list of seed-packet descriptors that <Slide /> and
// <FlipCard /> know how to render. Each packet grows one flower. Keeping this
// as data keeps the deck easy to reorder or extend.

import { pointFor } from './countryPoints';
import { GENRE_BY_ID, loadFlowerChoices } from './genres';

/**
 * Joins a list of names naturally for prose — "A", "A & B", or
 * "A, B & C" — used for acknowledging ties rather than silently picking
 * one name to feature.
 */
function joinNames(names) {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

/**
 * A handful of "hero" numbers meant to be scannable in a couple of seconds,
 * before diving into the full set of detailed insight cards below them.
 */
export function buildHeroStats(metrics, library) {
  const stats = [];
  stats.push({ label: 'Books Read', value: String(library.read.length) });
  if (metrics.totalPages) {
    stats.push({ label: 'Pages Read', value: metrics.totalPages.toLocaleString() });
  }
  if (metrics.gradeCurve) {
    stats.push({ label: 'Avg out of 5', value: metrics.gradeCurve.avg.toFixed(2) });
  }
  if (metrics.commitment?.finishRate != null) {
    stats.push({ label: 'Finish Rate', value: `${Math.round(metrics.commitment.finishRate * 100)}%` });
  }
  return stats;
}

const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const stars = (n) => `${n.toFixed(1)}★`;
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const shortNum = (n) => (n >= 10000 ? `${Math.round(n / 1000)}K` : String(n));
const pctOf = (v, max) => Math.round((v / Math.max(max, 1)) * 100);

export function buildSlides({ metrics, insights = {}, library, year = 'all' }) {
  const slides = [];
  const heroStats = buildHeroStats(metrics, library);
  const choices = loadFlowerChoices();
  const flowerOf = (genreId) => choices[genreId] || GENRE_BY_ID[genreId]?.flower || 'dahlia';
  const scopeEyebrow = year === 'all' ? 'Year in Bloom' : `Year in Bloom · ${year}`;

  slides.push({
    id: 'intro',
    kind: 'intro',
    flower: 'sunflower',
    eyebrow: scopeEyebrow,
    headline: year === 'all' ? 'What your shelf says about you.' : `What ${year} says about you.`,
    body: 'A few things you probably never noticed, found by laying your books side by side.',
    heroStats,
  });

  const add = (s) => slides.push(s);

  // ---------- connect-the-dots cards ----------
  const I = insights;

  if (I.sprint) {
    const { n, days, pages, from, to, theme, perDay } = I.sprint;
    const span = `${fmtDay(from)} to ${fmtDay(to)}${from.getFullYear() !== to.getFullYear() ? `, ${to.getFullYear()}` : `, ${to.getFullYear()}`}`;
    const themeText = theme
      ? theme.type === 'author'
        ? ` ${Math.round(theme.share * 100)}% of it was ${theme.label}.`
        : ` ${Math.round(theme.share * 100)}% of it was ${lower(theme.label)}.`
      : '';
    const S = I.sprint;
    const runText = S.seriesRun ? ` ${S.seriesRun.n} of the ${n} were the ${S.seriesRun.label} series, read back to back.` : '';
    add({
      id: 'sprint',
      kind: 'runList',
      flower: 'sunflower',
      eyebrow: 'The binge',
      headline: S.seriesRun ? `You read ${S.seriesRun.n} ${S.seriesRun.label} books in ${days} days` : `Your busiest stretch: ${n} books in ${days} days`,
      hero: {
        type: 'garden',
        dark: true,
        big: String(days),
        unit: `days, ${n} books`,
        plants: S.books.map((b, i) => ({ flower: flowerOf(S.genres[i]), pct: pctOf(b.pages || 250, Math.max(...S.books.map((x) => x.pages || 250))) })),
      },
      chartWithHero: true,
      runList: {
        rows: S.groups.slice(0, 6).map((g) => ({ label: g.label, count: g.n, whole: !!g.whole, series: g.series, flower: flowerOf(g.genre), when: fmtDay(g.from) })),
        more: Math.max(0, S.groups.length - 6),
      },
      body: `It ran ${span}: ${pages.toLocaleString()} pages${perDay ? `, about ${perDay} a day` : ''}.${runText || themeText}`,
    });
  }

  if (I.authorArc) {
    const rows = I.authorArc.rows;
    const lines = rows.map((r) => {
      const first = r.ratings[0];
      const last = r.ratings[r.ratings.length - 1];
      return r.kind === 'fade'
        ? `Your first ${r.author} got ${first}★ and your latest got ${last}★.`
        : `You started ${r.author} at ${first}★ and your latest reached ${last}★.`;
    });
    add({
      id: 'authorArc',
      kind: 'arcs',
      flower: 'daisy',
      eyebrow: 'Author arcs',
      headline: rows[0].kind === 'fade' ? `${rows[0].author} lost you a little each time` : `${rows[0].author} kept getting better`,
      arcs: rows,
      body: `${lines.join(' ')} Ratings drawn left to right, in the order you read them.`,
    });
  }

  if (I.shelfLag) {
    const { rows, fastest, slowest } = I.shelfLag;
    const max = Math.max(...rows.map((r) => r.days));
    add({
      id: 'shelfLag',
      kind: 'rankedBars',
      flower: 'pansy',
      eyebrow: 'Shelf time',
      headline: `${fastest.label} waits ${fastest.days} days. ${slowest.label} waits ${slowest.days}.`,
      rankedBars: rows.map((r) => ({ label: r.label, count: `${r.days} days`, pct: pctOf(r.days, max), flower: flowerOf(r.id) })),
      body: `The typical gap between adding a book and finishing it, by genre. You read ${lower(fastest.label)} almost on arrival and let ${lower(slowest.label)} sit on the shelf. Based on the dates in your export.`,
    });
  }

  if (I.adapted) {
    const A = I.adapted;
    const top = A.rows[0];
    const isTv = (r) => /^TV/.test(r.note);
    const pill = (r) => ({ label: r.name, count: r.books > 1 ? r.books : 0, year: r.y });
    const tvRows = A.rows.filter(isTv).map(pill);
    const filmRows = A.rows.filter((r) => !isTv(r)).map(pill);
    const rowOf = (r) => ({ label: r.name, count: r.books > 1 ? r.books : 0, year: r.y });
    const filmCount = A.rows.filter((r) => !isTv(r)).reduce((n, r) => n + r.books, 0);
    const tvCount = A.rows.filter(isTv).reduce((n, r) => n + r.books, 0);
    add({
      id: 'adapted',
      kind: 'screen',
      flower: 'cornflower',
      eyebrow: 'Page to screen',
      headline: `${A.pct}% of your books have been adapted`,
      hero: { type: 'reel', big: A.count, unit: `of ${A.total} books on screen`, pct: Math.round((A.count / A.total) * 100), film: filmCount, tv: tvCount },
      chartWithHero: true,
      screen: { film: filmRows.map((r) => r), tv: tvRows.map((r) => r), filmCount, tvCount },
      body: A.ratingGap != null && A.ratingGap ? `You rate the adapted ones ${Math.abs(A.ratingGap).toFixed(1)} stars ${A.ratingGap > 0 ? 'higher' : 'lower'} than the rest.${top.books > 1 ? ` ${top.name} accounts for ${top.books} of them.` : ''}` : (top.books > 1 ? `${top.name} accounts for ${top.books} of them.` : 'Film and TV adaptations, matched from a built-in list and Wikidata.'),
    });
  }

  if (I.hypeGems) {
    const H = I.hypeGems;
    const persona =
      H.mainstream >= 60 ? 'You read what everyone is reading' : H.mainstream <= 35 ? 'You dig for the books nobody talks about' : 'Half hype, half hidden gems';
    const ratio = Math.max(2, Math.round(H.top.n / Math.max(1, H.bottom.n)));
    add({
      id: 'hypeGems',
      kind: 'donut',
      flower: 'cosmos',
      eyebrow: 'Hype and hidden gems',
      headline: persona,
      hero: {
        type: 'duo',
        left: { flower: 'daisy', num: H.bottom.n, text: shortNum(H.bottom.n), unit: 'readers shelved it', label: H.bottom.title },
        right: { flower: 'cosmos', num: H.top.n, text: shortNum(H.top.n), unit: 'readers shelved it', label: H.top.title },
        ratio: `${ratio.toLocaleString('en-US')}×`,
      },
      chartWithHero: true,
      donut: { segments: H.tiers.slice().reverse().filter((x) => x.count > 0).map((x) => ({ label: x.label, value: x.count })), centerLabel: `${H.mainstream}%` },
      body: `${H.mainstream}% of your books are shelved by ${(H.tiers.find((t) => t.id === 'known')?.min || 1000).toLocaleString('en-US')}+ readers. ${H.gems}% are hidden gems with under ${H.tiers.find((t) => t.id === 'quiet')?.min || 200}. Counts are from Open Library.`,
    });
  }

  if (I.authorCountries) {
    const C = I.authorCountries;
    const shown = C.rows.slice(0, 5);
    const max = shown[0].n;
    add({
      id: 'authorCountries',
      kind: 'places',
      flower: 'cosmos',
      eyebrow: 'Where your authors are from',
      headline: `Your authors come from ${C.countries} countries`,
      hero: {
        type: 'map',
        big: String(C.countries),
        unit: C.countries === 1 ? 'country' : 'countries',
        pins: C.rows.map((r) => ({ r, pt: pointFor(r.country) })).filter((x) => x.pt).map(({ r, pt }) => ({ label: r.country, count: r.n, lat: pt[0], lon: pt[1], flower: 'cosmos' })),
      },
      chartWithHero: true,
      places: { rows: shown.map((r) => ({ label: r.country, count: r.n, pct: Math.round((r.n / max) * 100) })), more: Math.max(0, C.rows.length - shown.length) },
      body: `Counted by author citizenship. Wikidata could place ${C.known} of your ${C.total} authors.`,
    });
  }

  if (I.authorGenerations) {
    const G = I.authorGenerations;
    add({
      id: 'authorGenerations',
      kind: 'histogram',
      flower: 'peony',
      eyebrow: 'Generations',
      headline: `Your authors were born across ${G.span} years`,
      histogram: G.buckets,
      body: `The oldest is ${G.oldest.name}, born in ${G.oldest.born}. The youngest is ${G.youngest.name}, born in ${G.youngest.born}. ${G.gone} of your ${G.total} authors are no longer living.`,
    });
  }

  if (I.voices) {
    const V = I.voices;
    const w = V.rows.find((r) => r.label === 'Women');
    add({
      id: 'voices',
      kind: 'stat',
      flower: 'rose',
      eyebrow: 'Who wrote your books',
      hero: { type: 'split', rows: V.rows.map((r) => ({ label: r.label, pct: r.pct })) },
      headline: w ? `Women wrote ${w.pct}% of your books` : `${V.rows[0].label} wrote ${V.rows[0].pct}% of your books`,
      body: `Based on Wikidata's record for each author, across the ${V.known} of your ${V.total} books where it has one.`,
    });
  }

  if (I.eraRating) {
    const E = I.eraRating;
    add({
      id: 'eraRating',
      kind: 'plants',
      flower: 'pansy',
      eyebrow: 'Era you rate highest',
      headline: `${E.best.label} books win your stars`,
      plants: { items: E.groups.map((g) => ({ label: g.label, sub: `${g.n} books`, value: stars(g.avg), pct: pctOf(g.avg - 1, 4) })) },
      body: `By the year each book was first published. ${E.best.label} averaged ${stars(E.best.avg)}, ${E.worst.label} ${stars(E.worst.avg)}.`,
    });
  }

  if (I.palateCleanser) {
    const { top, stickiness, total } = I.palateCleanser;
    const switchPct = 100 - stickiness;
    const t = top[0];
    add({
      id: 'palateCleanser',
      kind: 'transitions',
      flower: 'daffodil',
      eyebrow: 'Palate cleansers',
      headline: `You change genres ${switchPct}% of the time`,
      transitions: top.map((p) => ({ ...p, fromFlower: flowerOf(p.from), toFlower: flowerOf(p.to) })),
      body: `Out of ${total} back-to-back reads, only ${stickiness}% stayed in the same genre. Your favorite swap is ${lower(t.fromLabel)} to ${lower(t.toLabel)}, ${t.n} times.`,
    });
  }

  if (I.seriesSlump) {
    const { opener, later, seriesCount, kind } = I.seriesSlump;
    add({
      id: 'seriesSlump',
      kind: 'plants',
      flower: 'lily',
      eyebrow: 'Book one vs. the rest',
      headline: kind === 'slump' ? 'Book one wins you over, the sequels have to earn it' : 'Series get better for you as they go',
      plants: {
        items: [
          { label: 'Book one', value: stars(opener), pct: pctOf(opener - 1, 4) },
          { label: 'Later books', value: stars(later), pct: pctOf(later - 1, 4) },
        ],
      },
      body: `Across ${seriesCount} series where you read more than one book, your first books averaged ${stars(opener)} and the later ones ${stars(later)}.`,
    });
  }

  if (I.titleLength) {
    const { groups, best, worst } = I.titleLength;
    add({
      id: 'titleLength',
      kind: 'plants',
      flower: 'hibiscus',
      eyebrow: 'Title length',
      headline: `${best.label} win your stars`,
      plants: { items: groups.map((g) => ({ label: g.label, sub: g.sub, value: stars(g.avg), pct: pctOf(g.avg - 1, 4) })) },
      body: `Books with ${best.sub} in the title averaged ${stars(best.avg)} (${best.n} books). ${worst.label} averaged ${stars(worst.avg)} (${worst.n} books).`,
    });
  }

  if (I.hangover) {
    const { afterFive, otherwise, n, kind } = I.hangover;
    add({
      id: 'hangover',
      kind: 'plants',
      flower: 'poppy',
      eyebrow: kind === 'hangover' ? 'The book hangover' : 'The afterglow',
      headline: kind === 'hangover' ? 'A five-star book is a hard act to follow' : 'A five-star book puts you in a good mood',
      plants: {
        items: [
          { label: 'After a 5★', value: stars(afterFive), pct: pctOf(afterFive - 1, 4) },
          { label: 'Any other time', value: stars(otherwise), pct: pctOf(otherwise - 1, 4) },
        ],
      },
      body: `The book right after one of your ${n} five-star reads averaged ${stars(afterFive)}. After anything else: ${stars(otherwise)}.`,
    });
  }

  if (I.momentum) {
    const { fast, slow, nFast, nSlow, kind } = I.momentum;
    add({
      id: 'momentum',
      kind: 'plants',
      flower: 'zinnia',
      eyebrow: 'Momentum',
      headline: kind === 'streak' ? 'You read best when you are on a roll' : 'You rate higher after a break',
      plants: {
        items: [
          { label: 'Back-to-back', sub: 'within 2 days', value: stars(fast), pct: pctOf(fast - 1, 4) },
          { label: 'After a pause', sub: 'a week or more', value: stars(slow), pct: pctOf(slow - 1, 4) },
        ],
      },
      body: `Books you finished within two days of the last one averaged ${stars(fast)} (${nFast} books). Books after a week or more away: ${stars(slow)} (${nSlow}).`,
    });
  }

  if (I.genreSeason) {
    const g = I.genreSeason;
    add({
      id: 'genreSeason',
      kind: 'histogram',
      flower: 'cherry',
      eyebrow: 'Seasonal shelf',
      headline: `${g.label} is a ${g.season.toLowerCase()} habit`,
      histogram: g.buckets,
      body: `${g.pct}% of your ${g.n} ${lower(g.label)} books were finished in ${g.season.toLowerCase()}.`,
    });
  }

  if (I.paperVsPixels) {
    const { groups, best, worst, gap } = I.paperVsPixels;
    add({
      id: 'paperVsPixels',
      kind: 'plants',
      flower: 'orchid',
      eyebrow: 'Paper, pixels, audio',
      headline: `${best.label} gets your best stars`,
      plants: { items: groups.slice(0, 3).map((g) => ({ label: g.label, sub: `${g.n} books`, value: stars(g.avg), pct: pctOf(g.avg - 1, 4) })) },
      body: `${best.label} reads averaged ${stars(best.avg)}, ${gap.toFixed(1)} stars above ${worst.label} (${stars(worst.avg)}).`,
    });
  }

  if (I.reviewTemper) {
    const { lowWords, highWords, ratio, kind } = I.reviewTemper;
    add({
      id: 'reviewTemper',
      kind: 'stat',
      flower: 'rose',
      eyebrow: 'Review temper',
      headline: kind === 'grumble' ? `You write ${ratio}× more when a book lets you down` : `You write ${ratio}× more when a book wins you over`,
      hero: {
        type: 'seesaw',
        tilt: (highWords > lowWords ? -1 : 1) * Math.min(16, 6 + 4 * Math.log2(Math.max(1, ratio))),
        left: { flower: 'rose', size: 26 + 26 * (highWords / Math.max(highWords, lowWords)), value: `${highWords} words`, label: 'when you loved it' },
        right: { flower: 'daffodil', size: 26 + 26 * (lowWords / Math.max(highWords, lowWords)), value: `${lowWords} words`, label: 'when you didn’t' },
      },
      body: `An average ${kind === 'grumble' ? 'disappointed' : 'glowing'} review runs ${Math.max(lowWords, highWords)} words. The other kind: ${Math.min(lowWords, highWords)}.`,
    });
  }

  if (I.weekday) {
    const w = I.weekday;
    add({
      id: 'weekday',
      kind: 'histogram',
      flower: 'cosmos',
      eyebrow: 'Finishing day',
      headline: `You finish books on ${w.peakDay}s`,
      histogram: w.buckets,
      body: `${w.peakShare}% of your ${w.total} dated finishes landed on a ${w.peakDay}. Weekends account for ${w.weekendShare}%.`,
    });
  }

  if (I.alphabet) {
    const a = I.alphabet;
    const miss = a.missing.length ? a.missing.join(', ') : null;
    add({
      id: 'alphabet',
      kind: 'alphabet',
      flower: 'marigold',
      eyebrow: 'Authors A to Z',
      headline: `${a.covered} of 26 letters`,
      alphabet: a.letters,
      body: `${a.authors} authors, sorted by surname. ${miss ? `Nobody on your shelf starts with ${miss}.` : 'Every letter has a name on your shelf.'} Busiest letter: ${a.busiest.letter}, with ${a.busiest.n}.`,
    });
  }

  // ---------- the classics, kept ----------
  if (metrics.devotedFan) {
    const { author, count, topAuthors, isTie, tiedAuthors } = metrics.devotedFan;
    add({
      id: 'devotedFan',
      kind: 'stat',
      flower: 'sunflower',
      eyebrow: 'The devoted fan',
      headline: isTie ? `A ${tiedAuthors.length}-way tie for your favorite author` : `You keep going back to ${author}`,
      hero: {
        type: 'bouquet',
        big: String(count),
        unit: isTie ? 'books each' : 'books by one author',
        name: isTie ? joinNames(tiedAuthors) : author,
        items: (isTie ? Array.from({ length: count }, (_, i) => ({ flower: ['sunflower', 'daisy', 'marigold', 'cosmos'][i % tiedAuthors.length % 4] })) : Array.from({ length: count }, () => ({ flower: 'sunflower' }))),
        runnersUp: (() => {
          const rest = topAuthors.filter((x) => (isTie ? !tiedAuthors.includes(x.label) : x.label !== author)).slice(0, 2);
          return rest.length ? `Next: ${rest.map((x) => `${x.label} (${x.count})`).join(', ')}` : '';
        })(),
      },
      body: isTie
        ? `${joinNames(tiedAuthors)} are tied at ${count} books each. Nobody has pulled ahead yet.`
        : `Nobody else on your shelf gets this much of your time. ${author} has your loyalty.`,
    });
  }

  if (metrics.biggestTimeJump) {
    const { gap, from, to } = metrics.biggestTimeJump;
    add({
      id: 'timeJump',
      kind: 'timeline',
      flower: 'cherry',
      eyebrow: 'The time jump',
      headline: `${gap}-year leap`,
      timeline: { fromTitle: from.title, fromYear: from.originalPublicationYear, toTitle: to.title, toYear: to.originalPublicationYear },
      body: `Right after "${from.title}" (${from.originalPublicationYear}), you picked up "${to.title}" (${to.originalPublicationYear}), a ${gap}-year jump back to back.`,
    });
  }

  if (metrics.pageExtremes) {
    const { shortest, longest, ratio } = metrics.pageExtremes;
    add({
      id: 'bookends',
      kind: 'pageBars',
      flower: 'peony',
      eyebrow: 'The bookends',
      headline: `One book was ${ratio}× longer`,
      pageBars: [
        { title: shortest.title, author: shortest.author, pages: shortest.pages, pct: Math.max(6, Math.round((100 * shortest.pages) / longest.pages)) },
        { title: longest.title, author: longest.author, pages: longest.pages, pct: 100 },
      ],
      body: `"${shortest.title}" was a quick ${shortest.pages} pages. "${longest.title}" ran ${ratio}× as long at ${longest.pages}.`,
    });
  }

  if (metrics.seasonalVelocity) {
    const { buckets, peakMonth, peakPages, troughMonth, persona } = metrics.seasonalVelocity;
    add({
      id: 'seasonalVelocity',
      kind: 'histogram',
      flower: 'marigold',
      eyebrow: 'Pages by month',
      headline: persona,
      histogram: buckets,
      statLabel: `peak: ${peakMonth} (${peakPages.toLocaleString()} pages)`,
      body:
        persona === 'The Winter Hibernator'
          ? `You read the most in ${peakMonth} and the least in ${troughMonth}. Cold weather means more pages.`
          : persona === 'The Summer Sprinter'
          ? `You read the most in ${peakMonth} and the least in ${troughMonth}. Summer is your reading season.`
          : `Your pace holds fairly steady all year, peaking slightly in ${peakMonth}.`,
    });
  }

  if (metrics.gradeCurve) {
    const { avg, pctFiveStar, verdict, counts } = metrics.gradeCurve;
    add({
      id: 'gradeCurve',
      kind: 'histogram',
      flower: 'rose',
      eyebrow: 'The grade curve',
      headline: verdict,
      histogram: [1, 2, 3, 4, 5].map((star) => ({ label: `${star}★`, count: counts[star] || 0 })),
      bloomFlower: 'rose',
      statLabel: `${pctFiveStar}% five-star · ${avg.toFixed(2)} avg`,
      body:
        verdict === 'The Easy Grader'
          ? 'Nearly half your ratings are 5 stars. You read for love, not for a curve.'
          : verdict === 'The Tough Critic'
          ? 'Five stars are rare from you. When you hand one out, it means something.'
          : 'Your ratings spread evenly across the scale. A genuinely balanced reader.',
    });
  }

  if (metrics.pageRatingRoi) {
    const { entries, best } = metrics.pageRatingRoi;
    add({
      id: 'pageRatingRoi',
      kind: 'rankedBars',
      flower: 'zinnia',
      eyebrow: 'Length vs. rating',
      headline: /Long/.test(best.label) ? 'Slow burns are your sweet spot' : /Short/.test(best.label) ? 'Quick reads are where you shine' : 'Medium-length books suit you',
      stat: stars(best.avg),
      statLabel: `best: ${best.label}`,
      rankedBars: entries.map((e) => ({ label: e.label, count: `${e.avg.toFixed(1)}★ (${e.count})`, pct: (e.avg / 5) * 100 })),
      body: `Your average rating by book length. ${best.label} comes out on top at ${stars(best.avg)}.`,
    });
  }

  if (metrics.commitment && metrics.commitment.abandoned > 0) {
    const { finished, abandoned, stalled, finishRate, verdict } = metrics.commitment;
    add({
      id: 'commitment',
      kind: 'donut',
      flower: 'orchid',
      eyebrow: 'Reading commitment',
      headline: verdict,
      donut: {
        segments: [
          { label: 'Finished', value: finished },
          { label: 'Abandoned', value: abandoned },
          { label: 'In progress', value: stalled },
        ].filter((x) => x.value > 0),
        centerLabel: finishRate != null ? `${Math.round(finishRate * 100)}%` : '—',
      },
      body: `${finished} finished, ${abandoned} abandoned. ${verdict === 'The Commitment-Phobe' ? "You keep your options open, and plenty of books don't make it to the end." : 'When you start a book, you see it through.'}`,
    });
  }

  if (metrics.graveyard) {
    const { book, yearsWaiting } = metrics.graveyard;
    add({
      id: 'graveyard',
      kind: 'book',
      flower: 'cornflower',
      eyebrow: 'To-read graveyard',
      stat: yearsWaiting >= 1 ? `${yearsWaiting} yr${yearsWaiting === 1 ? '' : 's'}` : 'New',
      statLabel: 'the longest wait on your to-read shelf',
      headline: book.title,
      author: book.author,
      body: yearsWaiting >= 1 ? `You added it ${yearsWaiting} year${yearsWaiting === 1 ? '' : 's'} ago and it's still waiting. Maybe this is the year.` : 'Added recently and still waiting its turn.',
    });
  }

  if (metrics.backlogClear) {
    const { totalBooks, years, days } = metrics.backlogClear;
    add({
      id: 'backlogClear',
      kind: 'stat',
      flower: 'lily',
      eyebrow: 'Backlog clear time',
      headline: `${totalBooks} books waiting`,
      stat: years >= 1 ? `${years}y` : `${days}d`,
      statLabel: 'at your current pace',
      body:
        years >= 3
          ? `At your reading speed, clearing the whole to-read shelf would take about ${years} years, assuming you never add another book, which, let's be honest.`
          : `At your reading speed, you could clear your entire to-read shelf in about ${years < 1 ? `${days} days` : `${years} years`}. Not bad.`,
    });
  }

  slides.push({
    id: 'outro',
    kind: 'intro',
    flower: 'sunflower',
    eyebrow: scopeEyebrow,
    headline: year === 'all' ? 'That’s your shelf.' : `That’s your ${year}.`,
    body: 'Pick the cards you love most and save them to share.',
  });

  // Notability (0-1): how surprising a card is. Every card still shows in the
  // story and the grid; this only picks the highlights for the share card.
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const N = {
    sprint: () => clamp01(0.55 + (I.sprint?.n || 0) / 25),
    authorArc: () => clamp01(0.5 + Math.abs(I.authorArc?.rows?.[0]?.change || 0) / 5),
    shelfLag: () => clamp01(0.45 + ((I.shelfLag?.slowest.days || 0) / Math.max(1, I.shelfLag?.fastest.days || 1)) / 20),
    hypeGems: () => 0.7,
    adapted: () => clamp01(0.4 + (I.adapted?.pct || 0) / 100),
    authorCountries: () => clamp01(0.4 + (I.authorCountries?.countries || 0) / 20),
    authorGenerations: () => clamp01(0.4 + (I.authorGenerations?.span || 0) / 400),
    voices: () => 0.45,
    eraRating: () => 0.5,
    palateCleanser: () => clamp01(0.4 + (100 - (I.palateCleanser?.stickiness || 50)) / 200),
    seriesSlump: () => clamp01(0.45 + Math.abs((I.seriesSlump?.opener || 0) - (I.seriesSlump?.later || 0))),
    titleLength: () => clamp01(0.45 + (I.titleLength?.gap || 0) / 2),
    hangover: () => clamp01(0.5 + Math.abs(I.hangover?.diff || 0) / 2),
    momentum: () => 0.55,
    genreSeason: () => clamp01(0.4 + (I.genreSeason?.share || 0) / 2),
    paperVsPixels: () => clamp01(0.45 + (I.paperVsPixels?.gap || 0) / 2),
    reviewTemper: () => clamp01(0.45 + (I.reviewTemper?.ratio || 0) / 8),
    weekday: () => clamp01(0.3 + (I.weekday?.peakShare || 0) / 100),
    alphabet: () => 0.35,
    devotedFan: () => (metrics.devotedFan ? clamp01(metrics.devotedFan.count / 8) : 0),
    timeJump: () => (metrics.biggestTimeJump ? clamp01(0.5 + metrics.biggestTimeJump.gap / 100) : 0),
    bookends: () => (metrics.pageExtremes ? clamp01(metrics.pageExtremes.ratio / 15) : 0),
    seasonalVelocity: () => 0.35,
    gradeCurve: () => (metrics.gradeCurve ? clamp01(Math.abs(metrics.gradeCurve.pctFiveStar - 25) / 60) : 0),
    pageRatingRoi: () => 0.4,
    commitment: () => (metrics.commitment?.finishRate != null ? clamp01(Math.abs(metrics.commitment.finishRate - 0.5) * 2) : 0.3),
    graveyard: () => (metrics.graveyard ? clamp01(0.4 + metrics.graveyard.yearsWaiting / 10) : 0),
    backlogClear: () => (metrics.backlogClear ? clamp01(metrics.backlogClear.years / 10) : 0),
  };
  slides.forEach((s) => {
    if (s.id === 'intro' || s.id === 'outro') return;
    s.notability = N[s.id]?.() ?? 0.3;
  });

  // One line for the share card. It has to say what the number means, not just state it, so each
  // one sets the figure against something from the reader's own shelf. Cards without one use their headline.
  const pagesList = library.read.map((b) => b.pages).filter(Boolean);
  const avgPages = pagesList.length ? pagesList.reduce((n, p) => n + p, 0) / pagesList.length : 0;
  const x1 = (n) => (Math.round(n * 10) / 10).toString().replace(/\.0$/, '');
  const P = {
    bookends: () => {
      const { longest, shortest } = metrics.pageExtremes;
      const n = avgPages ? longest.pages / avgPages : 0;
      return n >= 1.5
        ? `${longest.pages.toLocaleString()} pages in one book, as long as ${x1(n)} of your average reads. Your shortest was ${shortest.pages}.`
        : `${longest.pages.toLocaleString()} pages at your longest, ${shortest.pages} at your shortest.`;
    },
    timeJump: () => {
      const { gap, from, to } = metrics.biggestTimeJump;
      return `Back to back, you went ${gap} years across the calendar: a ${from.originalPublicationYear} book, then a ${to.originalPublicationYear} one.`;
    },
    sprint: () => {
      const { n, days, pages } = I.sprint;
      return `${n} books and ${pages.toLocaleString()} pages in ${days} days. That is a book every ${x1(days / n)} days.`;
    },
    gradeCurve: () => {
      const { avg, pctFiveStar } = metrics.gradeCurve;
      return `${pctFiveStar}% of your books earned 5 stars, and your average rating is ${avg.toFixed(1)} out of 5.`;
    },
    devotedFan: () => {
      const { author, count, isTie } = metrics.devotedFan;
      if (isTie) return null;
      const pct = Math.round((count / Math.max(1, library.read.length)) * 100);
      return `${count} of your ${library.read.length} books are by ${author}. That is ${pct}% of everything you finished.`;
    },
    authorCountries: () => `Your authors come from ${I.authorCountries.countries} countries, most of them from ${I.authorCountries.rows[0].country}.`,
    authorGenerations: () => {
      const G = I.authorGenerations;
      return `${G.span} years separate your oldest author (born ${G.oldest.born}) from your youngest (born ${G.youngest.born}).`;
    },
    adapted: () => `${I.adapted.count} of your ${I.adapted.total} books have been made into a film or show.`,
    shelfLag: () => {
      const { fastest, slowest } = I.shelfLag;
      return `${fastest.label} gets read within ${fastest.days} days of landing on your shelf. ${slowest.label} waits ${slowest.days}.`;
    },
    hypeGems: () => {
      const H = I.hypeGems;
      return `${shortNum(H.top.n)} readers shelved your most popular book. Only ${shortNum(H.bottom.n)} shelved your most obscure.`;
    },
  };
  slides.forEach((s) => {
    try {
      s.punch = P[s.id]?.() || null;
    } catch {
      s.punch = null;
    }
  });

  return slides;
}

/**
 * Picks the `count` most notable content cards (excludes intro/outro) for
 * the shareable Year in Bloom summary card — the highlight reel, not the full deck.
 */
export function pickTopInsights(slides, count = 4) {
  const content = slides.filter((s) => s.id !== 'intro' && s.id !== 'outro');
  return [...content].sort((a, b) => (b.notability ?? 0) - (a.notability ?? 0)).slice(0, count);
}

/**
 * Lets someone choose exactly which cards surface in their
 * summary instead of relying on automatic notability-based selection.
 * Falls back to automatic selection if there's no custom selection, or if
 * every ID in it fails to resolve — which matters concretely, not just in
 * theory: if a metric is ever renamed or retired (TBR Declutter List
 * became Backlog Average Age, for instance), anyone who'd customized
 * their summary around the old card shouldn't end up with a broken or
 * empty one.
 */
export function resolveSummaryInsights(slides, customSelection, count = 4) {
  if (customSelection && customSelection.length) {
    const resolved = customSelection.map((id) => slides.find((s) => s.id === id)).filter(Boolean);
    if (resolved.length) return resolved;
  }
  return pickTopInsights(slides, count);
}

/**
 * The deck is a curated twelve, not everything we can compute. Cards are
 * ranked by how surprising and how personal they are; a card whose data
 * isn't there (no abandoned books, no vault, too few series) simply drops
 * out and the next one in line takes its place.
 */
export const MAX_CARDS = 12;
const PRIORITY = [
  'sprint', 'authorArc', 'adapted', 'hypeGems', 'shelfLag', 'hangover', 'palateCleanser', 'seriesSlump',
  'authorCountries', 'scrabblePower', 'devotedFan', 'timeJump', 'gradeCurve', 'genreSeason', 'reviewTemper',
  'momentum', 'paperVsPixels', 'backlogClear', 'wordiestBook', 'titleLength', 'authorGenerations',
  'voices', 'eraRating', 'bookends', 'weekday', 'alphabet', 'seasonalVelocity', 'pageRatingRoi', 'graveyard',
  'commitment', 'linguisticEra', 'partsOfSpeech', 'wordShape', 'vocabRhythm',
];

// The look of a card, as a set of tokens. A deck never uses the same token twice,
// so no two cards ever show the same kind of chart.
const NO_CHART = new Set(['intro', 'book', 'verdict']);
export function vizTokens(s) {
  const tokens = [];
  if (s.hero) tokens.push(s.hero.type);
  if (s.kind === 'stat') {
    if (!s.hero) tokens.push('bignum');
  } else if (!NO_CHART.has(s.kind)) tokens.push(s.kind);
  return tokens;
}

/**
 * Picks the cards that say the most about THIS library: each candidate is scored by
 * how strong its signal is (notability, computed from the person's own data) plus a
 * small editorial bonus, then chosen best-first, skipping any card whose chart would
 * repeat one already in the deck.
 */
export function trimSlides(slides, max = MAX_CARDS) {
  const intro = slides.find((s) => s.id === 'intro');
  const outro = slides.find((s) => s.id === 'outro');
  const rank = (s) => PRIORITY.indexOf(s.id);
  const score = (s) => (s.notability ?? 0.5) + ((PRIORITY.length - rank(s)) / PRIORITY.length) * 0.35;
  const candidates = slides.filter((s) => s.id !== 'intro' && s.id !== 'outro' && rank(s) !== -1).sort((a, b) => score(b) - score(a));
  const used = new Set();
  const kept = [];
  for (const s of candidates) {
    if (kept.length >= max) break;
    const tokens = vizTokens(s);
    if (tokens.some((k) => used.has(k))) continue;
    tokens.forEach((k) => used.add(k));
    kept.push(s);
  }
  // keep the deck in a steady order: the same editorial sequence every time
  kept.sort((a, b) => rank(a) - rank(b));
  return [intro, ...kept, outro].filter(Boolean);
}
