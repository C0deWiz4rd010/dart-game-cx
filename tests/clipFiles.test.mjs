import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import clips from '../src/game/audio/clips.json';

const at = (id) => readFileSync(new URL(`../public/assets/klang/${id}.mp3`, import.meta.url));
const KBIT = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };

/** Zählt die Rahmen einer MP3 und liefert Dauer und Abtastrate. */
const measure = (file) => {
  let pos = file.toString('latin1', 0, 3) === 'ID3' ? 10 + file.subarray(6, 10).reduce((sum, byte) => sum * 128 + byte, 0) : 0;
  let samples = 0;
  let rate = 0;
  while (pos + 4 <= file.length && file[pos] === 0xff && (file[pos + 1] & 0xe0) === 0xe0) {
    const version = (file[pos + 1] >> 3) & 3;
    const one = version === 3;
    rate = [44100, 48000, 32000][(file[pos + 2] >> 2) & 3] / (one ? 1 : 2);
    const kbit = KBIT[one ? 1 : 2][file[pos + 2] >> 4];
    samples += one ? 1152 : 576;
    pos += Math.floor(((one ? 144 : 72) * kbit * 1000) / rate) + ((file[pos + 2] >> 1) & 1);
  }
  return { seconds: samples / rate, rate };
};

describe('Klangdateien', () => {
  it('alle beschriebenen Dateien sind da, und zusammen bleiben sie unter 2,7 MB', () => {
    const folder = new URL('../public/assets/klang/', import.meta.url);
    expect(readdirSync(folder).sort()).toEqual(Object.keys(clips).map((id) => `${id}.mp3`).sort());
    expect(Object.keys(clips).reduce((sum, id) => sum + at(id).length, 0)).toBeLessThan(2_700_000);
  });

  it('jede Datei hat die genannte Abtastrate, und Schleifen reichen über beide Sprungstellen hinaus', () => {
    for (const [id, { rate, lead = 0, period = 0 }] of Object.entries(clips)) {
      const file = measure(at(id));
      expect(file.rate, id).toBe(rate);
      expect(file.seconds, id).toBeGreaterThan(0.3);
      if (period) expect(file.seconds, id).toBeGreaterThanOrEqual(period + 2 * lead);
    }
  });
});
