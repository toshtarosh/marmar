import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_BASE: GitHub Pages uchun "/marmar/sayt/", Vercel/o'z domeni uchun "/"
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
});
