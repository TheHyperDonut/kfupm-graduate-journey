import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds ONE self-contained dist/index.html (textures, data and the worker inlined),
// so the demo opens by double-click with no server and no internet.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 },
  worker: { format: 'es' },
  server: { port: 5177, open: false },
});
