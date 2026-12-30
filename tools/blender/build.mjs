// Baut Modelle und Texturen mit Blender ohne Fenster.
// Aufruf: node tools/blender/build.mjs board dart [--preview] [--sets=stammgast,blitzpost]
// rennen: Pixelbilder von „Turbo 3000“
// dosen: die acht Getränkedosen aus dem Automaten der Spielhalle als Bilderbogen
// hockey: Tisch, Schläger und Puck von „Luftnummer“
// greifer: Kasten, Greifer und Plüschtiere von „Greif zu!“
// flipper: Tisch, Kugelbild und bewegte Teile von „Kometenjagd“
// orden: Bauteile der Orden fürs Spiel und das Sammelbild fürs Menü
// flaechen: Holzschilder und Kacheln für die Menüs
// edart: der Automat mit der Lochscheibe
// nachtschicht: der zweite Automat, ein Sarg mit Fledermausflügeln
// baender: sechs Armbänder fürs Handgelenk
// plan: Lagepläne für „Wohin?“ aus den schon gebauten Räumen, stadt: der Stadtplan dazu
// Räume: room (Kneipe im Match), bar (begehbare Kneipe), einrichtung (kaufbare Stücke für die Bar), halle (Finale im Match), halle-bar (begehbare Halle), spielhalle und spielhalle-bar
import { execFileSync, spawn } from 'node:child_process';
import { availableParallelism, constants, setPriority } from 'node:os';
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import { packGlb } from '../glb.mjs';
import { blenderPath } from './path.mjs';
import { writePlans } from './plan.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '../..');
export const BUILD = join(ROOT, 'assets-src/.build');

/** Schreibt die Maße aus dem Spielcode als JSON, damit Blender nie eigene Zahlen braucht. */
export async function writeJson() {
  const { BOARD_MM, RING_RADII, SEGMENTS, SOFT } = await import('../../src/game/rules/board.ts');
  // Vite löst die Importe ohne Dateiendung auf, die Node allein nicht findet.
  const load = async (file) => (await runnerImport(join(ROOT, 'src/game', file), { configFile: false, logLevel: 'error' })).module;
  const { HOLES, HOLE_R_MM } = await load('rules/holes.ts');
  const soft = { mm: SOFT.mm, rings: SOFT.rings, segments: SEGMENTS, holeR: HOLE_R_MM, holes: HOLES.map(({ x, y }) => [x, y]) };
  const { DART_SETS } = await load('darts/catalogue.ts');
  const { dartForm, BODY_U } = await load('darts/form.ts');
  const { BARREL_RADIUS } = await load('three/dartShape.ts');
  const dart = { BODY_U, BARREL_RADIUS, sets: DART_SETS.map((set) => ({ ...set, form: dartForm(set) })) };
  const { PARTS } = await load('rpg/parts.ts');
  // Jedes Anbauteil steckt für sein Bild an einem schlichten Set.
  const plain = DART_SETS[0];
  const parts = PARTS.map(({ id, kind, look }) => {
    const set = { ...plain, id, ...(look.tip && { tip: { ...plain.tip, shape: look.tip } }), ...(look.shaft && { shaft: { ...plain.shaft, ...look.shaft } }), ...(look.flight && { flight: { ...plain.flight, shape: look.flight } }) };
    return { ...set, kind, plain: plain.id, form: dartForm(set) };
  });
  const { PRINT_IDS, PRINT_MOTIFS, printColours, printOf } = await load('darts/print.ts');
  const hex = (rgb) => `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  const prints = PRINT_IDS.map((id) => {
    const colors = Object.fromEntries(Object.entries(printColours(printOf(id))).map(([key, rgb]) => [key, hex(rgb)]));
    const set = { ...plain, id, flight: { shape: 'standard', motif: PRINT_MOTIFS[id], colors } };
    return { ...set, form: dartForm(set) };
  });
  const table = await load('arcade/flipperTable.ts');
  const { BOX, CHUTE, CLAW } = await load('arcade/greifer.ts');
  const { TABLE } = await load('arcade/hockeyRivals.ts');
  const { SHOTS, SHEET_W, SHEET_H } = await load('arcade/rennBogen.ts');
  const { PLUSH } = await load('arcade/plush.ts');
  const { MEDALS } = await load('album/medals.ts');
  const medals = MEDALS.map(({ id, group, metal, motif }) => ({ id, group, metal, motif }));
  mkdirSync(BUILD, { recursive: true });
  const file = join(BUILD, 'masse.json');
  writeFileSync(file, JSON.stringify({ mm: BOARD_MM, rings: RING_RADII, segments: SEGMENTS, soft, dart: { ...dart, parts, prints }, medals, flipper: { ...table }, greifer: { BOX, CHUTE, CLAW, PLUSH }, hockey: { ...TABLE }, rennen: { shots: SHOTS, w: SHEET_W, h: SHEET_H } }, null, 1));
  return { file, sets: DART_SETS.map(({ id }) => id) };
}

/** Höchstens zwei Läufe zugleich, zusammen mit der halben Kernzahl. */
const THREADS = Math.max(2, Math.floor(availableParallelism() / 4));

/** Geänderte Dateien unter public/assets, ohne die englischen. */
const changed = () => execFileSync('git', ['status', '--porcelain', '--', 'public/assets'], { cwd: ROOT, encoding: 'utf8' }).split('\n').map((line) => line.slice(3).trim()).filter((file) => file && !file.startsWith('public/assets/en'));

/** Schreibt für das Spiel auf, was es unter public/assets/en gibt. */
export const writeEnglishList = () => {
  const base = join(ROOT, 'public/assets/en');
  const files = readdirSync(base, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => relative(base, join(entry.parentPath, entry.name)).replaceAll('\\', '/')).sort();
  writeFileSync(join(ROOT, 'src/i18n/englishAssets.ts'), `/** Dateien, die es unter public/assets/en noch einmal mit englischer Schrift gibt. Geschrieben von \`tools/blender/build.mjs --en\`. */
export const ENGLISH_ASSETS: ReadonlySet<string> = new Set([
${files.map((file) => `  '${file}'`).join(',\n')}
]);
`);
};

export function runBlender(script, args = []) {
  return new Promise((done, fail) => {
    const started = Date.now();
    const child = spawn(blenderPath(), [
      '--background', '--threads', String(THREADS), '--factory-startup', '--python-exit-code', '1', '--python', join(here, script), '--', ...args
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    // Der Rechner soll beim Bauen bedienbar bleiben. BLENDER_NORMAL=1 hilft, wenn er schon anderweitig ausgelastet ist.
    if (child.pid && !process.env.BLENDER_NORMAL) setPriority(child.pid, constants.priority.PRIORITY_BELOW_NORMAL);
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
  // --en baut dasselbe mit englischen Schildern. Das Ergebnis landet unter public/assets/en, die deutschen Dateien bleiben, wie sie sind.
  const isEnglish = flags.includes('--en');
  if (isEnglish) {
    flags.splice(flags.indexOf('--en'), 1);
    if (changed().length > 0) throw new Error(`Erst committen, sonst ginge das verloren:\n${changed().join('\n')}`);
    process.env.DART_SPRACHE = 'en';
  }
  const { file: json, sets } = await writeJson();
  if (targets.includes('plan') || targets.includes('stadt')) writePlans(ROOT, BUILD, (await runnerImport(join(ROOT, 'src/game/bar/roomPlan.ts'), { configFile: false, logLevel: 'error' })).module);
  // Die Dart-Sets teilen sich auf beide Läufe auf, sofern keine einzelnen verlangt sind.
  const halves = [0, 1].map((half) => ['dart', `--sets=${sets.filter((_, i) => i % 2 === half).join()}`]);
  const queue = targets.flatMap((name) => {
    if (name === 'bar') return [['room', '--bar']];
    if (name === 'halle-bar') return [['halle', '--bar']];
    if (name === 'palast-bar') return [['palast', '--bar']];
    if (name === 'spielhalle-bar') return [['spielhalle', '--bar']];
    if (name === 'hafen-bar') return [['hafen', '--bar']];
    if (name === 'einrichtung') return [['room', '--bar', '--einrichtung']];
    return name === 'dart' && !flags.some((flag) => flag.startsWith('--sets') || flag === '--teile' || flag === '--druck') ? halves : [[name]];
  });
  await Promise.all([0, 1].map(async () => {
    while (queue.length > 0) {
      const [name, ...extra] = queue.shift();
      await runBlender(`${name}.py`, ['--json', json, '--root', ROOT, ...flags, ...extra]);
    }
  }));
  // Schon gepackte Dateien bleiben unberührt.
  for (const folder of ['arcade', 'baender', 'board', 'orden', 'room', 'uebung']) {
    const at = join(ROOT, 'public/assets', folder);
    for (const file of readdirSync(at)) if (file.endsWith('.glb')) packGlb(join(at, file));
  }
  if (targets.includes('dart') && !flags.includes('--leiste') && !flags.includes('--teile') && !flags.includes('--druck')) await runBlender('dart.py', ['--json', json, '--root', ROOT, '--sheet']);
  if (isEnglish) {
    for (const file of changed()) {
      const to = join(ROOT, file.replace('public/assets', 'public/assets/en'));
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(join(ROOT, file), to);
      execFileSync('git', ['checkout', '--', file], { cwd: ROOT });
      console.log('englisch', file);
    }
    writeEnglishList();
  }
}
