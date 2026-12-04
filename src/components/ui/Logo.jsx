// The mark: a daisy, a tulip and a cosmos growing out of an open book.
export default function Logo({ className = 'w-7 h-7' }) {
  const daisy = Array.from({ length: 10 }, (_, i) => (
    <ellipse key={i} cx="16" cy="3.6" rx="1.7" ry="3.4" transform={`rotate(${i * 36} 16 8)`} fill="#FFFFFF" stroke="#C3CFDC" strokeWidth=".35" />
  ));
  const cosmos = Array.from({ length: 8 }, (_, i) => (
    <ellipse key={i} cx="9" cy="8.6" rx="2" ry="3" transform={`rotate(${i * 45} 9 12.4)`} fill="#F76DB4" stroke="#D83A92" strokeWidth=".3" />
  ));
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g stroke="#3F7D58" strokeWidth="1.3" strokeLinecap="round" fill="none">
        <path d="M16 25V12" />
        <path d="M16 25Q12 21 9.5 15" />
        <path d="M16 25Q20 22 22.5 17" />
      </g>
      <path d="M16 24C13.5 23 12 21.5 11.5 19.5C14 20 15.5 21.5 16 24ZM16 24C18.5 23 20 21.5 20.5 19.5C18 20 16.5 21.5 16 24Z" fill="#5FA06F" />
      {cosmos}
      <circle cx="9" cy="12.4" r="1.6" fill="#FFC21A" />
      {daisy}
      <circle cx="16" cy="8" r="2.2" fill="#FFC21A" />
      <path d="M22.5 18.5C20.6 18.5 20 16.5 20.3 14.5L21 11.6L22.5 13L24 11.6L24.7 14.5C25 16.5 24.4 18.5 22.5 18.5Z" fill="#F58C7A" stroke="#E05A4C" strokeWidth=".3" />
      <path d="M2.5 24C8 22.4 13 23.4 16 26.2C19 23.4 24 22.4 29.5 24V28.6C24 27.2 19 28 16 30.5C13 28 8 27.2 2.5 28.6Z" fill="currentColor" />
      <path d="M16 26.4V30.2" stroke="#F5F7F3" strokeWidth=".8" />
    </svg>
  );
}
