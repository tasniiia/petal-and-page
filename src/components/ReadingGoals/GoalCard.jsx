import { useState } from 'react';
import { Flame, CheckCircle2, Trash2, Loader2, ChevronDown } from 'lucide-react';
import { goalTypeLabel, periodLabel } from '../../lib/goals';

export default function GoalCard({ goal, progress, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const isLoading = progress === undefined; // genre goals resolve async, everything else is instant
  const current = progress?.current ?? 0;
  const target = goal.target;
  const isComplete = progress != null && current >= target;
  const pct = progress != null ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const items = progress?.items;
  const hasItems = items && items.length > 0;

  // Derived from the tracked fields rather than free text, so the title
  // never overclaims what's actually being measured.
  const title = `${target} ${goalTypeLabel(goal.type)} ${periodLabel(goal.period)}`;

  return (
    <div className={`panel p-4 ${isComplete ? '!bg-fern text-card' : ''}`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <p className="font-display text-[15px] font-bold leading-snug capitalize min-w-0 break-words">{title}</p>
        <button
          onClick={() => onDelete(goal.id)}
          className={`shrink-0 -mt-1 -mr-1 p-1.5 rounded ${
            isComplete ? 'text-card/70 hover:text-card' : 'text-ink/40 hover:text-tomato'
          }`}
          aria-label={`Delete goal: ${title}`}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {isLoading ? (
        <p className="flex items-center gap-1.5 text-[13px] text-ink/55">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Counting…
        </p>
      ) : (
        <>
          <div className="flex items-baseline gap-1.5 mb-2">
            <span className="font-display text-3xl font-bold leading-none">{current}</span>
            <span className={`font-display text-sm font-semibold ${isComplete ? 'text-card/80' : 'text-ink/55'}`}>
              of {target}
            </span>
          </div>
          <div className={`h-2.5 rounded-full overflow-hidden mb-3 ${isComplete ? 'bg-card/30' : 'bg-line/70'}`}>
            <div
              className={`h-full rounded-full transition-all ${isComplete ? 'bg-card' : 'bg-moss'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 font-display text-[13px] font-semibold">
            {hasItems ? (
              <button
                onClick={() => setExpanded((e) => !e)}
                aria-expanded={expanded}
                className={`inline-flex items-center gap-1 ${isComplete ? 'text-card/85 hover:text-card' : 'text-moss hover:text-ink'}`}
              >
                {expanded ? 'Hide the list' : 'See what counted'}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
              </button>
            ) : (
              <span />
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {goal.streak > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-4 h-4 text-moss" /> {goal.streak} in a row
                </span>
              )}
              {isComplete && (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Done
                </span>
              )}
            </div>
          </div>

          {expanded && hasItems && (
            <ul
              className={`mt-3 pt-3 border-t space-y-1.5 max-h-48 overflow-y-auto ${
                isComplete ? 'border-card/30' : 'border-line'
              }`}
            >
              {items.map((item, i) => (
                <li key={i} className="text-[14px] leading-snug break-words">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
