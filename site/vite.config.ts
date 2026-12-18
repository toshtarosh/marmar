import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bootScript } from './src/lib/bootQueries.js';

const r = (f: string) => fileURLToPath(new URL(f, import.meta.url));

/**
 * index.html dagi <!--boot-data--> o'rniga sayt ma'lumotini darhol so'raydigan kichik skript qo'yiladi
 * (src/lib/bootQueries.js). Supabase manzili va ommaviy (anon) kalit src/lib/supabase.ts bilan bir xil.
 */
function bootData(env: Record<string, string>): Plugin {
  const src = readFileSync(r('./src/lib/supabase.ts'), 'utf8');
  const url = env.VITE_SUPABASE_URL || (src.match(/DEFAULT_URL = '([^']+)'/) || [])[1] || '';
  const key = env.VITE_SUPABASE_ANON_KEY || (src.match(/DEFAULT_ANON = '([^']+)'/) || [])[1] || '';
  return {
    name: 'marmar-boot-data',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace('<!--boot-data-->', url && key ? `<script>${bootScript(url, key)}</script>` : ''),
    },
  };
}

// VITE_BASE: GitHub Pages uchun "/marmar/sayt/", Vercel/o'z domeni uchun "/"
export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), bootData(loadEnv(mode, process.cwd(), 'VITE_'))],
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
}));
