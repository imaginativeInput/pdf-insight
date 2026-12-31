import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves the app from /<repo>/, not from the domain root.
  base: '/pdf-insight/',
  plugins: [react()],
});
