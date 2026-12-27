// Rechnet Musik und Klangteppich der Spielhalle selbst aus, ohne fremde Aufnahmen.
// Aufruf über: node tools/audio/clips.mjs neon automaten   Ergebnis: assets-src/klang/neon.wav und automaten.wav
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRng } from '../../src/game/rules/rng.ts';

export const SR = 48000;
export const TAU = 2 * Math.PI;
export const hz = (note) => 440 * 2 ** ((note - 69) / 12);

/** Klingt am Ende etwas nach, steht es wieder am Anfang. So hat die Schleife keine Naht. */
export const ring = (seconds) => {
  const size = Math.round(seconds * SR);
  return { size, l: new Float64Array(size), r: new Float64Array(size) };
};

/** Obertöne nur bis zur halben Abtastrate, sonst pfeift es. */
export const saw = (phase, top) => {
  let sum = 0;
  for (let k = 1; k <= top; k += 1) sum += Math.sin(phase * k) / k;
  return sum * 0.6;
};
const square = (phase, top) => {
  let sum = 0;
  for (let k = 1; k <= top; k += 2) sum += Math.sin(phase * k) / k;
  return sum * 1.1;
};

export const add = (bus, at, seconds, gain, pan, tone) => {
  const start = Math.round(at * SR);
  const n = Math.round(seconds * SR);
  const [left, right] = [gain * Math.cos(((pan + 1) * Math.PI) / 4), gain * Math.sin(((pan + 1) * Math.PI) / 4)];
  for (let i = 0; i < n; i += 1) {
    const v = tone(i / SR, i);
    const k = (((start + i) % bus.size) + bus.size) % bus.size;
    bus.l[k] += v * left;
    bus.r[k] += v * right;
  }
};

/** Tiefpass über die Schleife, zwei Runden, damit der Anfang schon eingeschwungen ist. */
export const lowpass = (data, cutoff) => {
  const a = 1 - Math.exp((-TAU * cutoff) / SR);
  let [x, y] = [0, 0];
  for (let i = 0; i < data.length * 2; i += 1) {
    const k = i % data.length;
    x += a * (data[k] - x);
    y += a * (x - y);
    if (i >= data.length) data[k] = y;
  }
};

export const mixInto = (to, from, gain) => {
  for (let i = 0; i < to.size; i += 1) {
    to.l[i] += from.l[i] * gain;
    to.r[i] += from.r[i] * gain;
  }
};

/** Hall aus Kammfiltern, links und rechts verschieden lang. */
export const reverb = (bus, seconds, gain, damp) => {
  const out = { size: bus.size, l: new Float64Array(bus.size), r: new Float64Array(bus.size) };
  for (const [side, spread] of [['l', 0], ['r', 37]]) {
    for (const length of [1687, 1601, 2053, 2251, 1423, 1187]) {
      const n = length + spread;
      const line = new Float64Array(n);
      const back = 10 ** ((-3 * n) / SR / seconds);
      let low = 0;
      for (let i = 0; i < bus.size * 2; i += 1) {
        const k = i % bus.size;
        const v = line[i % n];
        low += damp * (v - low);
        line[i % n] = (bus.l[k] + bus.r[k]) * 0.5 + low * back;
        if (i >= bus.size) out[side][k] += v / 6;
      }
    }
  }
  mixInto(bus, out, gain);
};

export const wav = (path, bus, rounds) => {
  const n = Math.round(bus.size * rounds);
  let peak = 0;
  for (const side of [bus.l, bus.r]) for (const v of side) peak = Math.max(peak, Math.abs(v));
  const data = Buffer.alloc(44 + n * 4);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + n * 4, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(SR, 24);
  data.writeUInt32LE(SR * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i += 1) {
    const k = i % bus.size;
    data.writeInt16LE(Math.round((bus.l[k] / peak) * 30000), 44 + i * 4);
    data.writeInt16LE(Math.round((bus.r[k] / peak) * 30000), 46 + i * 4);
  }
  writeFileSync(path, data);
};

const BPM = 92;
const BEAT = 60 / BPM;
export const NEON_S = 64 * BEAT;

/** Ruhiger Synthesizer-Pop: 16 Takte, je zwei auf einem Akkord. Erst Fläche und Bass, dann Tonfolge, dann Melodie. */
const neon = () => {
  const rng = createRng(1984);
  const [song, wet, drums] = [ring(NEON_S), ring(NEON_S), ring(NEON_S)];
  const chords = [[45, 60, 64, 67, 71], [41, 60, 64, 65, 69], [48, 60, 64, 67, 74], [43, 59, 62, 67, 71], [45, 60, 64, 67, 71], [41, 60, 64, 65, 69], [38, 60, 62, 65, 69], [40, 59, 62, 64, 68]];
  chords.forEach(([root, ...tones], c) => {
    const at = c * 8 * BEAT;
    tones.forEach((note, i) => {
      for (const [cents, pan] of [[-7, -0.8], [0, 0], [8, 0.8]]) {
        const f = hz(note) * 2 ** (cents / 1200);
        const phase = rng.next() * TAU;
        add(wet, at, 8.6 * BEAT, 0.05, pan, (t) => {
          const swell = Math.min(1, t / 0.9) * Math.min(1, Math.max(0, (8.6 * BEAT - t) / 0.6));
          return swell * saw(phase + TAU * f * t, 5 + Math.round(2 * Math.sin(t * 0.7 + i)));
        });
      }
    });
    for (let k = 0; k < 16; k += 1) {
      const up = k % 8 === 6 ? 12 : k % 8 === 7 ? 7 : 0;
      const f = hz(root - 12 + up + (root < 41 ? 12 : 0));
      add(song, at + (k * BEAT) / 2, BEAT * 0.46, k % 2 ? 0.2 : 0.27, 0, (t) => Math.min(1, t / 0.006) * Math.exp(-t * 5.5) * (saw(TAU * f * t, 7) + 0.7 * Math.sin(TAU * f * t)));
    }
    if (c < 2) return;
    const steps = [0, 2, 1, 3, 2, 0, 3, 1];
    for (let k = 0; k < 32; k += 1) {
      const note = tones[steps[k % 8]] + (k % 16 >= 8 ? 12 : 0);
      const f = hz(note + 12);
      const soft = c < 4 ? 0.6 : 1;
      // Zwei leiser werdende Echos, abwechselnd links und rechts.
      [[0, 1, 0.15], [0.75, 0.42, -0.7], [1.5, 0.2, 0.7]].forEach(([late, gain, pan]) =>
        add(wet, at + (k * BEAT) / 4 + late * BEAT, 0.3, 0.06 * gain * soft, pan, (t) => Math.min(1, t / 0.003) * Math.exp(-t * 13) * square(TAU * f * t, 7)));
    }
  });
  // Melodie über der zweiten Hälfte: Note, Beginn und Länge in Schlägen
  const tune = [[76, 32, 3], [74, 35, 1], [72, 36, 2.5], [71, 38.5, 1.5], [69, 40, 4], [72, 44, 2], [74, 46, 2], [77, 48, 3], [76, 51, 1], [74, 52, 2], [72, 54, 2], [71, 56, 4], [74, 60, 1.5], [71, 61.5, 2.2]];
  for (const [note, from, beats] of tune) {
    const f = hz(note);
    let phase = 0;
    const long = beats * BEAT;
    add(wet, from * BEAT, long + 0.25, 0.13, 0.12, (t) => {
      phase += (TAU * f * (1 + 0.005 * Math.min(1, t / 0.6) * Math.sin(TAU * 5.2 * t))) / SR;
      return Math.min(1, t / 0.05) * Math.min(1, Math.max(0, (long + 0.25 - t) / 0.25)) * (Math.sin(phase) + 0.28 * Math.sin(2 * phase) + 0.12 * Math.sin(3 * phase));
    });
  }
  for (let beat = 0; beat < 64; beat += 1) {
    if (beat % 4 === 0 || beat % 4 === 2 || beat % 16 === 15) {
      let phase = 0;
      add(drums, beat * BEAT, 0.32, 0.55, 0, (t) => {
        phase += (TAU * (46 + 90 * Math.exp(-t * 38))) / SR;
        return Math.exp(-t * 11) * Math.sin(phase);
      });
    }
    if (beat % 4 === 1 || beat % 4 === 3) {
      let low = 0;
      add(drums, beat * BEAT, 0.24, 0.17, 0.05, (t) => {
        low += 0.45 * (rng.next() * 2 - 1 - low);
        return (t < 0.17 ? 1 : Math.exp(-(t - 0.17) * 60)) * Math.exp(-t * 7) * (low * 1.6 + 0.5 * Math.sin(TAU * 186 * t) * Math.exp(-t * 24));
      });
    }
    if (beat >= 8) for (const half of [0, 0.5]) {
      let last = 0;
      add(drums, (beat + half) * BEAT, 0.07, half ? 0.055 : 0.03, 0.35, (t) => {
        const v = rng.next() * 2 - 1;
        const high = v - last;
        last = v;
        return Math.exp(-t * 60) * high;
      });
    }
  }
  for (const side of [wet.l, wet.r]) lowpass(side, 3400);
  for (const side of [song.l, song.r]) lowpass(side, 950);
  reverb(wet, 2.2, 0.5, 0.35);
  // Bei jedem Schlag der Trommel tritt die Fläche kurz zurück.
  for (let i = 0; i < wet.size; i += 1) {
    const since = ((i / SR) % (2 * BEAT)) / BEAT;
    const duck = 1 - 0.38 * Math.exp(-since * 3.2);
    wet.l[i] *= duck;
    wet.r[i] *= duck;
  }
  mixInto(song, wet, 1.5);
  mixInto(song, drums, 0.72);
  return song;
};

export const AUTOMATEN_S = 32;

/** Der Raum lebt: ferne Automaten spielen kurze Melodien, Münzen fallen, Lüfter und Netzteile summen. */
const automaten = () => {
  const rng = createRng(404);
  const [far, near] = [ring(AUTOMATEN_S), ring(AUTOMATEN_S)];
  const scales = [[60, 63, 65, 67, 70, 72], [62, 64, 66, 69, 71, 74], [57, 60, 62, 64, 67, 69], [64, 67, 69, 71, 74, 76]];
  for (let voice = 0; voice < 7; voice += 1) {
    const scale = scales[voice % scales.length];
    const step = [0.125, 0.16, 0.1, 0.2, 0.25, 0.0941, 0.14][voice];
    const pan = [-0.8, 0.5, -0.3, 0.85, 0, -0.6, 0.3][voice];
    let at = rng.next() * 4;
    while (at < AUTOMATEN_S - 2) {
      const count = 4 + Math.floor(rng.next() * 9);
      const kind = Math.floor(rng.next() * 3);
      let spot = Math.floor(rng.next() * scale.length);
      for (let k = 0; k < count; k += 1) {
        spot = Math.min(Math.max(spot + Math.floor(rng.next() * 5) - 2, 0), scale.length - 1);
        const f = hz(scale[spot] + (kind === 1 ? 12 : 0));
        add(far, at + k * step, step * 1.5, 0.1 + 0.05 * rng.next(), pan, (t) => Math.min(1, t / 0.004) * Math.exp(-t * 11) * square(TAU * f * (kind === 2 ? t * (1 + t * 0.9) : t), 5));
      }
      at += count * step + 1.4 + rng.next() * 5;
    }
  }
  // Rutschende Töne wie bei einem Weltraumspiel
  for (let k = 0; k < 9; k += 1) {
    let phase = 0;
    const [high, long] = [900 + rng.next() * 700, 0.25 + rng.next() * 0.3];
    add(far, rng.next() * AUTOMATEN_S, long, 0.09, rng.next() * 1.6 - 0.8, (t) => {
      phase += (TAU * high * Math.exp(-t * 6)) / SR;
      return Math.min(1, t / 0.005) * Math.min(1, (long - t) / 0.05) * square(phase, 3);
    });
  }
  // Münzen im Wechsler
  for (let k = 0; k < 4; k += 1) {
    const start = rng.next() * AUTOMATEN_S;
    for (let c = 0; c < 3 + k; c += 1) {
      const f = 2700 + rng.next() * 1600;
      add(near, start + c * (0.07 + rng.next() * 0.05), 0.35, 0.05, 0.6, (t) => Math.exp(-t * 17) * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.51 * t) + 0.4 * Math.sin(TAU * f * 2.24 * t)));
    }
  }
  for (const side of [far.l, far.r]) lowpass(side, 1500);
  reverb(far, 1.1, 1.1, 0.4);
  // Ganze Schwingungen je Schleife, damit das Summen durchläuft.
  let low = 0;
  add(near, 0, AUTOMATEN_S, 1, 0, (t) => {
    low += 0.02 * (rng.next() * 2 - 1 - low);
    return 0.028 * Math.sin(TAU * 50 * t) + 0.02 * Math.sin(TAU * 100 * t) + 0.007 * Math.sin(TAU * 150 * t + 1) + 0.09 * low;
  });
  mixInto(near, far, 1.3);
  return near;
};

/** Etwas länger als die Schleife, damit der Schnitt überall ansetzen kann. */
export const composeArcade = (dir) => {
  wav(join(dir, 'neon.wav'), neon(), 1.1);
  wav(join(dir, 'automaten.wav'), automaten(), 1.1);
};
