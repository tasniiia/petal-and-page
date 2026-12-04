import TabHeader from '../ui/TabHeader';
import { useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, Download, BookOpen, Layers } from 'lucide-react';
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

  useEffect(() => {
    let cancelled = false;
    getAllVocabEntries()
      .then((loaded) => {
        if (cancelled) return;
        setEntries(loaded.map(normalizeEntry));
      })
      .catch((err) => {
        console.warn('[ShelfLife] Could not load vocabulary entries:', err.message || err);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayedEntries = useMemo(
    () => sortVocabEntries(filterVocabEntries(entries, { missingDefinitionOnly }), sortBy),
    [entries, sortBy, missingDefinitionOnly]
  );

  async function handleAdd(e) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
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
        console.warn('[ShelfLife] Failed to merge vocabulary entry:', err.message || err);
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
    } catch (err) {
      setError('Could not save that word. Try again.');
      console.warn('[ShelfLife] Failed to add vocabulary entry:', err.message || err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    try {
      await deleteVocabEntry(id);
    } catch (err) {
      console.warn('[ShelfLife] Failed to delete vocabulary entry:', err.message || err);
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
        stat={entries.length ? `${entries.length} ${entries.length === 1 ? 'word' : 'words'} kept` : 'Your vault is empty'}
        words={entries.slice(0, 3).map((e) => e.word)}
        title="Words worth keeping."
        className="mb-10"
      >
        <p className="text-[15px] leading-[28px] mb-6 max-w-xl">
          Met a word that stopped you mid-sentence? Log it here. We fetch the definition, you pick the book
          it ambushed you in.
        </p>

        <form onSubmit={handleAdd} className="space-y-5 max-w-xl">
          <div>
            <label className="block font-display text-[14px] font-bold mb-1" htmlFor="vocab-word">
              The word
            </label>
            <input
              id="vocab-word"
              type="text"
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

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 mb-4">
        <h2 className="font-serif text-xl">
          {entries.length === 0
            ? 'Your vault'
            : displayedEntries.length === entries.length
              ? `${entries.length} ${entries.length === 1 ? 'word' : 'words'} kept`
              : `${displayedEntries.length} of ${entries.length} words`}
        </h2>
        {entries.length > 0 && (
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <button onClick={() => setFlashcardsOpen(true)} className={linkBtn}>
              <Layers className="w-4 h-4" /> Flashcards
            </button>
            <button onClick={() => handleExport('json')} className={linkBtn}>
              <Download className="w-4 h-4" /> Export JSON
            </button>
            <button onClick={() => handleExport('csv')} className={linkBtn}>
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>
        )}
      </div>

      {entries.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-6">
          <label className="flex items-center gap-2.5">
            <span className="font-display text-[14px] font-bold">Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="field !w-auto !py-1.5 !text-[14px]"
            >
              <option value="recent">Recently added</option>
              <option value="alphabetical">Alphabetical (A to Z)</option>
              <option value="scrabble">Scrabble value (high to low)</option>
            </select>
          </label>
          <label className="flex items-center gap-2.5 font-display text-[14px] font-semibold">
            <input
              type="checkbox"
              checked={missingDefinitionOnly}
              onChange={(e) => setMissingDefinitionOnly(e.target.checked)}
              className="w-4 h-4 accent-moss"
            />
            Only words missing a definition
          </label>
        </div>
      )}

      {isLoading ? (
        <p className="text-[15px] text-ink/65">Opening the vault…</p>
      ) : entries.length === 0 ? (
        <div className="panel p-8 text-center">
          <BookOpen className="w-8 h-8 text-ink/50 mx-auto mb-3" />
          <p className="text-[16px] text-ink/80 max-w-sm mx-auto">
            The vault is empty. Add the next word that makes you stop and squint.
          </p>
        </div>
      ) : displayedEntries.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-[16px] text-ink/80">Nothing matches that filter. Untick it to see every word.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedEntries.map((entry) => (
            <VocabEntryCard key={entry.id} entry={entry} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>

    {flashcardsOpen && <FlashcardMode entries={entries} onClose={() => setFlashcardsOpen(false)} />}
    </>
  );
}
