import clsx from 'clsx';
import { Upload } from 'lucide-react';
import Logo from '../ui/Logo';

// Four sections, each with its own colour for the active underline.
const TABS = [
  { id: 'garden', label: 'Garden', color: 'bg-moss' },
  { id: 'next', label: 'Next', color: 'bg-moss' },
  { id: 'vocab', label: 'Words', color: 'bg-poppy' },
  { id: 'awareness', label: 'Year', color: 'bg-lav' },
];

export default function Header({ view, onChangeView, hasLibrary, onNewUpload }) {
  return (
    <header className="bg-paper/95 backdrop-blur sticky top-0 z-30 border-b border-line">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0 text-ink">
          <Logo className="w-8 h-8 shrink-0" />
          <span className="font-serif text-[20px] leading-none whitespace-nowrap">Petal &amp; Page</span>
        </div>

        {hasLibrary && (
          <nav className="hidden sm:flex items-stretch gap-1 h-full" aria-label="Sections">
            {TABS.map((t) => (
              <Tab key={t.id} tab={t} active={view === t.id} onClick={() => onChangeView(t.id)} />
            ))}
          </nav>
        )}

        {hasLibrary ? (
          <button
            onClick={onNewUpload}
            className="flex items-center gap-2 font-display text-sm font-semibold text-ink/75 hover:text-ink shrink-0 rounded-full px-2.5 py-1.5"
            title="Upload a different Goodreads CSV"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden md:inline">New CSV</span>
            <span className="sr-only md:hidden">Upload a new CSV</span>
          </button>
        ) : (
          <div className="w-5" aria-hidden="true" />
        )}
      </div>

      {hasLibrary && (
        <nav className="sm:hidden flex px-2 border-t border-line" aria-label="Sections">
          {TABS.map((t) => (
            <Tab key={t.id} tab={t} active={view === t.id} onClick={() => onChangeView(t.id)} full />
          ))}
        </nav>
      )}
    </header>
  );
}

function Tab({ tab, active, onClick, full }) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={clsx(
        'relative font-display font-semibold text-center leading-tight',
        full ? 'flex-1 min-w-0 py-3 text-[15px]' : 'px-4 text-[15px]',
        active ? 'text-ink' : 'text-ink/60 hover:text-ink'
      )}
    >
      {tab.label}
      <span className={clsx('absolute left-3 right-3 bottom-0 h-[3px] rounded-t-full', active ? tab.color : 'bg-transparent')} />
    </button>
  );
}
