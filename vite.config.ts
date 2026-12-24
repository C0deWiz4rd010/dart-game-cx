import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade, damit das Spiel auch in einem Unterordner läuft (z. B. GitHub Pages).
  base: './',
  server: {
    host: '0.0.0.0',
    port: 4173
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs']
  }
});
