// Wie lange der Scheibenmeister dauert: node tools/balance/mastery.mjs
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const { module } = await runnerImport(fileURLToPath(new URL('./measureMastery.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
module.run();
