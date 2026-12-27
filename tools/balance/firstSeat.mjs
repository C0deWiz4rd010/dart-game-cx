// Wie viel entscheidet der Anwurf in den Automatenspielen, und wie schwer ist die Arcade-Liga?
// Aufruf: node tools/balance/firstSeat.mjs [Partien, sonst 1000] [Modi …]   oder   node tools/balance/firstSeat.mjs liga [Partien, sonst 300]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const { module } = await runnerImport(fileURLToPath(new URL('./measureFirst.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
const [what = 1000, ...rest] = process.argv.slice(2);
if (what === 'liga') module.league(Number(rest[0] ?? 300));
else module.first(Number(what), rest);
