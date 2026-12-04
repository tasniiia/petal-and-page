import clsx from 'clsx';

/** A small plant-tag style badge for verdicts and scores. `tone="ledger"` is the green variant. */
export default function Stamp({ children, tone = 'stamp', size = 'md', className }) {
  const toneClass = tone === 'ledger' ? 'bg-fern/10 text-fern border-fern/40' : 'bg-poppy/10 text-poppy border-poppy/40';
  const sizeClass = size === 'lg' ? 'text-base' : 'text-[13px]';
  return (
    <span className={clsx('inline-block font-display font-bold border rounded-full px-3 py-1 leading-tight select-none', toneClass, sizeClass, className)}>
      {children}
    </span>
  );
}
