export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const bloomDelay = (i) => ({ animationDelay: `${Math.min(i * 60, 1800)}ms` });

export function Seed({ s = 1, unsure = false }) {
  return (
    <g transform={`scale(${s})`} fill="none" stroke="#3F7D58" strokeWidth="2" strokeLinecap="round">
      <path d="M0 0V-14" />
      <path d="M0 -8C-7 -8 -9 -13 -9 -16C-3 -16 0 -13 0 -8Z" fill="#5FA06F" stroke="none" />
      <path d="M0 -11C6 -11 8 -16 8 -19C2 -19 0 -16 0 -11Z" fill="#7DBB89" stroke="none" />
      {unsure && (
        <g>
          <circle cy="-30" r="7" fill="#fff" stroke="#23403A" strokeWidth="1.2" />
          <text y="-26" textAnchor="middle" fontSize="11" fontWeight="700" fill="#23403A" stroke="none">?</text>
        </g>
      )}
    </g>
  );
}

export function Tappable({ label, onPick, children, ...rest }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      className="cursor-pointer outline-none"
      onClick={onPick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick();
        }
      }}
      {...rest}
    >
      {children}
    </g>
  );
}

