// Drei angenommene Menschen mit dem echten Wurfmodell gegen alle Karrieregegner: Siege in Prozent, dahinter eigene Aufnahmen je Match.
// „early“ lässt immer viel zu früh los und zielt dafür tiefer. Der Schnitt muss unter „ring“ bleiben.
// Aufruf je Hilfe getrennt: node tools/balance/ladder.mjs locker|normal|profi|ruhig [Matches, sonst 300] [druck|orte]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

// Vite löst die Importe ohne Dateiendung auf, die Node allein nicht findet.
const { module } = await runnerImport(fileURLToPath(new URL('./measureLadder.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
const [assist = 'normal', count = 300, kind = ''] = process.argv.slice(2);
module[{ druck: 'runPressure', orte: 'runPlaces' }[kind] ?? 'run'](assist, Number(count));
