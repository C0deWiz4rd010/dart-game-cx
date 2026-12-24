// Misst alle Dart-Sets mit dem echten Wurfmodell: Schnitt über 501 mit Doppel-Out, dahinter der Rang.
// Aufruf je Hilfe getrennt, damit jeder Lauf kurz bleibt: node tools/balance/dartSets.mjs locker|normal|profi|ruhig [Legs, sonst 2000]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

// Vite löst die Importe ohne Dateiendung auf, die Node allein nicht findet.
const { module } = await runnerImport(fileURLToPath(new URL('./measureSets.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
const [assist = 'normal', legs = 2000] = process.argv.slice(2);
module.run([assist], Number(legs));
