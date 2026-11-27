import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Base path is configurable for GitHub Pages.
 * - Locally it defaults to "/".
 * - The GitHub Actions workflow sets BASE_PATH=/<repo-name>/ automatically.
 * - You can also run: BASE_PATH=/carecircle/ npm run build
 */
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
