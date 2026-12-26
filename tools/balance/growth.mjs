// Misst Anfang, Mitte und Ende des Wachstums mit dem echten Wurfmodell: node tools/balance/growth.mjs [Set, sonst stammgast] [Legs, sonst 1500]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const { module } = await runnerImport(fileURLToPath(new URL('./measureGrowth.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
const [set = 'stammgast', legs = 1500] = process.argv.slice(2);
module.run(Number(legs), set);
