// Schreibt alle Klänge als WAV zum Anhören und misst sie.
// Aufruf: node tools/audio/render.mjs   Ergebnis: assets-src/.build/klang
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOUNDS, SOUND_IDS, SPACES, bake, roomImpulse, variantSeed } from '../../src/game/audio/synth.ts';
import { createRng } from '../../src/game/rules/rng.ts';
import { centroid, decayMs, peakOf, share } from '../../tests/spectrum.ts';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets-src/.build/klang');

const wav = (samples, sr) => {
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(sr, 24);
  data.writeUInt32LE(sr * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return data;
};

/** Mischt den Raumhall so dazu wie AudioBus.ts, samt der Pegelanpassung des Browsers. */
const inPub = (samples, sr) => {
  const impulse = bake(roomImpulse(createRng(1), sr, SPACES.pub.rt60));
  const rms = Math.sqrt(impulse.reduce((sum, v) => sum + v * v, 0) / impulse.length);
  const wet = (SPACES.pub.wet * 0.00125 * (44100 / sr)) / rms;
  const mixed = new Float32Array(samples.length + impulse.length);
  mixed.set(samples);
  for (let i = 0; i < samples.length; i += 1) {
    if (samples[i] === 0) continue;
    for (let k = 0; k < impulse.length; k += 1) mixed[i + k] += samples[i] * impulse[k] * wet;
  }
  return mixed;
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const rows = {};
let bytes = 0;
for (const id of SOUND_IDS) {
  const { rate, variants, create } = SOUNDS[id];
  const pause = new Float32Array(rate * 0.45);
  const row = [];
  for (let v = 0; v < variants; v += 1) {
    const started = performance.now();
    const samples = bake(create(createRng(variantSeed(id, v)), rate));
    const ms = performance.now() - started;
    bytes += samples.byteLength;
    writeFileSync(join(OUT, `${id}-${v + 1}.wav`), wav(samples, rate));
    row.push({ samples, ms });
  }
  // Alle Varianten hintereinander, so fallen Wiederholungen am ehesten auf.
  const chain = row.flatMap(({ samples }) => [...samples, ...pause]);
  writeFileSync(join(OUT, `_alle-${id}.wav`), wav(Float32Array.from(chain), rate));
  const mean = (fn) => row.reduce((sum, r) => sum + fn(r.samples), 0) / row.length;
  rows[id] = {
    Varianten: variants,
    'Schwerpunkt Hz': Math.round(mean((s) => centroid(s, rate))),
    '<200 %': Math.round(100 * mean((s) => share(s, rate, 0, 200))),
    '300-900 %': Math.round(100 * mean((s) => share(s, rate, 300, 900))),
    '>1500 %': +(100 * mean((s) => share(s, rate, 1500, 2e4))).toFixed(1),
    'Abklingen -20 dB ms': Math.round(mean((s) => decayMs(s, rate))),
    'Abklingen -40 dB ms': Math.round(mean((s) => decayMs(s, rate, 40))),
    Spitze: +mean(peakOf).toFixed(2),
    'max. Rechenzeit ms': +Math.max(...row.map((r) => r.ms)).toFixed(2)
  };
}
for (const [name, rt60] of [['kneipe', SPACES.pub.rt60], ['arena', SPACES.arena.rt60]]) {
  writeFileSync(join(OUT, `raum-${name}.wav`), wav(bake(roomImpulse(createRng(1), 48000, rt60)), 48000));
}
const pub = ['thud', 'wire', 'nextToDart', 'bounce', 'numberRing', 'wall'].flatMap((id) => {
  const { rate, create } = SOUNDS[id];
  return [...inPub(bake(create(createRng(variantSeed(id, 0)), rate)), rate), ...new Float32Array(rate * 0.3)];
});
writeFileSync(join(OUT, '_einschlaege-in-der-kneipe.wav'), wav(Float32Array.from(pub), SOUNDS.thud.rate));
console.table(rows);
console.log(`${(bytes / 1e6).toFixed(2)} MB im Speicher, WAV-Dateien in ${OUT}`);
