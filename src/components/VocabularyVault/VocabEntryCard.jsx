import { useState } from 'react';
import { Trash2, PencilLine } from 'lucide-react';

export default function VocabEntryCard({ entry, onDelete, onSaveDefinition, fresh = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const hasDefinition = !!entry.definition;
  const isOwn = entry.definitionSource === 'you';
  const sourceLabel = entry.sourceBooks?.length
    ? entry.sourceBooks.length === 1
      ? entry.sourceBooks[0].title
      : `${entry.sourceBooks[0].title} and ${entry.sourceBooks.length - 1} more`
    : 'Not from a tracked book';

  function startEditing() {
    setDraft(entry.definition || '');
    setEditing(true);
  }

  function save(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSaveDefinition(entry.id, text);
    setEditing(false);
  }

  return (
    <article className={`panel p-5 flex flex-col transition-shadow ${fresh ? 'ring-2 ring-moss/50' : ''}`}>
      <div className="card-title flex items-start justify-between gap-2">
        <h3 className="font-serif text-xl leading-tight break-words min-w-0">{entry.word}</h3>
        <button
          onClick={() => onDelete(entry.id)}
          className="shrink-0 -mt-1.5 -mr-1.5 p-2 rounded text-ink/50 hover:text-tomato"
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

      {editing ? (
        <form onSubmit={save} className="mt-2 mb-4 space-y-2">
          <label className="sr-only" htmlFor={`def-${entry.id}`}>
            Your definition of {entry.word}
          </label>
          <textarea
            id={`def-${entry.id}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            autoFocus
            placeholder="In your own words"
            className="field !text-[14px]"
          />
          <div className="flex gap-4 font-display text-[14px] font-semibold">
            <button type="submit" disabled={!draft.trim()} className="text-fern disabled:text-ink/35 underline underline-offset-4">
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className="text-ink/70 hover:text-ink underline underline-offset-4">
              Cancel
            </button>
          </div>
        </form>
      ) : hasDefinition ? (
        <div className="mt-2 mb-4">
          <p className="text-[14px] text-ink/90 leading-relaxed">{entry.definition}</p>
          {isOwn && (
            <button
              onClick={startEditing}
              className="mt-1.5 inline-flex items-center gap-1 font-display text-[12px] font-semibold text-moss hover:text-fern"
            >
              <PencilLine className="w-3.5 h-3.5" /> Your definition. Edit
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2 mb-4">
          <p className="text-[14px] text-ink/70 italic leading-relaxed">No dictionary entry found.</p>
          <button
            onClick={startEditing}
            className="mt-1.5 inline-flex items-center gap-1 font-display text-[13px] font-semibold text-moss hover:text-fern underline underline-offset-4"
          >
            <PencilLine className="w-3.5 h-3.5" /> Write your own
          </button>
        </div>
      )}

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
