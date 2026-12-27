// Wirkung dessen, was der Erzrivale übt: node tools/balance/practice.mjs [Matches, sonst 4000]. „–“ übt diese Figur nie.
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const { module } = await runnerImport(fileURLToPath(new URL('./measurePractice.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
module.run(Number(process.argv[2] ?? 4000));
