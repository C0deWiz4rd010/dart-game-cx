// Wirkung jeder Eigenart allein und das beste Ende mit allem zusammen: node tools/balance/traits.mjs [Legs, sonst 1500]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const { module } = await runnerImport(fileURLToPath(new URL('./measureGrowth.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
const legs = Number(process.argv[2] ?? 1500);
module.runTraits(legs);
console.log('');
module.runBest(legs);
