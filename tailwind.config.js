/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Every colour is a CSS variable (see index.css) so dark mode is one switch.
      colors: {
        paper: 'rgb(var(--c-paper) / <alpha-value>)',     // the page
        card: 'rgb(var(--c-card) / <alpha-value>)',       // surfaces that sit on the page
        surface: 'rgb(var(--c-surface) / <alpha-value>)', // inputs and small tiles on a card
        tint: 'rgb(var(--c-tint) / <alpha-value>)',       // sky, tints, flower tiles
        ink: 'rgb(var(--c-ink) / <alpha-value>)',         // garden ink: text and strong lines
        line: 'rgb(var(--c-line) / <alpha-value>)',       // hairlines
        petal: 'rgb(var(--c-petal) / <alpha-value>)',     // a pink accent for small details
        moss: 'rgb(var(--c-moss) / <alpha-value>)',       // the one accent
        fern: 'rgb(var(--c-fern) / <alpha-value>)',       // success, emphasis
        tomato: 'rgb(var(--c-tomato) / <alpha-value>)',   // errors
        soil: 'rgb(var(--c-soil) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Nunito Sans"', 'system-ui', 'sans-serif'],
        body: ['"Nunito Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Nunito Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Bricolage Grotesque"', '"Nunito Sans"', 'system-ui', 'sans-serif'], // headings: a rounded, friendly grotesque
      },
      borderRadius: {
        spine: '6px 6px 0 0',
      },
    },
  },
  plugins: [],
};
