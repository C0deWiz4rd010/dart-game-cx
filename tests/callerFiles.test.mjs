import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import table from '../src/game/audio/ansager.json';
import { CALLERS } from '../src/game/audio/caller';
import { canFinish } from '../src/game/rules/checkout';

const folder = new URL('../public/assets/ansager/', import.meta.url);
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** Mit drei Darts nicht zu werfen. */
const IMPOSSIBLE = [163, 166, 169, 172, 173, 175, 176, 178, 179];
const SCORES = range(1, 180).filter((n) => !IMPOSSIBLE.includes(n));
const RESTS = range(2, 170).filter((n) => canFinish(n, 3, 'double'));
/** Bytes je MP3-Rahmen mit 576 Abtastwerten. */
const FRAME = (72 * table.kbit * 1000) / table.rate;

describe('Dateien der Ansager', () => {
  it('zu jeder Stimme gehört genau eine Datei', () => {
    expect(readdirSync(folder).sort()).toEqual(CALLERS.map((id) => `${id}.mp3`).sort());
    expect(Object.keys(table.voices).sort()).toEqual([...CALLERS].sort());
  });

  it.each(CALLERS)('%s kennt jede Punktzahl, jeden Rest und alle Rufe', (voice) => {
    const calls = table.voices[voice];
    const missing = ['null', 'leg', 'match', 'los', 'ruhe', ...SCORES.map(String), ...RESTS.map((n) => `r${n}`)].filter((id) => !calls[id]?.length);
    expect(missing).toEqual([]);
    // Was oft fällt, gibt es mehrfach, sonst klingt es nach Automat.
    for (const id of ['60', '26', '45', '100']) expect(calls[id].length, id).toBeGreaterThan(1);
  });

  it.each(CALLERS)('%s: Die Rufe liegen lückenlos hintereinander und beginnen auf einem Rahmen', (voice) => {
    const file = readFileSync(new URL(`${voice}.mp3`, folder));
    let at = 0;
    for (const [from, size] of Object.values(table.voices[voice]).flat().sort(([a], [b]) => a - b)) {
      expect(from).toBe(at);
      expect([file[from], file[from + 1] & 0xe0]).toEqual([0xff, 0xe0]);
      const seconds = (size * 8) / table.kbit / 1000;
      expect(seconds).toBeGreaterThan(0.4);
      expect(seconds).toBeLessThan(6);
      expect(size % FRAME).toBe(0);
      at += size;
    }
    expect(at).toBe(file.length);
    expect(file.length).toBeLessThan(4_200_000);
  });
});
