/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      // Figma System Colors. Each name points at a CSS variable: Echo tokens come from the
      // PrimeNG preset (--p-*), local tokens from src/styles.scss.
      colors: {
        fg: {
          DEFAULT: 'var(--p-text-color)',
          detail: 'var(--p-text-detail)',
          muted: 'var(--p-text-muted-color)',
        },
        primary: {
          DEFAULT: 'var(--p-primary-color)',
          hover: 'var(--p-primary-hover-color)',
          contrast: 'var(--p-primary-contrast-color)',
        },
        content: {
          DEFAULT: 'var(--p-content-background)',
          hover: 'var(--p-content-hover-background)',
          border: 'var(--p-content-border-color)',
        },
        highlight: 'var(--p-highlight-background)',
        'surface-50': 'var(--p-grey-100)',
        'surface-500': 'var(--p-grey-600)',
        warning: 'var(--p-orange-600)',
        info: {
          bg: 'var(--p-teal-50)',
          border: 'var(--p-teal-600)',
          fg: 'var(--p-teal-700)',
        },
        session: {
          DEFAULT: 'var(--session-history-background)',
          border: 'var(--session-history-border)',
          current: 'var(--session-history-current-color)',
        },
        result: {
          phenotype: 'var(--result-icon-phenotype-background)',
          gene: 'var(--result-icon-gene-background)',
          disease: 'var(--result-icon-disease-background)',
        },
        jnavy: { 800: 'var(--p-navy-800)', 900: 'var(--p-navy-900)' },
        jcyan: { 50: 'var(--p-cyan-50)', 800: 'var(--p-cyan-800)', 900: 'var(--p-cyan-900)' },
        jindigo: { 500: 'var(--p-indigo-500)', 900: 'var(--p-indigo-900)' },
        jslate: { 700: 'var(--p-slate-700)', 800: 'var(--p-slate-800)', 900: 'var(--p-slate-900)' },
      },
    },
  },
  plugins: [],
}
