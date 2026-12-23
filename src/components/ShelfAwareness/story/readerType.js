// The reader type: whichever habit stands out most against a typical reader, using only this reader's own books.
// Every score is "how far past typical", so different habits can be compared. Nothing past typical, or too few
// books to tell, is a Slow Bloomer. No type is a telling-off.

const DAY = 86400000;
export const TYPES = {
  secret: { name: 'The Secret Gardener', tagline: 'You know where all the best books are hiding.', bg: '#CDE6F5' },
  prickly: { name: 'The Prickly Critic', tagline: 'Your 3 out of 5 is someone else\u2019s love letter.', bg: '#FBD0DF' },
  worm: { name: 'The Insatiable Bookworm', tagline: '\u201cOne more chapter\u201d has never once meant one.', bg: '#CFEBE3' },
  soul: { name: 'The Old Soul', tagline: 'Your favorite new author wrote with a quill.', bg: '#E4DBF5' },
  ever: { name: 'The Evergreen', tagline: 'Rain or shine, you\u2019ve always got a book going.', bg: '#FFD9B8' },
  rabbit: { name: 'The Rabbit Holer', tagline: 'Book one was only the entrance.', bg: '#CFEBE3' },
  forager: { name: 'The Wild Forager', tagline: 'A little of everything, and room for more.', bg: '#FFD9B8' },
  early: { name: 'The Early Bird', tagline: 'Fresh off the press and straight into your hands.', bg: '#CDE6F5' },
  slow: { name: 'The Slow Bloomer', tagline: 'Good things take time. So do good chapters.', bg: '#FFC9BD' },
};
const MIN = 8; // fewer books than this can't show a habit

/** @returns {{id, name, tagline, bg, why: {big, text}}} */
export function readerType({ read, hype, yearOf, inSeries = () => false, genreOf = () => null, now = new Date() }) {
  const found = [];
  const add = (id, score, big, text) => { found.push({ id, score: Math.min(score, 3), why: { big: String(big), text } }); };
  const n = read.length;

  if (n >= MIN) {
    // Little-known books: usually about one in six.
    if (hype?.n >= 12) add('secret', (hype.gems / 100 - 0.28) / 0.14, `${hype.gems}%`, 'of your books are ones few people have read');

    // Hard to please: Goodreads readers tend to average close to 4.
    const rated = read.map((b) => b.myRating).filter((r) => r > 0);
    if (rated.length >= MIN) {
      const avg = rated.reduce((s, r) => s + r, 0) / rated.length;
      const fives = rated.filter((r) => r === 5).length;
      if (fives / rated.length <= 0.2) add('prickly', (3.6 - avg) / 0.25, fives, `of ${rated.length} books you rated earned a full 5 out of 5`);
    }

    // Older books: published more than 50 years ago.
    const years = read.map(yearOf).filter((y) => Number.isFinite(y) && y <= now.getFullYear());
    if (years.length >= MIN) {
      const old = years.filter((y) => now.getFullYear() - y > 50).length;
      add('soul', (old / years.length - 0.3) / 0.15, old, `of your ${years.length} books are more than 50 years old`);
    }

    // Series: a typical shelf is about a third series books.
    const inS = read.filter(inSeries).length;
    add('rabbit', (inS / n - 0.5) / 0.15, inS, `of your ${n} books belong to a series`);

    // Range: how many genres get a real share, so one stray book in a genre doesn't count for much.
    const tally = {};
    read.forEach((b) => { const g = genreOf(b); if (g) tally[g] = (tally[g] || 0) + 1; });
    const counts = Object.values(tally);
    const known = counts.reduce((a, c) => a + c, 0);
    if (known >= 12) add('forager', (1 / counts.reduce((a, c) => a + (c / known) ** 2, 0) - 6) / 1.2, counts.length, `different genres across ${known} books`);

    // New books: read the same year they first came out.
    const dated = read.filter((b) => b.dateRead && Number.isFinite(b.originalPublicationYear));
    if (dated.length >= MIN) {
      const fresh = dated.filter((b) => new Date(b.dateRead).getFullYear() <= b.originalPublicationYear).length;
      add('early', (fresh / dated.length - 0.25) / 0.12, fresh, `of ${dated.length} books read the same year they came out`);
    }

    // Pace and steadiness come from finish dates. Several books on one day is often a bulk import, so a day counts once.
    const days = [...new Set(read.filter((b) => b.dateRead).map((b) => new Date(b.dateRead).setHours(0, 0, 0, 0)))].sort((a, b) => a - b);
    if (days.length >= MIN) {
      const span = Math.round((days[days.length - 1] - days[0]) / DAY);
      const every = span / (days.length - 1);
      if (span >= 28) {
        const d = Math.max(1, Math.round(every));
        add('worm', (9 - every) / 2.5, d, `${d === 1 ? 'day' : 'days'} between one finished book and the next, on average`);
      }

      const at = (t) => new Date(t).getFullYear() * 12 + new Date(t).getMonth();
      const months = at(days[days.length - 1]) - at(days[0]) + 1;
      const active = new Set(days.map(at)).size;
      // A steady month is easier to come by than a fast week, so this one tops out lower.
      if (months >= 6) add('ever', Math.min(1.5, (active / months - 0.75) / 0.12), active, active === months ? 'months in a row with a book finished' : `of ${months} months had a book finished in them`);
    }
  }

  found.sort((a, b) => b.score - a.score);
  // With plenty of books, a habit that's only nearly past typical still says more than none. Being picky has to be earned.
  const clear = found.find((f) => f.score > 0) || (n >= 20 && found.find((f) => f.score > -0.6 && f.id !== 'prickly'));
  const top = clear || { id: 'slow', why: n === 1 ? { big: '1', text: 'book, given all the time it deserved' } : { big: String(n), text: 'books, each one read at its own pace' } };
  return { id: top.id, ...TYPES[top.id], why: top.why };
}
