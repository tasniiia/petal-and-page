import clsx from 'clsx';
import { Upload, Sprout, Leaf, Flower2, Sun, Moon } from '../ui/icons';
import { useTheme } from '../../lib/theme';
import Logo from '../ui/Logo';

// Four sections, one colour: moss marks wherever you are.
const TABS = [
  { id: 'garden', label: 'Garden', Icon: Sprout, color: 'bg-moss' },
  { id: 'vocab', label: 'Words', Icon: Leaf, color: 'bg-moss' },
  { id: 'awareness', label: 'Year', Icon: Flower2, color: 'bg-moss' },
];

export default function Header({ view, onChangeView, hasLibrary, onNewUpload }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <header className="bg-card/95 backdrop-blur sticky top-0 z-30 border-b border-line">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0 text-ink">
          <Logo className="w-8 h-8 shrink-0" />
          <span className="font-serif font-extrabold tracking-tight text-[21px] leading-none whitespace-nowrap">Petal <span className="text-petal">&amp;</span> Page</span>
        </div>

        {hasLibrary && (
          <nav className="hidden sm:flex items-stretch gap-1 h-full" aria-label="Sections">
            {TABS.map((t) => (
              <Tab key={t.id} tab={t} active={view === t.id} onClick={() => onChangeView(t.id)} />
            ))}
          </nav>
        )}

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={toggle}
            className="text-ink/75 hover:text-ink rounded-full p-2"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={dark ? 'Light mode' : 'Dark mode'}
          >
            {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          {hasLibrary && (
            <button
              onClick={onNewUpload}
              className="flex items-center gap-2 font-display text-sm font-semibold text-ink/75 hover:text-ink rounded-full px-2.5 py-1.5"
              title={'Upload a different Goodreads CSV'}
            >
              <Upload className="w-4 h-4" />
              <span className="hidden md:inline">New CSV</span>
              <span className="sr-only md:hidden">Upload a new CSV</span>
            </button>
          )}
        </div>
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
  const { Icon } = tab;
  return (
    <button
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={clsx(
        'relative font-display font-semibold text-center leading-tight flex items-center justify-center',
        full ? 'flex-1 min-w-0 py-2 text-[13px] flex-col gap-0.5' : 'px-4 text-[15px] gap-2',
        active ? 'text-ink' : 'text-ink/60 hover:text-ink'
      )}
    >
      <Icon className={full ? 'w-6 h-6' : 'w-5 h-5'} />
      {tab.label}
      <span className={clsx('absolute left-3 right-3 bottom-0 h-[3px] rounded-t-full', active ? tab.color : 'bg-transparent')} />
    </button>
  );
}
