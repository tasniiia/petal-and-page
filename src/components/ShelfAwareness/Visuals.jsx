import { useState } from 'react';
import { CountText } from './Heroes';
import Bloom from './Bloom';
import { Donut, Histogram, RankedBars, Plants, Transitions, Arcs, Alphabet, SpineRow } from '../ui/charts';

const TRACK = 'rgba(31, 58, 46,0.10)';

function Bar({ pct, color, h = 'h-2.5' }) {
  return (
    <div className={`${h} rounded-full overflow-hidden`} style={{ backgroundColor: TRACK }}>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

/** The big number on a card, when it has one. */
export function StatBlock({ slide, color, size = 'lg' }) {
  if (!slide.stat) return null;
  return (
    <div className="mb-3">
      <p
        className={`font-display font-bold leading-[1.05] tracking-tight break-words ${size === 'xl' ? 'text-[76px]' : size === 'lg' ? 'text-[44px]' : 'text-[34px]'}`}
        style={{ color }}
      >
        <CountText text={slide.stat} />
      </p>
      {slide.statLabel && <p className="font-display text-[14px] font-semibold text-ink/70 mt-1 leading-snug">{slide.statLabel}</p>}
    </div>
  );
}

/** The drawing that goes with a card: one switch for the story, the grid and the share card. */
export default function SlideChart({ slide, color, size = 'lg' }) {
  const lg = size === 'lg';
  switch (slide.kind) {
    case 'donut':
      return <Donut segments={slide.donut.segments} centerLabel={slide.donut.centerLabel} color={color} />;
    case 'histogram':
      return <Histogram buckets={slide.histogram} color={color} height={lg ? 96 : 70} flower={slide.bloomFlower} />;
    case 'rankedBars':
      return <RankedBars items={slide.rankedBars} color={color} />;
    case 'plants':
      return <Plants items={slide.plants.items} flower={slide.flower} color={color} compact={!lg} />;
    case 'transitions':
      return <Transitions rows={slide.transitions} color={color} />;
    case 'arcs':
      return <Arcs rows={slide.arcs} color={color} flower={slide.flower} />;
    case 'alphabet':
      return <Alphabet letters={slide.alphabet} color={color} />;
    case 'spines':
      return <SpineRow books={slide.spines} color={color} />;
    case 'chips':
      return (
        <div className="space-y-2.5">
          {slide.chips.map((sec) => (
            <div key={sec.heading}>
              <p className="font-display text-[12px] font-bold mb-1.5" style={{ color }}>{sec.heading}</p>
              <div className="flex flex-wrap gap-1">
                {sec.items.map((it) => (
                  <span key={it.label} className="rounded-full bg-tint px-2.5 py-[3px] text-[12.5px] leading-snug text-ink break-words max-w-full">
                    {it.label}
                    {it.count > 1 && <span className="font-display font-bold ml-1" style={{ color }}>{'\u00d7'}{it.count}</span>}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    case 'bars':
      return (
        <div className="space-y-3.5">
          {slide.bars.map((bar) => (
            <div key={bar.label}>
              <div className="flex justify-between items-baseline gap-3 text-[14px] leading-snug mb-1">
                <span className="font-medium break-words min-w-0">{bar.label}</span>
                <span className="font-display font-bold shrink-0">{bar.pct}%</span>
              </div>
              <Bar pct={bar.pct} color={color} />
            </div>
          ))}
        </div>
      );
    case 'pageBars':
      return (
        <div className="space-y-4">
          {slide.pageBars.map((b, i) => (
            <div key={i}>
              <div className="flex justify-between items-baseline mb-1 gap-3">
                <span className="font-display text-[14px] font-bold leading-snug break-words min-w-0">{b.title}</span>
                <span className="font-display text-[13px] font-bold shrink-0" style={{ color }}>{b.pages} pages</span>
              </div>
              <Bar pct={b.pct} color={color} h="h-3" />
            </div>
          ))}
        </div>
      );
    case 'timeline':
      return (
        <div className="space-y-1.5">
          <div className="rounded-xl bg-tint/60 border-0 px-3.5 py-2.5">
            <p className="font-display text-[13px] font-bold" style={{ color }}>{slide.timeline.fromYear}</p>
            <p className="font-display text-[15px] font-bold leading-snug break-words">{slide.timeline.fromTitle}</p>
          </div>
          <div className="text-center text-ink/45 text-lg leading-none" aria-hidden="true">{'↓'}</div>
          <div className="rounded-xl bg-tint/60 border-0 px-3.5 py-2.5">
            <p className="font-display text-[13px] font-bold" style={{ color }}>{slide.timeline.toYear}</p>
            <p className="font-display text-[15px] font-bold leading-snug break-words">{slide.timeline.toTitle}</p>
          </div>
        </div>
      );
    case 'places':
      return <PlaceBars places={slide.places} color={color} />;
    case 'runList':
      return <RunList run={slide.runList} color={color} />;
    case 'screen':
      return <ScreenList screen={slide.screen} color={color} />;
    case 'bookList':
      return (
        <ul className="space-y-1.5">
          {slide.bookList.map((b, i) => !b.author && !b.sublabel ? (
            <li key={i} className="font-display text-[12px] font-bold text-ink/60 pt-1.5">{b.title}</li>
          ) : (
            <li key={i} className="rounded-xl bg-tint/60 px-3 py-2 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-[14px] font-bold leading-snug break-words">{b.title}</p>
                <p className="text-[13px] text-ink/65 leading-snug break-words">{b.author}</p>
              </div>
              <span className="font-display text-[13px] font-bold shrink-0 text-right max-w-[40%] leading-snug" style={{ color }}>{b.sublabel}</span>
            </li>
          ))}
        </ul>
      );
    default:
      return null;
  }
}


/** Authors' countries as quiet ranked rows: name, a soft bar, and a count. */
function PlaceBars({ places, color }) {
  return (
    <div className="space-y-2.5">
      {places.rows.map((r, i) => (
        <div key={r.label} className="pp-rise" style={{ animationDelay: `${i * 90}ms` }}>
          <div className="flex items-baseline justify-between gap-3 mb-1">
            <span className="font-display text-[14px] font-bold leading-snug break-words min-w-0">{r.label}</span>
            <span className="font-display text-[14px] font-bold shrink-0" style={{ color }}>{r.count}</span>
          </div>
          <Bar pct={Math.max(6, r.pct)} color={color} h="h-1.5" />
        </div>
      ))}
      {places.more > 0 && <p className="text-[12.5px] text-ink/60 pt-0.5">and {places.more} more {places.more === 1 ? 'country' : 'countries'}</p>}
    </div>
  );
}

/** The binge, in reading order: a series counts once, with how many of it you read. */
function RunList({ run, color }) {
  return (
    <ul className="space-y-1.5">
      {run.rows.map((r) => (
        <li key={r.label} className="flex items-center gap-2.5 rounded-xl bg-tint/60 px-3 py-2">
          <Bloom id={r.flower} head size={24} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[14px] font-bold leading-snug break-words">{r.series && r.count > 1 ? `${r.label} series` : r.label}</p>
          </div>
          {r.count > 1 ? (
            <span className="font-display text-[13px] font-bold shrink-0" style={{ color }}>{r.count} books</span>
          ) : (
            <span className="text-[12px] text-ink/55 shrink-0">{r.when}</span>
          )}
        </li>
      ))}
      {run.more > 0 && <li className="text-[12.5px] text-ink/60 pl-1">and {run.more} more</li>}
    </ul>
  );
}

/** Film or TV: a small switch, then the titles as a quiet list with the year they came out. */
function ScreenList({ screen, color }) {
  const [tab, setTab] = useState(screen.filmCount >= screen.tvCount || !screen.tv.length ? 'film' : 'tv');
  const tabs = [
    { id: 'film', label: 'Film', n: screen.filmCount, items: screen.film },
    { id: 'tv', label: 'TV', n: screen.tvCount, items: screen.tv },
  ].filter((t) => t.items.length);
  const cur = tabs.find((t) => t.id === tab) || tabs[0];
  const shown = [...cur.items].sort((a, b) => b.count - a.count || a.year - b.year).slice(0, 7);
  return (
    <div>
      {tabs.length > 1 && (
        <div className="relative z-20 inline-flex rounded-full bg-tint p-0.5 mb-2.5" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={cur.id === t.id}
              onClick={() => setTab(t.id)}
              className={`font-display text-[13px] font-bold rounded-full px-3.5 py-1 transition-colors ${cur.id === t.id ? 'bg-surface shadow-sm' : 'text-ink/60'}`}
              style={cur.id === t.id ? { color } : undefined}
            >
              {t.label} <span className="font-semibold opacity-70">{t.n}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="divide-y divide-line">
        {shown.map((it) => (
          <li key={it.label} className="flex items-baseline justify-between gap-3 py-1.5">
            <span className="font-display text-[14px] font-bold leading-snug break-words min-w-0">
              {it.label}
              {it.count > 1 && <span className="ml-1.5 text-[12.5px]" style={{ color }}>{'\u00d7'}{it.count}</span>}
            </span>
            <span className="text-[12px] text-ink/55 shrink-0 tabular-nums">{it.year}</span>
          </li>
        ))}
      </ul>
      {cur.items.length > shown.length && <p className="text-[12.5px] text-ink/60 pt-1.5">and {cur.items.length - shown.length} more</p>}
    </div>
  );
}
