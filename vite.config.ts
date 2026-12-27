import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Schreibt `sw.js` mit einer Liste aller Dateien und ihren Fingerabdrücken. Ändert sich eine Datei, ändert sich auch `sw.js`. */
const offline = (): Plugin => {
  // Bilder für die Installationsansicht braucht nur der Browser, nie das Spiel.
  let out = 'dist';
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (config) => {
      out = resolve(config.root, config.build.outDir);
    },
    closeBundle: () => {
      const files = readdirSync(out, { recursive: true })
        .map((file) => String(file).replaceAll('\\', '/'))
        .filter((file) => file !== 'sw.js' && !file.startsWith('vorschau/') && statSync(join(out, file)).isFile())
        .sort();
      const list = Object.fromEntries(files.map((file) => [file, createHash('sha256').update(readFileSync(join(out, file))).digest('hex').slice(0, 10)]));
      writeFileSync(join(out, 'sw.js'), readFileSync('src/sw.js', 'utf8').replace('self.__DATEIEN__', JSON.stringify(list)));
    }
  };
};

export default defineConfig({
  // Relative Pfade, damit das Spiel auch in einem Unterordner läuft (z. B. GitHub Pages).
  base: './',
  plugins: [offline()],
  define: { __FASSUNG__: JSON.stringify((process.env.GITHUB_SHA ?? 'lokal').slice(0, 7)) },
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
