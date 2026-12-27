// Wirkung der Spielstile, allein und mit allem zusammen: node tools/balance/styles.mjs [Legs, sonst 1500]
// Je Wurfhilfe ein eigener Prozess, sonst dauert es viermal so lange.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [legs = '1500', assist] = process.argv.slice(2);
if (assist) {
  const { runnerImport } = await import('vite');
  const { module } = await runnerImport(fileURLToPath(new URL('./measureStyles.ts', import.meta.url)), { configFile: false, logLevel: 'error' });
  module.runStyles(Number(legs), assist);
} else {
  const parts = ['locker', 'normal', 'profi', 'ruhig'].map((id) => new Promise((resolve) => {
    let text = '';
    const run = spawn(process.execPath, [fileURLToPath(import.meta.url), legs, id], { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] });
    run.stdout.on('data', (data) => (text += data));
    run.on('close', () => resolve(text));
  }));
  for (const part of parts) console.log(await part);
}
