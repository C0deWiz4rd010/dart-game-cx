// Wirkung jeder Eigenart allein und das beste Ende mit allem zusammen: node tools/balance/traits.mjs [Legs, sonst 1500]
// Je Wurfhilfe ein eigener Prozess, sonst dauert es viermal so lange.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [legs = '1500', assist] = process.argv.slice(2);
if (assist) {
  const { runnerImport } = await import('vite');
  const { module } = await runnerImport(fileURLToPath(new URL('./measureGrowth.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
  module.runTraits(Number(legs), 'stammgast', [assist]);
  module.runBest(Number(legs), [assist]);
} else {
  const parts = ['locker', 'normal', 'profi', 'ruhig'].map((id) => new Promise((resolve) => {
    let text = '';
    const run = spawn(process.execPath, [fileURLToPath(import.meta.url), legs, id], { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] });
    run.stdout.on('data', (data) => (text += data));
    run.on('close', () => resolve(text));
  }));
  for (const part of parts) console.log(await part);
}
