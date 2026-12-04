import { Trash2 } from 'lucide-react';

export default function VocabEntryCard({ entry, onDelete }) {
  const hasDefinition = !!entry.definition;
  const sourceLabel = entry.sourceBooks?.length
    ? entry.sourceBooks.length === 1
      ? entry.sourceBooks[0].title
      : `${entry.sourceBooks[0].title} and ${entry.sourceBooks.length - 1} more`
    : 'Not from a tracked book';

  return (
    <article className="panel p-5 pt-5 flex flex-col">
      {/* Catalog heading: the word typed on the top line, red rule beneath */}
      <div className="card-title flex items-start justify-between gap-2">
        <h3 className="font-serif text-xl leading-tight break-words min-w-0">{entry.word}</h3>
        <button
          onClick={() => onDelete(entry.id)}
          className="shrink-0 -mt-1 -mr-1 p-1.5 rounded text-ink/50 hover:text-tomato"
          aria-label={`Delete ${entry.word}`}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      {(entry.phonetic || entry.partOfSpeech) && (
        <p className="text-[13px] text-ink/70 italic mt-2 leading-snug">
          {[entry.phonetic, entry.partOfSpeech].filter(Boolean).join('  ')}
        </p>
      )}

      {hasDefinition ? (
        <p className="text-[14px] text-ink/90 leading-relaxed mt-2 mb-4">{entry.definition}</p>
      ) : (
        <p className="text-[14px] text-ink/70 italic leading-relaxed mt-2 mb-4">
          Not in the dictionary. This one might be worth defining yourself.
        </p>
      )}

      {/* The pocket slip: where it was borrowed from, and the date stamped */}
      <div className="mt-auto pt-2 border-t border-ink/40 text-[13px] leading-snug flex items-end justify-between gap-3">
        <p className="font-bold break-words min-w-0">{sourceLabel}</p>
        <span className="stamped text-moss text-[12px] shrink-0">
          {new Date(entry.sourceBooks?.[0]?.inheritedReadDate || entry.dateLearned).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      </div>
    </article>
  );
}
