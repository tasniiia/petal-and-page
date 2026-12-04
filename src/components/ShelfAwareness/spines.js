// Each Year in Bloom card takes one flower colour, cycling through four
// that are all dark enough to read as text on white.
const SPINES = [
  { hex: '#3F7D58', fg: '#FFFFFF' }, // moss
  { hex: '#C73A2A', fg: '#FFFFFF' }, // poppy
  { hex: '#6E52B8', fg: '#FFFFFF' }, // lavender
  { hex: '#B3344F', fg: '#FFFFFF' }, // rose
];

export function spineFor(index) {
  return SPINES[((index % SPINES.length) + SPINES.length) % SPINES.length];
}

// Highlighter-pen underline used behind a card's big number.
export function highlighterStyle(hex) {
  return { backgroundImage: `linear-gradient(transparent 62%, ${hex}30 62%, ${hex}30 94%, transparent 94%)` };
}
