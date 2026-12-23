// The mark: an open book with a sprout growing out of it, on forest green.
export default function Logo({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 180 180" className={className} aria-hidden="true">
      <rect width="180" height="180" rx="40" fill="#25382F" />
      <g transform="translate(0 -28)">
        <path d="M18 144C44 140 72 144 90 160C108 144 136 140 162 144V153C136 149 108 153 90 169C72 153 44 149 18 153Z" fill="#EF6A97"/><path d="M90 142C72 126 46 120 24 124V146C46 142 72 146 90 160Z" fill="#EFE5CC"/><path d="M90 142C108 126 134 120 156 124V146C134 142 108 146 90 160Z" fill="#FBF3DC"/><path d="M90 130C89 110 92 92 90 70" stroke="#8CCB90" strokeWidth="5.5" strokeLinecap="round" fill="none"/><path d="M90.0 106.0C70.1 119.5 53.4 109.4 46.7 94.7C60.4 96.5 77.7 101.1 90.0 106.0Z" fill="#8CCB90"/><path d="M90.0 106.0C87.0 83.2 65.6 83.3 46.7 94.7C60.4 96.5 77.7 101.1 90.0 106.0Z" fill="#8CCB90"/><path d="M90.0 106.0Q69.2 98.5 53.2 95.4" stroke="#8CCB90" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0"/><path d="M90.0 88.0C92.2 66.4 112.2 65.0 130.1 74.3C117.5 77.3 101.5 82.8 90.0 88.0Z" fill="#A6DDA0"/><path d="M90.0 88.0C109.2 99.8 124.5 89.1 130.1 74.3C117.5 77.3 101.5 82.8 90.0 88.0Z" fill="#A6DDA0"/><path d="M90.0 88.0Q109.4 79.8 124.2 75.6" stroke="#A6DDA0" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0"/>
      </g>
    </svg>
  );
}
