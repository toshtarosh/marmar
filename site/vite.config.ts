import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const r = (f: string) => fileURLToPath(new URL(f, import.meta.url));

// VITE_BASE: GitHub Pages uchun "/marmar/sayt/", Vercel/o'z domeni uchun "/"
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: r('./index.html'),
        ilova: r('./ilova/index.html'),
      },
    },
  },
});
