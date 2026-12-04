import { CountText } from './Heroes';
import { Donut, Histogram, RankedBars, Plants, Transitions, Arcs, Alphabet, SpineRow } from '../ui/charts';

const TRACK = 'rgba(35,64,58,0.10)';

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
                  <span key={it.label} className="rounded-full bg-mint px-2.5 py-[3px] text-[12.5px] leading-snug text-ink break-words max-w-full">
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
          <div className="rounded-xl bg-mint/60 border-0 px-3.5 py-2.5">
            <p className="font-display text-[13px] font-bold" style={{ color }}>{slide.timeline.fromYear}</p>
            <p className="font-display text-[15px] font-bold leading-snug break-words">{slide.timeline.fromTitle}</p>
          </div>
          <div className="text-center text-ink/45 text-lg leading-none" aria-hidden="true">{'↓'}</div>
          <div className="rounded-xl bg-mint/60 border-0 px-3.5 py-2.5">
            <p className="font-display text-[13px] font-bold" style={{ color }}>{slide.timeline.toYear}</p>
            <p className="font-display text-[15px] font-bold leading-snug break-words">{slide.timeline.toTitle}</p>
          </div>
        </div>
      );
    case 'stamps':
      return (
        <ul className="grid grid-cols-3 gap-2 py-1">
          {slide.stamps.map((s, i) => (
            <li
              key={s.label}
              className="pp-rise relative rounded-md border-2 border-dashed border-moss/70 bg-white px-2.5 py-2 min-w-0"
              style={{ transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)`, animationDelay: `${i * 110}ms` }}
            >
              <p className="font-display text-[18px] font-bold leading-none" style={{ color }}>{s.count}</p>
              <p className="font-display text-[13px] font-bold leading-snug mt-1 break-words">{s.label}</p>
            </li>
          ))}
        </ul>
      );
    case 'bookList':
      return (
        <ul className="space-y-1.5">
          {slide.bookList.map((b, i) => !b.author && !b.sublabel ? (
            <li key={i} className="font-display text-[12px] font-bold text-ink/60 pt-1.5">{b.title}</li>
          ) : (
            <li key={i} className="rounded-xl bg-mint/60 px-3 py-2 flex items-start justify-between gap-3">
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
