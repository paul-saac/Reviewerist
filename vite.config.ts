import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base './' + hash routing ensures zero-config deployment on any GitHub Pages repo URL.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
