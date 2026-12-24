// Baut Bewegungen und Figuren. Aufruf: npm run characters -- [kalle mia …] [--fine] [--poses] [--draft]
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, runBlender } from '../blender/build.mjs';

const all = readdirSync(join(ROOT, 'src/game/characters/figures')).map((f) => f.replace('.json', ''));
all.push('arm');
const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith('--'));
const flags = args.filter((a) => a.startsWith('--') && a !== '--clips');
const script = '../characters/build.py';
const jobs = (names.length ? names : all).map((id) => ['--root', ROOT, '--id', id, ...flags]);
if (names.length === 0 || args.includes('--clips')) jobs.unshift(['--root', ROOT, '--clips']);
// Zwei Läufe gleichzeitig, jeder mit einem Viertel der Kerne.
await Promise.all([0, 1].map(async () => {
  while (jobs.length > 0) await runBlender(script, jobs.shift());
}));
