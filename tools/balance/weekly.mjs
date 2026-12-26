// Misst die Ziele des Automaten der Woche: Punkte bei 20, 50 und 80 Prozent der Versuche.
// Aufruf: node tools/balance/weekly.mjs [Versuche, sonst 200]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

// Vite löst die Importe ohne Dateiendung auf, die Node allein nicht findet.
const { module } = await runnerImport(fileURLToPath(new URL('./measureWeekly.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
const [count = 200] = process.argv.slice(2);
module.run(Number(count));
