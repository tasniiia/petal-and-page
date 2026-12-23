// Turns the reader's own numbers (metrics, insights, vocabulary vault) into the data the Story Cut cards draw.
// Everything here is counted from the uploaded export. A card is simply left out when its data is missing.
import { classifyAll, GENRE_BY_ID, loadFlowerChoices, authorKey } from '../../../lib/genres';
import { coverKey } from '../../../lib/covers';

const DAY = 86400000;
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const cleanTitle = (t) => String(t || '').replace(/\s*\(.*?\)\s*/g, '').split(':')[0].trim();
const lower = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

function sample(list, n) {
  if (list.length <= n) return list.slice();
  const out = [];
  for (let i = 0; i < n; i++) out.push(list[Math.floor((i * list.length) / n)]);
  return out;
}

export function buildStory({ library, metrics, insights: I = {}, slides = [], authors, vocab = {}, scope = 'all' }) {
  const read = library.read;
  const choices = loadFlowerChoices();
  const genreMap = classifyAll(read);
  const flowerOf = (genreId) => choices[genreId] || GENRE_BY_ID[genreId]?.flower || 'dahlia';
  const flowerOfBook = (b) => flowerOf(genreMap.get(b));
  const slide = (id) => slides.find((s) => s.id === id);

  const isAll = scope === 'all';
  const label = isAll ? 'All time' : String(scope);
  const D = { label, title: isAll ? 'Year in Bloom' : `Year in Bloom \u00b7 ${scope}` };

  // ---- headline numbers and the genre mix ----
  const avg = metrics.gradeCurve?.avg != null ? metrics.gradeCurve.avg.toFixed(1) : null;
  const pagesTotal = metrics.totalPages ? metrics.totalPages.toLocaleString('en-US') : null;
  const headStats = [[String(read.length), 'books']];
  if (pagesTotal) headStats.push([pagesTotal, 'pages']);
  if (avg) headStats.push([avg, 'average rating']);

  const sorted = read.filter((b) => b.dateRead).sort((a, b) => a.dateRead - b.dateRead);
  const bookFlowers = (sorted.length ? sorted : read).map(flowerOfBook);
  const counts = new Map();
  for (const g of genreMap.values()) if (g) counts.set(g, (counts.get(g) || 0) + 1);
  const topGenres = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([g, n]) => ({ flower: flowerOf(g), label: GENRE_BY_ID[g]?.label || g, count: n }));

  D.cold = {
    kicker: isAll ? 'Your reading life' : 'Your reading year',
    line1: isAll ? 'Your shelf,' : `${scope},`,
    line2: 'in bloom.',
    flowers: sample(bookFlowers, 24),
    stats: headStats,
  };

  // ---- the binge ----
  const sp = slide('sprint');
  if (sp && I.sprint) {
    const S = I.sprint;
    const maxPages = Math.max(...S.books.map((b) => b.pages || 0), 1);
    const dateFmt = (d, withYear) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) });
    D.binge = {
      n: S.n,
      days: S.days,
      from: dateFmt(S.from, false),
      to: dateFmt(S.to, S.from.getFullYear() !== S.to.getFullYear()),
      year: S.to.getFullYear(),
      // One flower per book entry, in the order you finished them; a taller stem is a longer book.
      plants: S.books.map((b, i) => ({ flower: flowerOf(S.genres[i]), pct: (b.pages || 0) / maxPages, vols: S.volumes?.[i] || 1 })),
      // Every book in the stretch, grouped by series, so the list adds up to the number up top.
      rows: S.groups.map((g) => ({
        flower: flowerOf(g.genre),
        label: (g.n > 1 || g.whole) && g.series && !/series$/i.test(g.label) ? `${g.label} Series` : cleanTitle(g.label),
        when: g.n > 1 ? `${g.n} books` : g.whole ? 'whole series' : dateFmt(g.from, false),
        multi: g.n > 1 || !!g.whole,
      })),
      pace: S.n && S.days ? Math.round((S.days / S.n) * 10) / 10 : null,
      pages: S.pages,
      perDay: S.perDay,
    };
  }

  // ---- shelf time ----
  const sl = slide('shelfLag');
  if (sl) D.shelf = { headline: sl.headline, rows: sl.rankedBars.slice(0, 5), body: sl.body };

  // ---- fastest finishes: days from adding a book to finishing it ----
  const quick = read
    .filter((b) => b.dateAdded && b.dateRead)
    .map((b) => ({ b, days: Math.round((b.dateRead - b.dateAdded) / DAY) }))
    .filter((x) => x.days >= 1 && x.days <= 365)
    .sort((x, y) => x.days - y.days || String(x.b.title).localeCompare(String(y.b.title)))
    .slice(0, 5);
  if (quick.length >= 3) {
    D.fastest = {
      headline: `${['', '', '', 'Three', 'Four', 'Five'][quick.length]} books you couldn\u2019t wait to read`,
      items: quick.map(({ b, days }) => ({ title: cleanTitle(b.title), author: b.author, days, flower: flowerOfBook(b), book: b, ck: coverKey(b) })),
      body: `Ranked by how soon you finished each one after adding it to your shelf. ${cleanTitle(quick[0].b.title)} took ${quick[0].days} ${quick[0].days === 1 ? 'day' : 'days'}.`,
    };
  }

  // ---- the devoted fan ----
  const df = metrics.devotedFan;
  const dfSlide = slide('devotedFan');
  if (df && dfSlide && df.count >= 3) {
    const author = df.isTie ? df.tiedAuthors[0] : df.author;
    const theirs = sorted.filter((b) => b.author === author);
    const list = (theirs.length ? theirs : read.filter((b) => b.author === author)).slice(0, 9);
    if (list.length >= 2) {
      const pageList = list.map((b) => b.pages).filter(Boolean);
      const median = pageList.length ? [...pageList].sort((a, b) => a - b)[Math.floor(pageList.length / 2)] : 320;
      const top = new Map();
      list.forEach((b) => {
        const g = genreMap.get(b);
        if (g) top.set(g, (top.get(g) || 0) + 1);
      });
      const topG = [...top.entries()].sort((a, b) => b[1] - a[1])[0];
      const five = list.filter((b) => b.myRating === 5).length;
      D.fan = {
        count: df.count,
        author: dfSlide.hero.name,
        runners: dfSlide.hero.runnersUp,
        flower: topG ? flowerOf(topG[0]) : 'sunflower',
        books: list.map((b) => ({ pages: b.pages || median, rating: b.myRating || 0 })),
        headline: dfSlide.headline,
        five,
        body: df.isTie
          ? dfSlide.body
          : `Nobody else on your shelf gets this much of your time.${five ? ` ${five === list.length ? 'All' : `${five} of the ${list.length}`} earned a full 5 out of 5.` : ''}`,
      };
    }
  }

  // ---- the time jump: biggest gap in publication year between two books read back to back ----
  const tj = metrics.biggestTimeJump;
  if (tj && tj.gap >= 10) {
    const side = (b) => ({ title: cleanTitle(b.title), author: b.author, year: b.originalPublicationYear, flower: flowerOfBook(b), book: b, ck: coverKey(b) });
    const gens = Math.round(tj.gap / 25);
    D.jump = {
      gap: tj.gap,
      from: side(tj.from),
      to: side(tj.to),
      headline: `A ${tj.gap}-year leap between two reads`,
      body: `You finished ${cleanTitle(tj.from.title)}, then went straight to ${cleanTitle(tj.to.title)}.${gens >= 2 ? ` That is about ${gens} generations of writers apart.` : ''}`,
    };
  }

  // ---- the bookends: your shortest and longest book ----
  const pe = metrics.pageExtremes;
  if (pe && pe.ratio >= 2) {
    const sideB = (b) => ({ title: cleanTitle(b.title), author: b.author, pages: b.pages, flower: flowerOfBook(b), book: b, ck: coverKey(b) });
    D.bookends = {
      ratio: pe.ratio,
      shortest: sideB(pe.shortest),
      longest: sideB(pe.longest),
      headline: `One book was ${pe.ratio}\u00d7 longer`,
      body: `${cleanTitle(pe.longest.title)} runs ${pe.longest.pages.toLocaleString()} pages. ${cleanTitle(pe.shortest.title)} is ${pe.shortest.pages.toLocaleString()}.`,
    };
  }

  // ---- page to screen ----
  const ad = slide('adapted');
  if (ad) {
    D.screen = {
      count: ad.hero.big,
      total: I.adapted.total,
      pct: ad.hero.pct,
      film: ad.screen.film,
      tv: ad.screen.tv,
      filmCount: ad.screen.filmCount,
      tvCount: ad.screen.tvCount,
      headline: ad.headline,
      body: ad.body,
    };
  }

  // ---- hype and hidden gems ----
  const hg = slide('hypeGems');
  if (hg) {
    D.hype = {
      headline: hg.headline,
      left: hg.hero.left,
      right: hg.hero.right,
      ratio: hg.hero.ratio,
      segments: hg.donut.segments,
      center: hg.donut.centerLabel,
      body: hg.body,
    };
  }

  // ---- countries ----
  const ac = slide('authorCountries');
  if (ac) {
    D.places = {
      countries: ac.hero.big,
      pins: ac.hero.pins,
      rows: (() => {
        const all = I.authorCountries?.rows || [];
        const max = all[0]?.n || 1;
        return all.length ? all.map((r) => ({ label: r.country, count: r.n, pct: Math.round((r.n / max) * 100) })) : ac.places.rows;
      })(),
      more: 0,
      headline: ac.headline,
      body: ac.body,
    };
  }

  // ---- who wrote your books (counted by author) ----
  if (authors?.size && I.voices) {
    const groups = {
      Women: { label: 'Women', color: '#D6477A', flowers: ['peony', 'rose', 'cherry', 'cosmos'], names: new Map() },
      Men: { label: 'Men', color: '#4A6FD0', flowers: ['cornflower', 'pansy', 'cornflower', 'pansy'], names: new Map() },
      Other: { label: 'Another gender', color: '#D9A514', flowers: ['daffodil', 'marigold'], names: new Map() },
    };
    const seen = new Map();
    read.forEach((b) => {
      const k = authorKey(b.author);
      if (!k) return;
      const g = authors.get(k)?.gender;
      if (!g) return;
      const key = /^female$/i.test(g) ? 'Women' : /^male$/i.test(g) ? 'Men' : 'Other';
      const e = seen.get(k) || { key, name: b.author, books: 0 };
      e.books += 1;
      seen.set(k, e);
    });
    seen.forEach((e) => groups[e.key].names.set(e.name, e.books));
    const known = seen.size;
    const totalAuthors = new Set(read.map((b) => authorKey(b.author)).filter(Boolean)).size;
    const list = Object.values(groups)
      .filter((g) => g.names.size)
      .map((g) => {
        const top = [...g.names.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
        return { label: g.label, color: g.color, flowers: g.flowers, n: g.names.size, pct: Math.round((g.names.size / known) * 100), top: { name: top[0], books: top[1] } };
      })
      .sort((a, b) => b.n - a.n);
    if (known >= 6 && list.length >= 2) {
      const t = list[0];
      D.voices = {
        groups: list,
        headline: t.pct > 50 ? `More than half your authors are ${lower(t.label)}` : `${t.label} are the biggest group on your shelf`,
        body: `From Wikidata${known < totalAuthors ? `, for ${known} of ${totalAuthors} authors` : ''}. One flower per author.`,
      };
    }
  }

  // ---- vocabulary: scrabble and era ----
  if (vocab.scrabble?.words?.length) D.scrabble = vocab.scrabble;
  if (vocab.era && vocab.eraRaw) {
    const r = vocab.eraRaw;
    const eraName = r.era === 'Modern-Era' ? 'modern-lit' : r.era === '20th-Century' ? 'twentieth-century' : r.era.replace('-Century', ' century').toLowerCase();
    const phrase = r.era === 'Modern-Era' ? 'in the 21st century' : r.era === '20th-Century' ? 'in the 20th century' : `in the ${r.era.replace('-', ' ').toLowerCase()}`;
    D.era = {
      decades: vocab.era.decades,
      before: vocab.era.before,
      since: vocab.era.since,
      headline: `A ${eraName} reader`,
      stat: `${r.pct}%`,
      statLabel: `of ${r.totalWithYear} traceable words came from books published ${phrase}`,
      body: `Every word in your vault is tied to the book you learned it from, so this isn\u2019t about the words\u2019 own age. ${r.dominantCount} of ${r.totalWithYear} traceable words came from books published ${phrase}.`,
    };
  }

  // ---- review temper ----
  if (I.reviewTemper) {
    const { lowWords, highWords, ratio, kind } = I.reviewTemper;
    const long = Math.max(lowWords, highWords);
    const short = Math.min(lowWords, highWords);
    D.review = {
      ratio,
      high: highWords,
      low: lowWords,
      unit: kind === 'grumble' ? 'longer when a book lets you down' : 'longer when you love it',
      headline: kind === 'grumble' ? `You write ${ratio}\u00d7 more when a book lets you down` : `You write ${ratio}\u00d7 more when a book wins you over`,
      body: `An average ${kind === 'grumble' ? 'disappointed' : 'glowing'} review runs ${long} words. The other kind: ${short}. Each line stands for about seven words.`,
    };
  }

  // ---- reader type: the day you finish most, plus loyalty ----
  const wd = I.weekday;
  if (wd) {
    const peak = wd.buckets.reduce((m, b) => (b.count > m.count ? b : m), wd.buckets[0]);
    const day = DAY_NAMES[peak.day];
    const weekend = peak.day === 0 || peak.day === 6;
    const name = weekend ? `The ${day} Devotee` : `The ${day} Finisher`;
    const tagline = weekend ? 'You save your best reading for the weekend.' : `You finish more books on ${day}s than any other day.`;
    const facts = [{ big: String(peak.count), text: `of ${wd.total} books finished on a ${day}` }];
    if (D.fan && !(metrics.devotedFan?.isTie)) {
      facts.push({
        big: String(D.fan.count),
        text: `books by ${D.fan.author}${D.fan.five ? `, ${D.fan.five} of them rated 5 out of 5` : ''}`,
      });
    }
    D.type = {
      name,
      tagline,
      day,
      hist: { buckets: wd.buckets.map((b) => ({ letter: b.label.charAt(0), count: b.count })) },
      facts,
    };
  }

  // ---- the summary poster ----
  const tiles = [];
  if (D.binge && I.sprint) {
    const S = I.sprint;
    tiles.push({ big: `${S.days} days`, text: S.seriesRun ? `to read ${S.seriesRun.n} ${S.seriesRun.label} books` : `to read ${S.n} books` });
  }
  if (D.places) tiles.push({ big: String(D.places.countries), text: `${D.places.countries === 1 ? 'country' : 'countries'} your authors are from` });
  // The reader-type banner already says which day you finish most, and the key list already ranks genres, so neither repeats as a tile.
  if (D.fan) tiles.push({ big: String(D.fan.count), text: `books by ${D.fan.author}` });
  if (D.screen) tiles.push({ big: `${D.screen.pct}%`, text: 'of your books have been adapted' });
  // Distinct fallbacks, so the poster always has three tiles that say three different things.
  const five = read.filter((b) => b.myRating === 5).length;
  if (five > 0) tiles.push({ big: String(five), text: `${five === 1 ? 'book' : 'books'} rated 5 out of 5` });
  const longest = read.reduce((m, b) => ((b.pages || 0) > (m?.pages || 0) ? b : m), null);
  if (longest?.pages) tiles.push({ big: longest.pages.toLocaleString(), text: `pages in ${cleanTitle(longest.title)}, your longest` });
  const bgs = ['#FBD0DF', '#CDE6F5', '#FFD9B8'];
  D.summary = {
    label,
    flowers: sample(bookFlowers, 16),
    key: topGenres,
    type: D.type ? { name: D.type.name, tagline: D.type.tagline } : null,
    stats: headStats,
    tiles: tiles.slice(0, 3).map((t, i) => ({ ...t, bg: bgs[i] })),
  };
  return D;
}
