import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // GitHub Pages sirve la app en /corecall/
  base: process.env.GITHUB_PAGES ? '/corecall/' : '/',
  plugins: [react(), tailwindcss()],
});
