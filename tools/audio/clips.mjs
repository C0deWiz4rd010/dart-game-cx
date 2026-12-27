// Schneidet und verkleinert die geladenen Klänge und schreibt ihre Zeiten für das Spiel.
// Aufruf: node tools/audio/clips.mjs [neon automaten …]   Ohne Namen alle. Ergebnis: public/assets/klang/*.mp3 und src/game/audio/clips.json
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBlender } from '../blender/build.mjs';
import { MEER_S, SHANTY_S, composeHarbour } from './hafen.mjs';
import { AUTOMATEN_S, NEON_S, composeArcade } from './spielhalle.mjs';
import { BLASMUSIK_S, composeTent } from './zelt.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const FROM = join(ROOT, 'assets-src/klang');
const TO = join(ROOT, 'public/assets/klang');

const TIMES = join(ROOT, 'src/game/audio/clips.json');

/**
 * `from` und `loop` in Sekunden. Bei Musik sind es ganze Takte: 32 bei 110 und 40 bei 170 Schlägen je Minute.
 * `blend` ist die Überblendung an der Naht, `db` die mittlere Lautstärke, `peak` die Spitze bei Einzelklängen.
 */
const ALL = {
  kneipe: { url: 'https://commons.wikimedia.org/wiki/File:Sidewalk_Shade_-_slower_(ISRC_USUAN1200104).mp3', sha: '5873be42a761', from: 90.08, loop: 69.8182, blend: 0.05, rate: 24000, channels: 2, kbit: 64, db: -18 },
  finale: { url: 'https://commons.wikimedia.org/wiki/File:Exhilarate_(ISRC_USUAN1300028).mp3', sha: '3e50c832e073', from: 10.65, loop: 56.4706, blend: 0.05, rate: 24000, channels: 2, kbit: 80, db: -18 },
  stimmen: { url: 'https://bigsoundbank.com/crowd-of-50-60-people-1-s3515.html', sha: 'fe32b490d9e0', from: 14, loop: 24, blend: 2, rate: 24000, channels: 1, kbit: 40, db: -24 },
  jubel: { url: 'https://bigsoundbank.com/shouts-and-applauses-of-teens-2-s0237.html', sha: '95a4f366d867', from: 0, seconds: 4.4, fade: 0.7, rate: 32000, channels: 1, kbit: 56, peak: 0.9 },
  glas: { url: 'https://bigsoundbank.com/cheers-table-glass-1-s1323.html', sha: 'e8b5102e474c', from: 0, seconds: 0.43, fade: 0.05, rate: 44100, channels: 1, kbit: 64, peak: 0.8 },
  // Selbst gerechnet, siehe spielhalle.mjs
  neon: { own: true, from: 0, loop: NEON_S, blend: 0.02, rate: 24000, channels: 2, kbit: 64, db: -18 },
  automaten: { own: true, from: 0, loop: AUTOMATEN_S, blend: 0.02, rate: 22050, channels: 1, kbit: 40, db: -25 },
  // Ebenso, siehe hafen.mjs
  shanty: { own: true, from: 0, loop: SHANTY_S, blend: 0.02, rate: 24000, channels: 2, kbit: 48, db: -19 },
  meer: { own: true, from: 0, loop: MEER_S, blend: 0.02, rate: 22050, channels: 1, kbit: 40, db: -25 },
  // Und zelt.mjs
  blasmusik: { own: true, from: 0, loop: BLASMUSIK_S, blend: 0.02, rate: 24000, channels: 2, kbit: 48, db: -19 }
};
const names = process.argv.slice(2);
const CLIPS = Object.fromEntries(Object.entries(ALL).filter(([id]) => names.length === 0 || names.includes(id)));

mkdirSync(FROM, { recursive: true });
if (CLIPS.neon || CLIPS.automaten) composeArcade(FROM);
if (CLIPS.shanty || CLIPS.meer) composeHarbour(FROM);
if (CLIPS.blasmusik) composeTent(FROM);
for (const [id, { url, sha, own }] of Object.entries(CLIPS)) {
  if (own) continue;
  const file = join(FROM, `${id}.mp3`);
  if (!existsSync(file)) throw new Error(`${file} fehlt. Zu laden von ${url}`);
  if (!createHash('sha256').update(readFileSync(file)).digest('hex').startsWith(sha)) throw new Error(`${file} ist nicht die geprüfte Datei von ${url}`);
}
mkdirSync(TO, { recursive: true });
const log = await runBlender('../audio/clips.py', [JSON.stringify(CLIPS), FROM, TO]);
const times = JSON.parse(log.match(/^>> ZEITEN (.*)$/m)[1]);
const known = existsSync(TIMES) ? JSON.parse(readFileSync(TIMES, 'utf8')) : {};
writeFileSync(TIMES, `${JSON.stringify({ ...known, ...times }, null, 2)}\n`);
const size = Object.keys(CLIPS).reduce((sum, id) => sum + statSync(join(TO, `${id}.mp3`)).size, 0) / 1024;
console.log(`${size.toFixed(0)} KB im Spiel`);
