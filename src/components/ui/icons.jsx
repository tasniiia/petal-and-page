import { forwardRef } from 'react';

/**
 * Petal & Page's own icon set: botanical line drawings (sprout, book, bloom, leaf) with one even,
 * rounded stroke (see .pp-icon in index.css). Names match the icons they replace.
 * data-f marks shapes that could take a fill; the current style leaves them as line only.
 */
const petals = () => (
  <>
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} data-f cx="12" cy="6.4" rx="2.7" ry="3.4" transform={`rotate(${a} 12 12)`} />
    ))}
    <circle cx="12" cy="12" r="1.6" />
  </>
);

const leafPair = (
  <>
    <path d="M12 21v-8" />
    <path data-f d="M12 13c-4 0-6.5-2.5-6.5-6.5C9.5 6.5 12 9 12 13z" />
    <path data-f d="M12 13c4 0 6.5-2.5 6.5-6.5C14.5 6.5 12 9 12 13z" />
  </>
);

const book = (
  <>
    <path data-f d="M3 6c3-1.2 6-1 9 1 3-2 6-2.2 9-1v13c-3-1.2-6-1-9 1-3-2-6-2.2-9-1z" />
    <path d="M12 7v13" />
  </>
);

const sprout = (
  <>
    <path d="M12 21v-9" />
    <path data-f d="M12 12.5C12 8 9 5.5 4.5 5.5c0 4.5 3 7 7.5 7z" />
    <path data-f d="M12 14.5c0-3.5 2.4-5.8 7.5-5.8 0 3.6-2.6 5.8-7.5 5.8z" />
  </>
);

const GLYPHS = {
  X: <path d="M6 6l12 12M18 6L6 18" />,
  Loader2: <path d="M12 3a9 9 0 1 0 9 9" />,
  Search: (
    <>
      <circle data-f cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  Download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" />,
  Upload: <path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 20h14" />,
  UploadCloud: (
    <>
      <path data-f d="M7 17a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10a3.6 3.6 0 0 1-.5 7z" />
      <path d="M12 20v-7M9 15.5l3-3 3 3" />
    </>
  ),
  Trash2: (
    <>
      <path d="M5 7h14M9.5 7V4.5h5V7" />
      <path data-f d="M7 7l1 13h8l1-13" />
    </>
  ),
  Sprout: sprout,
  Share2: (
    <>
      <path d="m8.2 11 7.6-4.5M8.2 13l7.6 4.5" />
      <circle data-f cx="6" cy="12" r="2.7" />
      <circle data-f cx="18" cy="5.5" r="2.7" />
      <circle data-f cx="18" cy="18.5" r="2.7" />
    </>
  ),
  Plus: <path d="M12 5v14M5 12h14" />,
  ExternalLink: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  ChevronRight: <path d="m9 5 7 7-7 7" />,
  ChevronLeft: <path d="m15 5-7 7 7 7" />,
  ChevronDown: <path d="m5 9 7 7 7-7" />,
  CheckCircle2: (
    <>
      <circle data-f cx="12" cy="12" r="9" />
      <path d="m8 12.5 3 3 5-6" />
    </>
  ),
  BookOpen: book,
  Library: (
    <>
      <rect data-f x="4" y="4" width="4.5" height="16" rx="1" />
      <rect data-f x="10.5" y="4" width="4.5" height="16" rx="1" />
      <path data-f d="m17 6 3.8-1 2.2 14-3.8 1z" transform="translate(-1.5 0)" />
    </>
  ),
  Target: leafPair,
  Sparkles: (
    <>
      <path data-f d="m11 3 1.9 5.3L18 10l-5.1 1.7L11 17l-1.9-5.3L4 10l5.1-1.7z" />
      <path d="M19 15v5M16.5 17.5h5" />
    </>
  ),
  Shuffle: <path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.5 0 2.6-.8 3.5-2M13.5 9c.9-1.2 2-2 3.5-2h3M17 4l3 3-3 3M17 14l3 3-3 3" />,
  ShoppingCart: (
    <>
      <path data-f d="M3 4h2.5l2 11h10l2-8H6.5" />
      <circle cx="9" cy="20" r="1.3" />
      <circle cx="17" cy="20" r="1.3" />
    </>
  ),
  Settings2: (
    <>
      <path d="M4 8h8M18 8h2M4 16h2M12 16h8" />
      <circle data-f cx="15" cy="8" r="2.6" />
      <circle data-f cx="9" cy="16" r="2.6" />
    </>
  ),
  RotateCw: <path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5" />,
  PencilLine: (
    <>
      <path data-f d="m4 20 1-4 11-11 3 3L8 19z" />
      <path d="M13.5 7.5l3 3M12 20h8" />
    </>
  ),
  Layers: (
    <>
      <path data-f d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8z" />
      <path d="m3.5 12.5 8.5 4.5 8.5-4.5" />
    </>
  ),
  Flower2: petals(),
  Leaf: (
    <>
      <path data-f d="M5 19C5 10.5 10 5 19.5 4.5 19.5 14 14 19 5 19z" />
      <path d="M5 19 14 10" />
    </>
  ),
  Flame: <path data-f d="M12 21c-4 0-7-2.8-7-6.5 0-3 2-5 3.5-6.5.3 2 1.3 3 2.5 3.5C11 8 12 5.5 12 3c4 2.5 7 6 7 11.5 0 3.7-3 6.5-7 6.5z" />,
  Clock: (
    <>
      <circle data-f cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
};

function make(name) {
  const Icon = forwardRef(function Icon({ className = '', size = 24, ...rest }, ref) {
    return (
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`pp-icon ${className}`}
        aria-hidden="true"
        focusable="false"
        {...rest}
      >
        {GLYPHS[name]}
      </svg>
    );
  });
  Icon.displayName = name;
  return Icon;
}

export const X = make('X');
export const Loader2 = make('Loader2');
export const Search = make('Search');
export const Download = make('Download');
export const Upload = make('Upload');
export const UploadCloud = make('UploadCloud');
export const Trash2 = make('Trash2');
export const Sprout = make('Sprout');
export const Share2 = make('Share2');
export const Plus = make('Plus');
export const ExternalLink = make('ExternalLink');
export const ChevronRight = make('ChevronRight');
export const ChevronLeft = make('ChevronLeft');
export const ChevronDown = make('ChevronDown');
export const CheckCircle2 = make('CheckCircle2');
export const BookOpen = make('BookOpen');
export const Library = make('Library');
export const Target = make('Target');
export const Sparkles = make('Sparkles');
export const Shuffle = make('Shuffle');
export const ShoppingCart = make('ShoppingCart');
export const Settings2 = make('Settings2');
export const RotateCw = make('RotateCw');
export const PencilLine = make('PencilLine');
export const Layers = make('Layers');
export const Flower2 = make('Flower2');
export const Leaf = make('Leaf');
export const Flame = make('Flame');
export const Clock = make('Clock');
