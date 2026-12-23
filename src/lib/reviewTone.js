// Did they like it? The star rating is the reader's own verdict, so it leads. Their words settle the cases stars leave
// open: 3 and 4 star books, and reviews with no rating at all. Runs in the browser; reviews never leave the device.

const GOOD = new Set(
  'love loved loving loves adore adored adores adorable amazing amazingly awesome beautiful beautifully best brilliant brilliantly captivating charming compelling delightful enchanting engaging engrossing enjoy enjoyed enjoyable enthralling excellent exceptional exquisite extraordinary fabulous fantastic fave favorite favorites favourite favourites flawless fun funny glorious good gorgeous great gripping heartwarming hilarious hooked immersive impressive incredible incredibly lovely magical magnificent marvelous marvellous masterful masterpiece memorable moving obsessed outstanding perfect perfection perfectly phenomenal recommend recommended remarkable riveting satisfying spectacular splendid stellar stunning sublime superb terrific thrilling unforgettable unputdownable wonderful wonderfully wow yay'.split(' ')
);
const BAD = new Set(
  'annoyed annoying atrocious awful bad bland bleh blah bored boring cliche cliched clunky confusing contrived cringe cringey cringy disappointed disappointing disappointment disappointingly disliked dislike dnf dragged drags dreadful dry dull excruciating flat forced forgettable frustrated frustrating garbage hate hated horrible insufferable irritating lackluster lame mediocre meh mess messy nope overhyped overrated pointless poor poorly predictable pretentious repetitive ridiculous rushed skip skimmed slog slow stale stupid tedious terrible tiresome tolerable trash ugh underdeveloped underwhelmed underwhelming uneven unfinished unfortunately uninteresting unlikable unlikeable unreadable waste wasted weak worse worst yawn yikes'.split(' ')
);
const NOT = /^(not|no|never|hardly|barely|without|wasnt|isnt|arent|werent|didnt|dont|doesnt|couldnt|cant|cannot|wouldnt|aint)$/;
// Phrases that say the opposite of what their words do one at a time.
const PHRASES = [
  [/\b(could ?n[o']?t|can ?n?[o']?t|could not|can not) (put (it|this) down|stop (reading|thinking|talking)|get enough|recommend (it|this) enough|wait)/g, ' amazing '],
  [/\b(did ?n[o']?t|did not|could ?n[o']?t|could not) finish\b/g, ' dnf '],
  [/\bnot for me\b|\bgave up\b/g, ' meh '],
];

const bare = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

/** Positive when the words are warm, negative when they aren't, 0 when they don't say. */
export function wordTone(text) {
  let t = String(text || '').replace(/<[^>]*>/g, ' ').replace(/\u2019/g, "'").toLowerCase();
  PHRASES.forEach(([re, to]) => { t = t.replace(re, to); });
  const ws = t.split(/\s+/).map(bare).filter(Boolean);
  let n = 0;
  ws.forEach((w, i) => {
    const v = GOOD.has(w) ? 1 : BAD.has(w) ? -1 : 0;
    if (v) n += ws.slice(Math.max(0, i - 3), i).some((x) => NOT.test(x)) ? -v : v;
  });
  return n;
}

/** 'love', 'low', or null when neither the stars nor the words settle it. */
export function reviewTone(rating, text) {
  if (rating === 5) return 'love';
  if (rating === 1 || rating === 2) return 'low';
  const w = wordTone(text);
  if (rating === 3) return w > 0 ? null : 'low';
  if (rating === 4) return w > 0 ? 'love' : null;
  return w > 0 ? 'love' : w < 0 ? 'low' : null;
}

/** The one word that best shows how a review feels, or its first word when none stands out. */
export function tellingWord(words, tone) {
  const set = tone === 'love' ? GOOD : BAD;
  // "Not bad", "never boring": keep the pair together, since either half alone would say the wrong thing.
  const other = tone === 'love' ? BAD : GOOD;
  const k = words.findIndex((w, i) => i && other.has(bare(w)) && NOT.test(bare(words[i - 1])));
  const hit = words.find((w, i) => set.has(bare(w)) && !words.slice(Math.max(0, i - 3), i).some((x) => NOT.test(bare(x))));
  return (hit || (k > 0 ? `${words[k - 1]} ${words[k]}` : words[0])).replace(/^["'(\u201c]+|[,;:"')\u201d]+$/g, '') || words[0];
}
