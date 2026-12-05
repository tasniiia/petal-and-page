/** A card, the same white panel the rest of the app uses. */
export default function Packet({ children, className = '', style }) {
  return (
    <div
      className={`${/\babsolute\b/.test(className) ? '' : 'relative'} overflow-hidden flex flex-col bg-card ${className}`}
      style={{ boxShadow: '0 0 0 1px #E8DFB8, 0 1px 2px rgba(31, 58, 46,0.06), 0 8px 20px -14px rgba(31, 58, 46,0.3)', ...style }}
    >
      {children}
    </div>
  );
}

/** The butter tile a flower grows in, like the flower tiles in the garden's legend. */
export function Arch({ children, className = '', style }) {
  return (
    <div className={`flex items-end justify-center bg-tint rounded-xl ${className}`} style={style}>
      {children}
    </div>
  );
}

/** Small flower tile + title that heads a card. */
export function CardHead({ flower, title, right, Bloom }) {
  return (
    <div className="flex items-center gap-2.5 pb-3 border-b border-line">
      <span className="w-9 h-9 rounded-lg bg-tint flex items-center justify-center shrink-0">
        <Bloom id={flower} size={26} head />
      </span>
      <p className="font-display text-[14px] font-bold leading-tight flex-1 min-w-0 text-fern" style={{ color: '#244B34' }}>{title}</p>
      {right}
    </div>
  );
}
