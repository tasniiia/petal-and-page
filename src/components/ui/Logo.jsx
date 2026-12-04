// The mark: three flowers growing out of an open book.
export default function Logo({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g stroke="#3F7D58" strokeWidth="1.6" strokeLinecap="round">
        <path d="M10.5 24V13" />
        <path d="M16 25V9.5" />
        <path d="M21.5 24V14" />
      </g>
      <path d="M11 20c3-1 4-3 0-3.8M21.5 19c-3-1-4-2.6 0-3.4" fill="#5FA06F" stroke="none" />
      <circle cx="10.5" cy="11" r="3.6" fill="#E5432F" />
      <circle cx="10.5" cy="11" r="1.2" fill="#4A2A24" />
      <circle cx="16" cy="7" r="4.4" fill="#F7BC22" />
      <circle cx="16" cy="7" r="2" fill="#7A4B1E" />
      <circle cx="21.5" cy="12" r="3.4" fill="#F68FB7" />
      <circle cx="21.5" cy="12" r="1.1" fill="#F7BC22" />
      <path d="M2.5 23.2C8 21.6 13 22.6 16 25.4C19 22.6 24 21.6 29.5 23.2V28C24 26.6 19 27.4 16 30C13 27.4 8 26.6 2.5 28Z" fill="currentColor" />
      <path d="M16 25.6V29.6" stroke="#F5F7F3" strokeWidth=".9" />
    </svg>
  );
}
