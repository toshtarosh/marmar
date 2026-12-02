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
        // mobil ilova: oq marmar + oltin + zumrad
        marble: { 50: '#fefcf8', 100: '#faf6ee', 200: '#f1eadc', 300: '#e4d9c3', 400: '#cdbfa3' },
        jade: { 50: '#ecf8f2', 100: '#d3efe2', 300: '#6fc8a2', 400: '#33a67b', 500: '#12855f', 600: '#0d6d4e', 700: '#0a573f', 800: '#073f2e', 900: '#052c20' },
        ink: { 900: '#1e1a14', 800: '#2d2820', 700: '#453d31', 600: '#5f5546', 500: '#7c705e', 400: '#a2957f' },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 0 1px rgba(201,161,78,.35), 0 10px 30px -10px rgba(201,161,78,.25)',
        soft: '0 1px 2px rgba(60,45,20,.04), 0 12px 32px -12px rgba(60,45,20,.18)',
        glow: '0 10px 30px -8px rgba(201,161,78,.55)',
        jade: '0 10px 30px -10px rgba(13,109,78,.55)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(18px)' }, '100%': { opacity: '1', transform: 'none' } },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        'scale-in': { '0%': { opacity: '0', transform: 'scale(.92)' }, '100%': { opacity: '1', transform: 'none' } },
        'grow-y': { '0%': { transform: 'scaleY(0)' }, '100%': { transform: 'scaleY(1)' } },
      },
      animation: {
        'fade-up': 'fade-up .8s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .6s ease both',
        shimmer: 'shimmer 3.2s linear infinite',
        'scale-in': 'scale-in .7s cubic-bezier(.2,.7,.2,1) both',
        'grow-y': 'grow-y 1.4s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
};
