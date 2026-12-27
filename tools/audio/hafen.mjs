// Rechnet Musik und Klangteppich der Hafenkneipe selbst aus, ohne fremde Aufnahmen.
// Aufruf über: node tools/audio/clips.mjs shanty meer   Ergebnis: assets-src/klang/shanty.wav und meer.wav
import { join } from 'node:path';
import { createRng } from '../../src/game/rules/rng.ts';
import { SR, TAU, add, hz, lowpass, mixInto, reverb, ring, saw, wav } from './spielhalle.mjs';

const BEAT = 60 / 88;
export const SHANTY_S = 64 * BEAT;

/** „What shall we do with the drunken sailor“, eine alte Volksweise ohne Urheber. Note, Beginn und Länge in Schlägen. */
const VERSE = [
  [69, 0, 0.5], [69, 0.5, 0.25], [69, 0.75, 0.25], [69, 1, 0.5], [69, 1.5, 0.25], [69, 1.75, 0.25], [69, 2, 0.5], [62, 2.5, 0.5], [65, 3, 0.5], [69, 3.5, 0.5],
  [67, 4, 0.5], [67, 4.5, 0.25], [67, 4.75, 0.25], [67, 5, 0.5], [67, 5.5, 0.25], [67, 5.75, 0.25], [67, 6, 0.5], [60, 6.5, 0.5], [64, 7, 0.5], [67, 7.5, 0.5],
  [69, 8, 0.5], [69, 8.5, 0.25], [69, 8.75, 0.25], [69, 9, 0.5], [69, 9.5, 0.25], [69, 9.75, 0.25], [69, 10, 0.5], [71, 10.5, 0.5], [72, 11, 0.5], [74, 11.5, 0.5],
  [72, 12, 0.5], [69, 12.5, 0.5], [67, 13, 0.5], [64, 13.5, 0.5], [62, 14, 1], [62, 15, 0.9]
];
const CHORUS = [
  [69, 0, 1], [69, 1, 0.75], [69, 1.75, 0.25], [69, 2, 0.5], [62, 2.5, 0.5], [65, 3, 0.5], [69, 3.5, 0.5],
  [67, 4, 1], [67, 5, 0.75], [67, 5.75, 0.25], [67, 6, 0.5], [60, 6.5, 0.5], [64, 7, 0.5], [67, 7.5, 0.5],
  [69, 8, 1], [69, 9, 0.75], [69, 9.75, 0.25], [69, 10, 0.5], [71, 10.5, 0.5], [72, 11, 0.5], [74, 11.5, 0.5],
  [72, 12, 0.5], [69, 12.5, 0.5], [67, 13, 0.5], [64, 13.5, 0.5], [62, 14, 1.9]
];
/** Je zwei Schläge ein Akkord: Bass und drei Töne darüber. */
const DM = [38, 57, 62, 65];
const C = [36, 55, 60, 64];
const CHORDS = [DM, DM, C, C, DM, DM, C, DM];

/** Zwei leicht verstimmte Zungen, dazu der Balg, der nie ganz gleichmäßig drückt. */
const reed = (bus, at, seconds, note, gain, pan, rng, top = 9) => {
  const f = hz(note);
  const [a, b, wind] = [rng.next() * TAU, rng.next() * TAU, rng.next() * TAU];
  const long = seconds + 0.09;
  add(bus, at, long, gain, pan, (t) => {
    const press = Math.min(1, t / 0.035) * Math.min(1, Math.max(0, (long - t) / 0.09)) * (1 + 0.07 * Math.sin(wind + TAU * 0.9 * t));
    return press * (saw(a + TAU * f * 1.0028 * t, top) + 0.85 * saw(b + TAU * f * 0.9972 * t, top) + 0.25 * saw(a + TAU * f * 2 * t, 4));
  });
};

const shanty = () => {
  const rng = createRng(1848);
  const [song, low] = [ring(SHANTY_S), ring(SHANTY_S)];
  for (let part = 0; part < 4; part += 1) {
    const from = part * 16;
    // Beim ersten Mal spielt die Melodie allein tief, danach kommt eine zweite Stimme dazu.
    for (const [note, at, beats] of part % 2 === 0 ? VERSE : CHORUS) {
      const late = at % 0.5 === 0.25 ? 0.04 : 0;
      const when = (from + at + late) * BEAT + rng.next() * 0.012;
      reed(song, when, beats * BEAT * 0.9, note, 0.13, 0.12, rng);
      if (part >= 1) reed(song, when + 0.008, beats * BEAT * 0.88, note === 71 ? 67 : note - (note % 12 === 0 || note % 12 === 5 ? 3 : 4) + (note % 12 === 2 ? 1 : 0), 0.055, -0.3, rng, 6);
    }
    CHORDS.forEach(([root, ...tones], k) => {
      for (const half of [0, 1]) {
        const beat = from + k * 2 + half;
        const f = hz(root + (half ? 7 : 0));
        // Gezupfter Bass auf dem Schlag, der Akkord dazwischen
        add(low, beat * BEAT, BEAT * 0.9, 0.42, -0.1, (t) => Math.min(1, t / 0.006) * Math.exp(-t * 4.6) * (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 7) + 0.2 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 12)));
        for (const tone of tones) reed(song, (beat + 0.5) * BEAT, BEAT * 0.24, tone, 0.042, -0.45, rng, 6);
      }
      // Ein Stiefel klopft mit.
      let dull = 0;
      add(low, (from + k * 2 + 1) * BEAT, 0.12, 0.5, 0.35, (t) => {
        dull += 0.05 * (rng.next() * 2 - 1 - dull);
        return Math.exp(-t * 34) * (dull * 3 + 0.5 * Math.sin(TAU * 84 * t));
      });
    });
  }
  for (const side of [song.l, song.r]) lowpass(side, 3000);
  reverb(song, 0.9, 0.5, 0.4);
  mixInto(song, low, 0.8);
  return song;
};

export const MEER_S = 32;

/** Wellen schlagen an den Rumpf, Regen am Fenster, Holz arbeitet, draußen läutet eine Boje. */
const meer = () => {
  const rng = createRng(77);
  const [bus, rain, wood] = [ring(MEER_S), ring(MEER_S), ring(MEER_S)];
  const noise = (into, gain) => {
    for (let i = 0; i < into.size; i += 1) {
      into.l[i] += gain * (rng.next() * 2 - 1);
      into.r[i] += gain * (rng.next() * 2 - 1);
    }
  };
  noise(bus, 1);
  for (const side of [bus.l, bus.r]) lowpass(side, 420);
  // Ganze Wellen je Schleife: eine lange alle acht Sekunden, dazwischen kürzere.
  for (let i = 0; i < bus.size; i += 1) {
    const t = i / SR;
    const wave = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin((TAU * 4 * t) / MEER_S)) ** 2 + 0.35 * (0.5 + 0.5 * Math.sin((TAU * 7 * t) / MEER_S + 1)) ** 3;
    bus.l[i] *= wave * 5;
    bus.r[i] *= wave * 5;
  }
  noise(rain, 1);
  const dull = { l: Float64Array.from(rain.l), r: Float64Array.from(rain.r) };
  for (const key of ['l', 'r']) {
    lowpass(rain[key], 5200);
    lowpass(dull[key], 1700);
    for (let i = 0; i < rain.size; i += 1) rain[key][i] = (rain[key][i] - dull[key][i]) * (0.8 + 0.2 * Math.sin((TAU * 3 * i) / rain.size));
  }
  for (let k = 0; k < 150; k += 1) {
    const f = 1500 + rng.next() * 2300;
    add(rain, rng.next() * MEER_S, 0.03, 0.12 + 0.25 * rng.next(), rng.next() * 1.4 - 0.2, (t) => Math.exp(-t * 210) * Math.sin(TAU * f * t));
  }
  // Knarren: viele kleine Rucke, die erst schneller und dann langsamer kommen
  for (const at of [3.1, 9.4, 17.8, 21.9, 28.6]) {
    const [pan, base] = [rng.next() * 1.6 - 0.8, 210 + rng.next() * 160];
    let when = at;
    for (let k = 0; k < 26; k += 1) {
      const f = base * (1 + 0.25 * Math.sin((k / 26) * Math.PI));
      add(wood, when, 0.05, 0.1 * Math.sin(((k + 1) / 27) * Math.PI), pan, (t) => Math.exp(-t * 85) * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 2.3 * t)));
      when += 0.02 + 0.03 * Math.abs(k / 26 - 0.5) + rng.next() * 0.012;
    }
  }
  for (const [at, gain] of [[6.2, 1], [7.7, 0.6], [22.4, 0.9], [24.3, 0.7], [25.1, 0.4]]) {
    add(wood, at, 3.2, 0.05 * gain, 0.75, (t) => Math.min(1, t / 0.004) * Math.exp(-t * 1.5) * (Math.sin(TAU * 523 * t) + 0.5 * Math.sin(TAU * 1254 * t) * Math.exp(-t * 3) + 0.4 * Math.sin(TAU * 263 * t)));
  }
  reverb(wood, 1.1, 0.7, 0.4);
  mixInto(bus, rain, 0.3);
  mixInto(bus, wood, 1.5);
  return bus;
};

/** Etwas länger als die Schleife, damit der Schnitt überall ansetzen kann. */
export const composeHarbour = (dir) => {
  wav(join(dir, 'shanty.wav'), shanty(), 1.1);
  wav(join(dir, 'meer.wav'), meer(), 1.1);
};
