// Löst die Streuung je Gegner und die Tabelle in skill.ts mit dem echten Spielcode.
// Aufruf: node tools/balance/solveSigma.mjs [Legs, sonst 3000] [steel|soft] [Teil, z. B. 0/2]. Die Zahlen werden von Hand übernommen.
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

// Vite löst die Importe ohne Dateiendung auf, die Node allein nicht findet.
const { module } = await runnerImport(fileURLToPath(new URL('./solveSigma.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
module.run(Number(process.argv[2] ?? 3000), process.argv[3], process.argv[4]);
