// Rechnet die Blaskapelle fürs Festzelt selbst aus, ohne fremde Aufnahmen.
// Aufruf über: node tools/audio/clips.mjs blasmusik   Ergebnis: assets-src/klang/blasmusik.wav
import { join } from 'node:path';
import { createRng } from '../../src/game/rules/rng.ts';
import { TAU, add, hz, lowpass, mixInto, reverb, ring, wav } from './spielhalle.mjs';

const BEAT = 60 / 172;
export const BLASMUSIK_S = 144 * BEAT;

/** „O du lieber Augustin“, eine alte Wiener Volksweise ohne Urheber. Note, Beginn und Länge in Schlägen, notiert in C. */
const LINE = [[67, 0, 1.5], [69, 1.5, 0.5], [67, 2, 0.5], [65, 2.5, 0.5], [64, 3, 1], [60, 4, 1], [60, 5, 1]];
const LOW = [[62, 0, 1], [55, 1, 1], [55, 2, 1], [64, 3, 1], [60, 4, 1], [60, 5, 1]];
const END = [[62, 0, 1], [55, 1, 1], [55, 2, 1], [60, 3, 2.6]];
const shift = (notes, by) => notes.map(([note, at, beats]) => [note, at + by, beats]);
const AUGUSTIN = [LINE, LOW, LINE, END, LOW, LOW, LINE, END].flatMap((part, i) => shift(part, i * 6));
/** Der Mittelteil ist eigens dafür geschrieben, eine Quarte höher. */
const TRIO = [
  [72, 2], [69, 1], [72, 2], [77, 1], [76, 2], [74, 1], [72, 3], [70, 2], [67, 1], [70, 2], [76, 1], [74, 2], [72, 1], [69, 3],
  [72, 2], [69, 1], [72, 2], [75, 1], [74, 2], [77, 1], [74, 3], [72, 2], [77, 1], [76, 1], [74, 1], [76, 1], [77, 3], [77, 1.5], [0, 1.5]
].reduce(({ at, notes }, [note, beats]) => ({ at: at + beats, notes: note ? [...notes, [note, at, beats]] : notes }), { at: 0, notes: [] }).notes;

/** Je Takt ein Akkord: Tuba und drei Töne darüber. */
const C = [36, 60, 64, 67];
const G = [31, 59, 62, 65];
const F = [41, 60, 65, 69];
const C7 = [36, 58, 64, 67];
const F7 = [41, 60, 63, 69];
const B = [34, 58, 62, 65];
const FIRST = [C, C, G, C, C, C, G, C, G, C, G, C, C, C, G, C];
const SECOND = [F, F, C7, C7, C7, C7, F, F, F, F7, B, B, F, C7, F, F];
/** Alles einen Ton tiefer, B-Dur liegt Blechbläsern. */
const KEY = -2;

/** Blech: Je kräftiger geblasen wird, desto heller. Der Ton rutscht am Anfang kurz hinein. */
const brass = (bus, at, seconds, note, gain, pan, rng, { top = 9, attack = 0.024, dark = 0.8 } = {}) => {
  const f = hz(note + KEY) * (1 + (rng.next() - 0.5) * 0.004);
  const [off, wobble] = [rng.next() * TAU, rng.next() * TAU];
  const long = seconds + 0.06;
  add(bus, at + rng.next() * 0.01, long, gain, pan, (t) => {
    const blow = Math.min(1, t / attack) * Math.min(1, Math.max(0, long - t) / 0.06) * (0.78 + 0.22 * Math.exp(-t * 8));
    const phase = off + TAU * f * (t - 0.01 * Math.exp(-t * 34)) + 0.045 * Math.sin(wobble + TAU * 5.2 * t) * Math.min(1, t * 2.4);
    let v = 0;
    for (let k = 1; k <= top; k += 1) v += (Math.sin(phase * k) / k ** dark) * Math.min(1, blow * (top + 1 - k) * 0.24);
    return v * blow;
  });
};
/** Klarinette: nur ungerade Obertöne, das klingt hohl und spitzbübisch. */
const clarinet = (bus, at, seconds, note, gain, pan, rng) => {
  const f = hz(note + KEY);
  const off = rng.next() * TAU;
  add(bus, at + rng.next() * 0.01, seconds + 0.04, gain, pan, (t) => {
    const blow = Math.min(1, t / 0.018) * Math.min(1, Math.max(0, seconds + 0.04 - t) / 0.04);
    const phase = off + TAU * f * t + 0.03 * Math.sin(TAU * 5.8 * t);
    return blow * (Math.sin(phase) + 0.42 * Math.sin(3 * phase) + 0.2 * Math.sin(5 * phase) + 0.07 * Math.sin(2 * phase));
  });
};

const blasmusik = () => {
  const rng = createRng(1679);
  const [song, low, drums] = [ring(BLASMUSIK_S), ring(BLASMUSIK_S), ring(BLASMUSIK_S)];
  [[AUGUSTIN, FIRST], [TRIO, SECOND], [AUGUSTIN, FIRST]].forEach(([tune, chords], part) => {
    const from = part * 48;
    for (const [note, at, beats] of tune) {
      const [when, long] = [(from + at) * BEAT, beats * BEAT * 0.84];
      // Im Trio führt die Klarinette, sonst die Trompete. Beim letzten Mal spielen alle.
      if (part !== 1) brass(song, when, long, note + 12, 0.075, 0.15, rng);
      const [, ...tones] = chords[Math.floor(at / 3)];
      const under = [...tones, ...tones.map((tone) => tone - 12)].filter((tone) => tone < note - 2).reduce((best, tone) => Math.max(best, tone), 0);
      if (part >= 1) brass(song, when, long, (part === 1 ? under : under + 12) || note, 0.05, -0.25, rng, { top: 7 });
      if (part >= 1) clarinet(song, when, long, note + (part === 1 ? 0 : 24), part === 1 ? 0.13 : 0.035, 0.4, rng);
      // Triller auf langen Tönen, wenn alle spielen
      if (part === 2 && beats > 2) for (let k = 0; k < 8; k += 1) clarinet(song, when + k * BEAT * 0.25, BEAT * 0.2, note + 24 + (k % 2) * 2, 0.03, 0.55, rng);
    }
    chords.forEach(([root, ...tones], bar) => {
      const at = (from + bar * 3) * BEAT;
      // Hum …
      brass(low, at, BEAT * 0.72, root + (bar % 2 && root > 35 ? -5 : 0), 0.34, -0.1, rng, { top: 6, attack: 0.03, dark: 1.05 });
      add(drums, at, 0.3, 0.8, 0, (t) => Math.exp(-t * 13) * Math.sin(TAU * (54 * t + 1.7 * (1 - Math.exp(-t * 30)))));
      // … ta ta
      for (const beat of [1, 2]) {
        for (const tone of tones) brass(song, at + beat * BEAT, BEAT * 0.3, tone, 0.036, -0.5, rng, { top: 6 });
        let last = 0;
        add(drums, at + beat * BEAT, 0.09, 0.13, 0.3, (t) => {
          const hiss = rng.next() * 2 - 1;
          const v = hiss - last * 0.6;
          last = hiss;
          return Math.exp(-t * 48) * v;
        });
      }
      if (bar % 8 === 0) {
        let last = 0;
        add(drums, at, 1.1, 0.16, 0.35, (t) => {
          const hiss = rng.next() * 2 - 1;
          const v = hiss - last;
          last = hiss;
          return Math.exp(-t * 4.2) * v;
        });
      }
    });
  });
  for (const side of [song.l, song.r]) lowpass(side, 4200);
  mixInto(song, low, 0.75);
  mixInto(song, drums, 0.42);
  // Zeltplane schluckt viel, ein wenig Raum bleibt.
  reverb(song, 0.8, 0.45, 0.5);
  return song;
};

export const composeTent = (dir) => wav(join(dir, 'blasmusik.wav'), blasmusik(), 1.1);
