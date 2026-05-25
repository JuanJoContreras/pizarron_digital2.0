/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { serif: ['Georgia', 'serif'] },
      colors: {
        bg: '#0f172a',
        panel: '#1e293b',
        border: '#334155',
        muted: '#94a3b8',
        accent: '#84cc16',
      },
    },
  },
  plugins: [],
}
