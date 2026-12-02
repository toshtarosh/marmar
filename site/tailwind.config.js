/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        granite: { 950: '#0b0b0c', 900: '#111113', 850: '#16161a', 800: '#1c1c21', 700: '#26262c', 600: '#33333b' },
        charcoal: { DEFAULT: '#2b2b2f', light: '#3a3a40' },
        gold: { 300: '#ecd49a', 400: '#e2bf72', 500: '#c9a14e', 600: '#a88234', 700: '#7d5f22' },
        stone: { 50: '#faf9f6', 100: '#f2f0ea' },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: { gold: '0 0 0 1px rgba(201,161,78,.35), 0 10px 30px -10px rgba(201,161,78,.25)' },
    },
  },
  plugins: [],
};
