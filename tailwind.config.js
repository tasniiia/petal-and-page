/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F5F7F3',   // the page
        card: '#FFFFFF',    // surfaces that sit on the page
        mint: '#E6EFE9',    // sky, tints, flower tiles
        ink: '#23403A',     // garden ink: text and strong lines
        line: '#D3DED7',    // hairlines
        petal: '#E8788F',   // a pink accent for small details
        // One colour per section
        moss: '#3F7D58',    // Garden / Next
        poppy: '#C73A2A',   // Words
        lav: '#6E52B8',     // Year
        fern: '#2F6247',    // success
        tomato: '#B3261E',  // errors
        soil: '#4A3F36',
      },
      fontFamily: {
        display: ['"Albert Sans"', 'system-ui', 'sans-serif'],
        body: ['"Albert Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Albert Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Young Serif"', 'Georgia', 'serif'],
      },
      borderRadius: {
        spine: '6px 6px 0 0',
      },
    },
  },
  plugins: [],
};
