// Spielt ganze Karrieren durch und zeigt, wie schnell es vorangeht.
// Aufruf: node tools/balance/career.mjs [Spieler, sonst 6] [Sitzungen, sonst 60]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

// Vite löst die Importe ohne Dateiendung auf, die Node allein nicht findet.
const { module } = await runnerImport(fileURLToPath(new URL('./measureCareer.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
const [count = 6, sessions = 60] = process.argv.slice(2);
module.run(Number(count), Number(sessions));
