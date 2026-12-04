import { useMemo, useState } from 'react';
import { ExternalLink, BookOpen, Clock, ShoppingCart, Library } from 'lucide-react';
import { coverUrlForBook } from '../../lib/bookMetadata';
import { amazonSearchUrl, worldCatUrl, isAffiliateConfigured } from '../../lib/affiliateLinks';

export default function MatchCard({ match, rank }) {
  // Try Open Library's ISBN-guess cover first, then fall back to Google
  // Books' thumbnail (already fetched alongside genre data during Deep
  // Match, so this costs nothing extra) — Open Library's cover coverage is
  // patchy even when it has full catalog data for a book, so this fallback
  // meaningfully improves how often a real cover actually shows up.
  const sources = useMemo(
    () => [coverUrlForBook(match), match.coverUrl].filter(Boolean),
    [match]
  );
  const [sourceIdx, setSourceIdx] = useState(0);
  const currentSrc = sources[sourceIdx];

  return (
    <article className="spined spine-home panel p-5 pt-7">
      <div className="flex items-start gap-4">
        {/* Cover art loads asynchronously and never blocks the card;
            falls back to a placeholder once every source has failed. */}
        <div className="w-16 h-24 shrink-0 rounded-md bg-line overflow-hidden flex items-center justify-center">
          {currentSrc ? (
            <img
              src={currentSrc}
              alt=""
              loading="lazy"
              onError={() => setSourceIdx((i) => i + 1)}
              className="w-full h-full object-cover"
            />
          ) : (
            <BookOpen className="w-5 h-5 text-ink/30" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 mb-1">
            <span className="font-display text-sm font-bold bg-moss text-card rounded-full w-6 h-6 inline-flex items-center justify-center shrink-0 mt-0.5">
              {rank}
            </span>
            <h3 className="font-serif text-base leading-snug break-words min-w-0">{match.title}</h3>
          </div>
          <p className="text-[15px] text-ink/70 leading-snug break-words">{match.author}</p>

          {(match.pages || match.estimatedDays) && (
            <p className="flex items-start gap-1.5 mt-2 text-[13px] text-ink/60 leading-snug">
              <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {match.pages ? `${match.pages} pages` : ''}
                {match.pages && match.estimatedDays ? ', ' : ''}
                {match.estimatedDays ? `about ${match.estimatedDays} days at your pace` : ''}
              </span>
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 text-[15px] text-ink/90 leading-relaxed">{match.why}</p>

      <div className="mt-4 pt-4 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-2.5 font-display text-[13px] font-semibold">
        {match.buyInfo && (
          <a
            href={match.buyInfo.buyLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 bg-ink text-card rounded-sm px-3 py-2 hover:bg-poppy transition-colors"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {match.buyInfo.price != null
              ? `${match.buyInfo.currency === 'USD' ? '$' : ''}${match.buyInfo.price} on Google Play`
              : 'Buy on Google Play'}
          </a>
        )}
        <a
          href={match.goodreadsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-moss underline underline-offset-4 decoration-2 decoration-moss/30 hover:decoration-moss"
        >
          Goodreads <ExternalLink className="w-3 h-3" />
        </a>
        <a
          href={worldCatUrl(match)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-ink/75 underline underline-offset-4 decoration-2 decoration-line hover:decoration-ink"
        >
          <Library className="w-3.5 h-3.5" /> Borrow it
        </a>
        <a
          href={amazonSearchUrl(match)}
          target="_blank"
          rel="noreferrer"
          className="text-ink/75 underline underline-offset-4 decoration-2 decoration-line hover:decoration-ink"
        >
          Amazon
        </a>
      </div>
      {isAffiliateConfigured() && (
        <p className="text-xs text-ink/55 mt-3 leading-relaxed">
          Amazon purchases made via this link may earn Petal & Page a commission at no extra cost to you.
        </p>
      )}
    </article>
  );
}
