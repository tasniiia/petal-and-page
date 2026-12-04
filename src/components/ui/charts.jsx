// Small, dependency-free chart primitives. Used on both the mobile story
// slides and the desktop flip cards.
//
// Rules these follow: labels wrap instead of truncating (nothing is ever
// cut off), no text below 12px, and bars are shaped like book spines.

// Slides refer to colours by legacy names ('stamp', 'ledger', 'gold');
// they map onto the current spine palette here.
const PALETTE = {
  stamp: '#3F7D58',
  ledger: '#2F6247',
  gold: '#6E52B8',
  cobalt: '#3F7D58',
  pine: '#2F6247',
  marigold: '#E0961A',
  pink: '#C73A2A',
  navy: '#3F7D58',
  ink: '#23403A',
  line: '#D3DED7',
};

function resolveColor(c) {
  return PALETTE[c] || c;
}

/**
 * Ring/donut chart for 2-4 category breakdowns (e.g. finished vs. abandoned,
 * series vs. standalone). `segments`: [{ label, value, color }]
 */
export function Donut({ segments, size = 96, strokeWidth = 16, centerLabel }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let acc = 0;

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-hidden="true">
        {/* Rotate only the ring itself so the first segment starts at 12
            o'clock; the centre label is a sibling and never rotates. */}
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={PALETTE.line}
            strokeWidth={strokeWidth}
            opacity="0.5"
          />
          {segments.map((seg, i) => {
            const pct = seg.value / total;
            const dash = Math.max(pct * circumference, seg.value > 0 ? 1 : 0);
            const el = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={resolveColor(seg.color)}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-acc}
                strokeLinecap="butt"
              />
            );
            acc += dash;
            return el;
          })}
        </g>
        {centerLabel && (
          <text
            x={size / 2}
            y={size / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={Math.round(size * 0.19)}
            fontWeight="700"
            fontFamily="Albert Sans, system-ui, sans-serif"
            fill={PALETTE.ink}
          >
            {centerLabel}
          </text>
        )}
      </svg>
      <ul className="space-y-1.5 min-w-0 flex-1">
        {segments.map((seg, i) => (
          <li key={i} className="flex items-start gap-2 text-[13px] leading-snug text-ink/80">
            <span
              className="w-3 h-3 rounded-sm shrink-0 mt-[3px]"
              style={{ backgroundColor: resolveColor(seg.color) }}
            />
            <span className="min-w-0 break-words">
              {seg.label}: <span className="font-display font-bold text-ink">{seg.value}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Vertical bars shaped like spines standing on a shelf.
 * `buckets`: [{ label, count }]
 */
export function Histogram({ buckets, height = 80, color = 'stamp', showCounts }) {
  const max = Math.max(...buckets.map((b) => b.count), 1);
  // Count labels only fit while columns are wide enough; past ~8 bars the
  // axis labels and body copy carry the numbers instead.
  const shouldShowCounts = showCounts ?? buckets.length <= 8;
  const topPad = shouldShowCounts ? 18 : 6;
  // Dense charts (e.g. 12 months) show a single letter or two characters per
  // column, so labels are shortened to fit rather than clipped.
  const dense = buckets.length > 8;

  return (
    <div>
      <div className="flex items-end gap-1" style={{ height: topPad + height }}>
        {buckets.map((b) => (
          <div key={b.label} className="flex-1 flex flex-col items-center justify-end min-w-0">
            {shouldShowCounts && (
              <span
                className="text-xs font-display font-semibold text-ink/60 leading-none mb-1 flex items-end justify-center"
                style={{ height: topPad }}
              >
                {b.count || ''}
              </span>
            )}
            <div
              className="w-full rounded-spine"
              style={{
                height: `${Math.max((b.count / max) * height, b.count > 0 ? 8 : 3)}px`,
                backgroundColor: resolveColor(color),
                opacity: b.count > 0 ? 1 : 0.2,
              }}
            />
          </div>
        ))}
      </div>
      {/* The shelf itself */}
      <div className="h-[3px] bg-soil rounded-full" />
      <div className="flex gap-1 mt-1.5">
        {buckets.map((b) => (
          <span
            key={b.label}
            className="flex-1 text-center text-xs font-display font-medium text-ink/60 min-w-0 leading-tight"
          >
            {dense ? String(b.label).slice(0, 1) : b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Horizontal ranked bar list (e.g. top authors). `items`: [{ label, count, pct }]
 * Long labels wrap onto a second line.
 */
export function RankedBars({ items, color = 'stamp' }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex justify-between items-baseline gap-3 text-[14px] leading-snug mb-1">
            <span className="min-w-0 break-words font-medium text-ink">{item.label}</span>
            <span className="font-display font-bold text-ink shrink-0">{item.count}</span>
          </div>
          <div className="h-2.5 bg-line/70 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${item.pct}%`, backgroundColor: resolveColor(color) }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
