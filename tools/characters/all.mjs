// Baut Bewegungen und Figuren. Aufruf: npm run characters -- [kalle mia avatar …] [--fine] [--poses] [--gestures] [--draft] [--form]
// `--clips` ohne Namen baut nur die Bewegungen, das dauert Sekunden.
// `avatar` steht für alle Bausteine des Avatars. Zusammengesetzt ansehen: npm run characters -- --sheet=0-1-2-n,1-0-0-1 --out=bogen
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, runBlender } from '../blender/build.mjs';

const all = readdirSync(join(ROOT, 'src/game/characters/figures')).map((f) => f.replace('.json', ''));
const { hairs, heads, outfits, accessories } = JSON.parse(readFileSync(join(ROOT, 'src/game/characters/avatar.json'), 'utf8'));
const avatar = [
  ...heads.map((_, i) => `avatar-kopf-${i}`),
  ...hairs.flatMap((_, i) => [`avatar-haar-${i}`, `avatar-haar-${i}-kappe`]),
  ...outfits.map((_, i) => `avatar-outfit-${i}`),
  ...accessories.map((_, i) => `avatar-zubehoer-${i}`)
];
all.push('arm', 'arm-trikot', 'arm-college', 'arm-flanell', 'arm-jeans', 'arm-shirt', ...avatar);
const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith('--')).flatMap((name) => (name === 'avatar' ? avatar : [name]));
const flags = args.filter((a) => a.startsWith('--') && a !== '--clips');
const script = '../characters/build.py';
const sheet = args.some((a) => a.startsWith('--sheet'));
const jobs = sheet ? [['--root', ROOT, ...flags]] : (names.length ? names : args.includes('--clips') ? [] : all).map((id) => ['--root', ROOT, '--id', id, ...flags]);
if (sheet) await runBlender(script, jobs.shift());
else if (names.length === 0 || args.includes('--clips')) jobs.unshift(['--root', ROOT, '--clips']);
// Zwei Läufe gleichzeitig, jeder mit einem Viertel der Kerne.
await Promise.all([0, 1].map(async () => {
  while (jobs.length > 0) await runBlender(script, jobs.shift());
}));
