/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF8EC',   // the page
        card: '#FFFEF8',    // surfaces that sit on the page
        tint: '#F5EBC8',    // sky, tints, flower tiles
        ink: '#1F3A2E',     // garden ink: text and strong lines
        line: '#E8DFB8',    // hairlines
        petal: '#E5806A',   // a pink accent for small details
        // One accent for every section
        moss: '#2D5A3F',    // the accent
        fern: '#244B34',    // success
        tomato: '#B3261E',  // errors
        soil: '#4A3F36',
      },
      fontFamily: {
        display: ['Figtree', 'system-ui', 'sans-serif'],
        body: ['Figtree', 'system-ui', 'sans-serif'],
        mono: ['Figtree', 'system-ui', 'sans-serif'],
        serif: ['"DM Serif Display"', 'Georgia', 'serif'],
      },
      borderRadius: {
        spine: '6px 6px 0 0',
      },
    },
  },
  plugins: [],
};
