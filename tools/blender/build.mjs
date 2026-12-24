// Baut Modelle und Texturen mit Blender ohne Fenster.
// Aufruf: node tools/blender/build.mjs board dart [--preview]
import { spawn } from 'node:child_process';
import { availableParallelism, constants, setPriority } from 'node:os';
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

/** Höchstens zwei Läufe zugleich, zusammen mit der halben Kernzahl. */
const THREADS = Math.max(2, Math.floor(availableParallelism() / 4));

export function runBlender(script, args = []) {
  return new Promise((done, fail) => {
    const started = Date.now();
    const child = spawn(blenderPath(), [
      '--background', '--threads', String(THREADS), '--factory-startup', '--python-exit-code', '1', '--python', join(here, script), '--', ...args
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    // Der Rechner soll beim Bauen bedienbar bleiben.
    if (child.pid) setPriority(child.pid, constants.priority.PRIORITY_BELOW_NORMAL);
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
  const queue = [...targets];
  await Promise.all([0, 1].map(async () => {
    while (queue.length > 0) await runBlender(`${queue.shift()}.py`, ['--json', json, '--root', ROOT, ...flags]);
  }));
}
