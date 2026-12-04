import TabHeader from '../ui/TabHeader';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Plus, Download, Layers, Search } from 'lucide-react';
import Button from '../ui/Button';
import BookAutocomplete from './BookAutocomplete';
import VocabEntryCard from './VocabEntryCard';
import FlashcardMode from './FlashcardMode';
import { addVocabEntry, updateVocabEntry, getAllVocabEntries, deleteVocabEntry } from '../../lib/vocabularyDb';
import {
  fetchWordDefinition,
  buildVocabEntry,
  normalizeEntry,
  findDuplicateEntry,
  addSourceBookToEntry,
  exportVocabularyToJson,
  exportVocabularyToCsv,
  downloadTextFile,
  sortVocabEntries,
  filterVocabEntries,
} from '../../lib/vocabulary';

export default function VocabularyVault({ library }) {
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [word, setWord] = useState('');
  const [flashcardsOpen, setFlashcardsOpen] = useState(false);
  const [sourceBook, setSourceBook] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('recent');
  const [missingDefinitionOnly, setMissingDefinitionOnly] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [query, setQuery] = useState('');
  const [freshId, setFreshId] = useState(null);
  const [undo, setUndo] = useState(null); // { entry } just deleted, restorable for a few seconds
  const wordInput = useRef(null);
  const undoTimer = useRef(null);

  useEffect(() => {
    let cancelled = false;
    getAllVocabEntries()
      .then((loaded) => {
        if (cancelled) return;
        setEntries(loaded.map(normalizeEntry));
      })
      .catch((err) => {
        console.warn('[Petal & Page] Could not load vocabulary entries:', err.message || err);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const displayedEntries = useMemo(
    () => sortVocabEntries(filterVocabEntries(entries, { missingDefinitionOnly, query }), sortBy),
    [entries, sortBy, missingDefinitionOnly, query]
  );

  async function handleAdd(e) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setFreshId(null);
    const trimmed = word.trim();
    if (!trimmed) {
      setError('Type a word first, then add it.');
      return;
    }

    const duplicate = findDuplicateEntry(entries, trimmed);
    if (duplicate) {
      // Same word already logged — even from a different book, this
      // should extend the existing card rather than create a second one
      // for the same word.
      const alreadyHasThisBook = sourceBook?.id
        ? duplicate.sourceBooks.some((b) => b.title === sourceBook.title && b.author === sourceBook.author)
        : true; // untracked selections never add anything, so treat as "nothing new" either way
      const merged = addSourceBookToEntry(duplicate, sourceBook);
      setIsSaving(true);
      try {
        await updateVocabEntry(merged);
        setEntries((prev) => prev.map((e) => (e.id === merged.id ? merged : e)));
        setWord('');
        setSourceBook(null);
        setSuccessMessage(
          alreadyHasThisBook
            ? `"${duplicate.word}" is already in your vault, so nothing was added.`
            : `Added ${sourceBook.title} to your existing "${duplicate.word}" card.`
        );
      } catch (err) {
        setError('Could not update that word. Try again.');
        console.warn('[Petal & Page] Failed to merge vocabulary entry:', err.message || err);
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setIsSaving(true);
    try {
      const definitionResult = await fetchWordDefinition(trimmed);
      const entry = buildVocabEntry({ word: trimmed, definitionResult, sourceBook });
      await addVocabEntry(entry);
      setEntries((prev) => [entry, ...prev]);
      setWord('');
      setSourceBook(null);
      setFreshId(entry.id);
      setSuccessMessage(
        entry.definition
          ? `Kept "${entry.word}" and found its definition.`
          : `Kept "${entry.word}". No dictionary entry found, so you can write your own below.`
      );
      wordInput.current?.focus();
    } catch (err) {
      setError('Could not save that word. Try again.');
      console.warn('[Petal & Page] Failed to add vocabulary entry:', err.message || err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setUndo({ entry });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 7000);
    try {
      await deleteVocabEntry(id);
    } catch (err) {
      console.warn('[Petal & Page] Failed to delete vocabulary entry:', err.message || err);
    }
  }

  async function handleUndo() {
    if (!undo) return;
    const { entry } = undo;
    clearTimeout(undoTimer.current);
    setUndo(null);
    setEntries((prev) => [entry, ...prev]);
    try {
      await addVocabEntry(entry);
    } catch (err) {
      console.warn('[Petal & Page] Failed to restore vocabulary entry:', err.message || err);
    }
  }

  async function handleSaveDefinition(id, text) {
    const current = entries.find((e) => e.id === id);
    if (!current) return;
    const updated = { ...current, definition: text, definitionSource: 'you' };
    setEntries((prev) => prev.map((e) => (e.id === id ? updated : e)));
    try {
      await updateVocabEntry(updated);
    } catch (err) {
      setEntries((prev) => prev.map((e) => (e.id === id ? current : e)));
      setError('Could not save your definition. Try again.');
      console.warn('[Petal & Page] Failed to save definition:', err.message || err);
    }
  }

  function handleExport(format) {
    if (!entries.length) return;
    if (format === 'json') {
      downloadTextFile('petal-and-page-words.json', exportVocabularyToJson(entries), 'application/json');
    } else {
      downloadTextFile('petal-and-page-words.csv', exportVocabularyToCsv(entries), 'text/csv');
    }
  }

  const linkBtn =
    'inline-flex items-center gap-1.5 font-display text-[14px] font-semibold text-ink/75 hover:text-ink underline underline-offset-4 decoration-2 decoration-line hover:decoration-ink';

  return (
    <>
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14">
      <TabHeader
        scene="pressed"
        stat={entries.length ? `${entries.length} ${entries.length === 1 ? 'word' : 'words'} kept` : 'Start your vault'}
        words={entries.slice(0, 3).map((e) => e.word)}
        title="Words worth keeping."
        className="mb-10"
      >
        <p className="text-[15px] leading-[28px] mb-6 text-center">
          Met a word that stopped you mid-sentence? Log it here. We fetch the definition, you pick the book
          it ambushed you in.
        </p>

        <form onSubmit={handleAdd} className="space-y-5 text-left">
          <div>
            <label className="block font-display text-[14px] font-bold mb-1" htmlFor="vocab-word">
              The word
            </label>
            <input
              id="vocab-word"
              ref={wordInput}
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="petrichor"
              className="field"
            />
          </div>

          <BookAutocomplete library={library} value={sourceBook} onChange={setSourceBook} />

          {error && (
            <p className="text-[15px] font-medium text-tomato" role="alert">
              {error}
            </p>
          )}
          {successMessage && (
            <p className="text-[15px] font-medium text-fern" role="status">
              {successMessage}
            </p>
          )}

          <Button type="submit" disabled={isSaving} variant="dark" className="w-full">
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Looking it up…
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> Add to the vault
              </>
            )}
          </Button>
        </form>
      </TabHeader>

      {entries.length > 0 && (
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 className="font-serif text-xl">
              {displayedEntries.length === entries.length
                ? `${entries.length} ${entries.length === 1 ? 'word' : 'words'} kept`
                : `${displayedEntries.length} of ${entries.length} words`}
            </h2>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <button onClick={() => setFlashcardsOpen(true)} className={linkBtn}>
                <Layers className="w-4 h-4" /> Flashcards
              </button>
              <button onClick={() => handleExport('csv')} className={linkBtn}>
                <Download className="w-4 h-4" /> Export CSV
              </button>
              <button onClick={() => handleExport('json')} className={linkBtn}>
                <Download className="w-4 h-4" /> Export JSON
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="relative flex-1 min-w-[12rem]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/45" aria-hidden="true" />
              <label className="sr-only" htmlFor="vocab-search">Search your words</label>
              <input
                id="vocab-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search words, meanings or books"
                className="field !pl-9 !py-2 !text-[15px]"
              />
            </div>
            <label className="flex items-center gap-2.5">
              <span className="font-display text-[14px] font-bold">Sort by</span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="field !w-auto !py-2 !text-[14px]">
                <option value="recent">Recently added</option>
                <option value="alphabetical">A to Z</option>
                <option value="scrabble">Scrabble value</option>
              </select>
            </label>
            <label className="flex items-center gap-2.5 font-display text-[14px] font-semibold">
              <input
                type="checkbox"
                checked={missingDefinitionOnly}
                onChange={(e) => setMissingDefinitionOnly(e.target.checked)}
                className="w-4 h-4 accent-moss"
              />
              Needs a definition
            </label>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-[15px] text-ink/65">Opening the vault…</p>
      ) : entries.length === 0 ? null : displayedEntries.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-[16px] text-ink/80">No words match. Clear the search or filter to see them all.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedEntries.map((entry) => (
            <VocabEntryCard
              key={entry.id}
              entry={entry}
              fresh={entry.id === freshId}
              onDelete={handleDelete}
              onSaveDefinition={handleSaveDefinition}
            />
          ))}
        </div>
      )}
    </div>

    {undo && (
      <div
        role="status"
        className="fixed bottom-5 inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 flex items-center justify-between gap-5 rounded-xl bg-ink text-white px-4 py-3 shadow-lg"
      >
        <span className="text-[15px] min-w-0 truncate">Removed "{undo.entry.word}"</span>
        <button onClick={handleUndo} className="font-display font-bold text-[15px] underline underline-offset-4 shrink-0">
          Undo
        </button>
      </div>
    )}

    {flashcardsOpen && <FlashcardMode entries={entries} onClose={() => setFlashcardsOpen(false)} />}
    </>
  );
}
