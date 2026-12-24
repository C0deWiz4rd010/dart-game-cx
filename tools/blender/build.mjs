// Baut Modelle und Texturen mit Blender ohne Fenster.
// Aufruf: node tools/blender/build.mjs board dart [--preview]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blenderPath } from './path.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '../..');
export const BUILD = join(ROOT, 'assets-src/.build');

/** Schreibt die Maße aus dem Spielcode als JSON, damit Blender nie eigene Zahlen braucht. */
export async function writeJson() {
  const { BOARD_MM, RING_RADII, SEGMENTS } = await import('../../src/game/rules/board.ts');
  const dart = await import('../../src/game/three/dartShape.ts');
  mkdirSync(BUILD, { recursive: true });
  const file = join(BUILD, 'masse.json');
  writeFileSync(file, JSON.stringify({ mm: BOARD_MM, rings: RING_RADII, segments: SEGMENTS, dart: { ...dart } }, null, 1));
  return file;
}

export function runBlender(script, args = []) {
  return new Promise((done, fail) => {
    const started = Date.now();
    const child = spawn(blenderPath(), [
      '--background', '--factory-startup', '--python-exit-code', '1', '--python', join(here, script), '--', ...args
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    child.stdout.on('data', (d) => { log += d; });
    child.stderr.on('data', (d) => { log += d; });
    child.on('exit', (code) => {
      log.split(/\r?\n/).filter((line) => line.startsWith('>>')).forEach((line) => console.log(`${script} ${line}`));
      if (code === 0) {
        console.log(`${script} fertig in ${((Date.now() - started) / 1000).toFixed(1)} s`);
        done(log);
      } else fail(new Error(`${script} fehlgeschlagen (${code})\n${log.slice(-4000)}`));
    });
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const targets = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
  const json = await writeJson();
  // Zwei Läufe gleichzeitig: mehr bringt auf einer Grafikeinheit nichts.
  const queue = [...targets];
  await Promise.all([0, 1].map(async () => {
    while (queue.length > 0) await runBlender(`${queue.shift()}.py`, ['--json', json, '--root', ROOT, ...flags]);
  }));
}
