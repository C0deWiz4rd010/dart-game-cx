import { describe, expect, it } from 'vitest';
import { impactSounds, semitones, type Impact } from '../src/game/audio/impact';
import { SOUNDS, SOUND_IDS, bake, roomImpulse, variantSeed, type SoundId } from '../src/game/audio/synth';
import { MISS_FIELD, aimPoint, fieldById } from '../src/game/rules/board';
import { createRng } from '../src/game/rules/rng';
import { BARREL_TYPES, throwParams } from '../src/game/throw/dartStats';
import { attackMs, centroid, decayMs, levels, loudness, peakOf, powerSpectrum, share, similarity, tonality } from './spectrum';

const IMPACTS: SoundId[] = ['thud', 'wire', 'bounce', 'nextToDart', 'numberRing', 'wall', 'pull', 'hole', 'slide', 'softBounce', 'foam'];
const render = (id: SoundId, seed: number): Float32Array => bake(SOUNDS[id].create(createRng(seed), SOUNDS[id].rate));
const variantsOf = (id: SoundId): Float32Array[] => Array.from({ length: SOUNDS[id].variants }, (_, v) => render(id, variantSeed(id, v)));
const mean = (values: number[]): number => values.reduce((sum, v) => sum + v, 0) / values.length;
const measure = (id: SoundId, fn: (samples: Float32Array, sr: number) => number): number =>
  mean(variantsOf(id).map((samples) => fn(samples, SOUNDS[id].rate)));

describe('Messwerkzeug', () => {
  it('findet einen reinen Ton und seine Abklingzeit', () => {
    const sr = 32000;
    const tone = Float32Array.from({ length: sr / 2 }, (_, i) => Math.sin((2 * Math.PI * 1000 * i) / sr) * Math.exp(-i / sr / 0.05));
    expect(centroid(tone, sr)).toBeGreaterThan(950);
    expect(centroid(tone, sr)).toBeLessThan(1100);
    expect(share(tone, sr, 900, 1100)).toBeGreaterThan(0.95);
    // 20 dB sind ln(10) Zeitkonstanten.
    expect(Math.abs(decayMs(tone, sr) - 115)).toBeLessThan(8);
    expect(tonality(tone, sr)).toBeGreaterThan(0.85);
    // A-Bewertung ist bei 1 kHz neutral: Effektivwert 0,707 mit dem Abfall über 50 ms.
    expect(Math.abs(loudness(tone, sr) + 6.6)).toBeLessThan(0.5);
  });
});

describe('Alle Klänge', () => {
  it.each(SOUND_IDS)('%s: endlich, nicht übersteuert, ohne Knacken am Rand', (id) => {
    for (let seed = 1; seed <= (SOUNDS[id].variants > 1 ? 50 : 10); seed += 1) {
      const samples = render(id, seed);
      expect(samples.every(Number.isFinite)).toBe(true);
      const peak = peakOf(samples);
      expect(peak).toBeGreaterThan(0.05);
      expect(peak).toBeLessThanOrEqual(0.9001);
      expect(Math.abs(samples[0])).toBeLessThan(1e-6);
      expect(Math.abs(samples[1])).toBeLessThan(0.25 * peak);
      expect(peakOf(samples.slice(-16))).toBeLessThan(0.002);
      expect(Math.abs(mean([...samples]))).toBeLessThan(0.003);
    }
  });

  it('gleicher Startwert ergibt gleiche Werte, auch wenn Schicht für Schicht gerechnet wird', () => {
    for (const id of SOUND_IDS) {
      const track = SOUNDS[id].create(createRng(5), SOUNDS[id].rate);
      expect(track.jobs.length).toBeGreaterThan(2);
      while (track.jobs.length > 0) track.jobs.shift()?.();
      expect(track.out).toEqual(render(id, 5));
    }
  });

  it('jeder Aufprall hat mindestens fünf hörbar verschiedene Varianten', () => {
    for (const id of IMPACTS) {
      const all = variantsOf(id);
      expect(all.length).toBeGreaterThanOrEqual(5);
      const centres = all.map((samples) => centroid(samples, SOUNDS[id].rate));
      expect(Math.max(...centres) / Math.min(...centres), id).toBeGreaterThan(1.05);
      all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(similarity(a, b, SOUNDS[id].rate), id).toBeLessThan(0.92)));
    }
  });
});

describe('Lautstärke', () => {
  const loud = (id: SoundId, from = 0): number => measure(id, (s, sr) => loudness(s, sr, from));

  it('Varianten eines Aufpralls sind fast gleich laut', () => {
    for (const id of IMPACTS) {
      const all = variantsOf(id).map((s) => loudness(s, SOUNDS[id].rate));
      expect(Math.max(...all) - Math.min(...all), id).toBeLessThan(3);
    }
  });

  it('auch auf kleinen Lautsprechern führt der Einschlag, und kein Klang fällt weg', () => {
    for (const from of [0, 600]) {
      expect(loud('thud', from) - loud('whoosh', from)).toBeGreaterThan(7);
      expect(loud('bounce', from) - loud('thud', from)).toBeLessThan(2.5);
      expect(loud('thud', from) - loud('bust', from)).toBeLessThan(7);
    }
  });
});

describe('Einschlag in Sisal', () => {
  const sr = SOUNDS.thud.rate;

  it('dumpf und trocken: Schwerpunkt, Tragband und Abklingen', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const samples = render('thud', seed);
      expect(centroid(samples, sr)).toBeGreaterThan(400);
      expect(centroid(samples, sr)).toBeLessThan(900);
      expect(share(samples, sr, 300, 900)).toBeGreaterThan(0.4);
      expect(share(samples, sr, 0, 200)).toBeLessThan(0.25);
      expect(decayMs(samples, sr, 20, 2)).toBeGreaterThanOrEqual(18);
      expect(decayMs(samples, sr, 20, 2)).toBeLessThanOrEqual(60);
    }
    expect(measure('thud', (s) => share(s, sr, 300, 900))).toBeGreaterThan(0.6);
  });

  it('schlägt sofort zu statt anzuschwellen', () => {
    for (const id of ['thud', 'wire', 'nextToDart', 'numberRing', 'wall'] as const) {
      const at = Array.from({ length: 50 }, (_, i) => attackMs(render(id, i + 1), SOUNDS[id].rate)).sort((a, b) => a - b);
      expect(at[25], id).toBeLessThan(4);
    }
    const late = Array.from({ length: 100 }, (_, i) => attackMs(render('thud', i + 1), sr)).filter((ms) => ms >= 4);
    expect(late.length).toBeLessThan(25);
  });

  it('rauscht wie Fasern, statt wie ein Holzblock zu tönen', () => {
    expect(mean(Array.from({ length: 50 }, (_, i) => tonality(render('thud', i + 1), sr)))).toBeLessThan(0.55);
  });

  it('kein Trommelton: keine einzelne Schwingung beherrscht den Klang', () => {
    for (const samples of variantsOf('thud')) {
      const { hz, power } = powerSpectrum(samples, sr);
      const all = power.reduce((sum, p) => sum + p, 0);
      const width = Math.round(40 / hz);
      let strongest = 0;
      for (let i = 0; i + width < power.length; i += 1) {
        let sum = 0;
        for (let k = i; k < i + width; k += 1) sum += power[k];
        strongest = Math.max(strongest, sum / all);
      }
      expect(strongest).toBeLessThan(0.45);
    }
  });

  it('beginnt mit dem hellen Anriss der Spitze und zittert leise nach', () => {
    const bright = (samples: Float32Array, fromMs: number, toMs: number): number =>
      share(samples.slice((fromMs * sr) / 1000, (toMs * sr) / 1000), sr, 1500, 6000);
    expect(mean(variantsOf('thud').map((s) => bright(s, 0, 2.5)))).toBeGreaterThan(2 * mean(variantsOf('thud').map((s) => bright(s, 5, 40))));
    const late = mean(variantsOf('thud').map((s) => Math.max(...levels(s.slice(sr * 0.06, sr * 0.1), sr)) / peakOf(s)));
    expect(late).toBeGreaterThan(0.0005);
    expect(late).toBeLessThan(0.05);
  });
});

describe('Klänge unterscheiden sich wie ihre Vorbilder', () => {
  const high = (id: SoundId): number => measure(id, (s, sr) => share(s, sr, 2500, 16000));

  it('Metall bringt Höhen, die der reine Einschlag nicht hat', () => {
    const plain = high('thud');
    for (const id of ['wire', 'nextToDart', 'numberRing'] as const) expect(high(id), id).toBeGreaterThan(plain * 1.8);
    expect(measure('wire', (s, sr) => share(s, sr, 300, 900))).toBeGreaterThan(0.3);
    // Das Klacken am Nachbardart muss gegen den dumpfen Schlag hörbar bleiben.
    const metal = (id: SoundId): number => measure(id, (s, sr) => 10 * Math.log10(share(s.slice(sr * 0.001, sr * 0.02), sr, 2500, 16000)));
    expect(metal('nextToDart') - metal('thud')).toBeGreaterThan(5);
  });

  it('Abpraller: heller Draht, Stille, dann zwei bis drei Schläge am Boden', () => {
    const sr = SOUNDS.bounce.rate;
    for (let seed = 1; seed <= 30; seed += 1) {
      const samples = render('bounce', seed);
      expect(share(samples.slice(0, sr * 0.2), sr, 2500, 16000)).toBeGreaterThan(0.7);
      expect(peakOf(samples.slice(sr * 0.25, sr * 0.595))).toBeLessThan(0.01);
      const floor = levels(samples, sr, 5).map((v, i) => ({ v, ms: i * 5 })).filter(({ ms }) => ms >= 590);
      const first = floor.find(({ v }) => v > 0.02);
      // Der gezeichnete Dart braucht aus Scheibenhöhe 0,60 bis 0,66 s bis zum Boden.
      expect(first?.ms).toBeGreaterThanOrEqual(595);
      expect(first?.ms).toBeLessThanOrEqual(665);
    }
  });

  it('Wand ist härter und kürzer, Zahlenring klappert länger als der Einschlag', () => {
    const decay = (id: SoundId): number => measure(id, (s, sr) => decayMs(s, sr, 20, 2));
    expect(decay('wall')).toBeLessThan(decay('thud'));
    expect(decay('numberRing')).toBeGreaterThan(decay('thud'));
    expect(measure('wall', centroid)).toBeGreaterThan(measure('thud', centroid) * 1.3);
  });

  it('Wurfgeräusch ist leise und schwillt an', () => {
    for (const samples of variantsOf('whoosh')) {
      expect(peakOf(samples)).toBeLessThan(0.25);
      const level = levels(samples, SOUNDS.whoosh.rate, 10);
      expect(level.indexOf(Math.max(...level))).toBeGreaterThan(4);
    }
  });

  it.each([0.45, 1.6])('Raumhall klingt in %s s um 60 dB ab und ist dunkel', (rt60) => {
    const sr = 48000;
    const samples = bake(roomImpulse(createRng(1), sr, rt60));
    // Aus dem Abfall von -5 auf -25 dB hochgerechnet (T20), rückwärts aufsummiert nach Schroeder.
    const energy = new Float64Array(samples.length + 1);
    for (let i = samples.length - 1; i >= 0; i -= 1) energy[i] = energy[i + 1] + samples[i] ** 2;
    const from = Math.round(0.04 * sr);
    const at = (db: number): number => energy.findIndex((e, i) => i >= from && e < energy[from] * 10 ** (-db / 10)) / sr;
    const measured = 3 * (at(25) - at(5));
    expect(measured).toBeGreaterThan(rt60 * 0.7);
    expect(measured).toBeLessThan(rt60 * 1.15);
    expect(centroid(samples, sr)).toBeLessThan(1500);
  });
});

describe('Klänge des Automaten', () => {
  it('Kunststoff klackt heller und kürzer als Sisal, Schaumstoff schluckt', () => {
    expect(measure('hole', centroid)).toBeGreaterThan(measure('thud', centroid) * 1.25);
    expect(measure('foam', centroid)).toBeLessThan(measure('hole', centroid) * 0.7);
    // Erst schabt es, dann klackt es: Die Mitte des Klangs liegt später.
    const middle = (id: SoundId): number => measure(id, (s, sr) => s.reduce((sum, v, i) => sum + v * v * i, 0) / s.reduce((sum, v) => sum + v * v, 0) / sr);
    expect(middle('slide')).toBeGreaterThan(middle('hole') + 0.015);
    const loud = (id: SoundId): number => measure(id, (s, sr) => loudness(s, sr));
    expect(Math.abs(loud('hole') - loud('thud'))).toBeLessThan(4);
    // Der Piepser meldet, der Einschlag führt. Abgespielt wird er noch einmal 2,5 dB leiser.
    for (const id of ['beepMiss', 'beepSingle', 'beepDouble', 'beepTriple', 'beepBull'] as const) expect(loud('hole') - loud(id), id).toBeGreaterThan(0);
  });

  it('fällt so lange wie der gezeichnete Pfeil', () => {
    const { rate } = SOUNDS.softBounce;
    for (let seed = 1; seed <= 30; seed += 1) {
      const first = levels(render('softBounce', seed), rate, 5).map((v, i) => ({ v, ms: i * 5 })).find(({ v, ms }) => ms >= 200 && v > 0.02);
      expect(first?.ms).toBeGreaterThanOrEqual(595);
      expect(first?.ms).toBeLessThanOrEqual(665);
    }
  });
});

describe('Wahl des Einschlagklangs', () => {
  const t20 = { kind: 'stuck', field: fieldById('T20'), score: 60, point: aimPoint('T20') } as const;
  const base: Impact = { settled: t20, wireDistanceMm: 5, nearestStuckMm: Infinity, speedMs: 6, weightG: 23 };
  const outside = (r: number): Impact => ({ ...base, settled: { kind: 'stuck', field: MISS_FIELD, score: 0, point: { x: 0, y: r } } });
  const id = (change: Partial<Impact>): SoundId => impactSounds({ ...base, ...change })[0].id;

  it('Lage bestimmt den Klang', () => {
    expect(id({})).toBe('thud');
    expect(id({ wireDistanceMm: 1.1 })).toBe('wire');
    expect(id({ nearestStuckMm: 5.2 })).toBe('nextToDart');
    expect(id({ settled: { ...t20, kind: 'bounce', score: 0 } })).toBe('bounce');
    expect(id({ settled: { kind: 'off', field: MISS_FIELD, score: 0, point: { x: 300, y: 0 } } })).toBe('wall');
    expect(id(outside(198))).toBe('numberRing');
    expect(id(outside(178))).toBe('thud');
  });

  it('am Automaten entscheiden Loch, Steg und Schaumstoff, dazu piept der Ring', () => {
    const soft = (change: Partial<Impact>): SoundId[] => impactSounds({ ...base, board: 'soft', wireDistanceMm: 1, ...change }).map((sound) => sound.id);
    const on = (field: Parameters<typeof fieldById>[0]) => ({ settled: { ...t20, field: fieldById(field) } });
    expect(soft({})).toEqual(['hole', 'beepTriple']);
    expect(soft({ settled: { ...t20, slid: true } })).toEqual(['slide', 'beepTriple']);
    expect(soft({ nearestStuckMm: 5 })[0]).toBe('nextToDart');
    expect(soft(on('S5'))[1]).toBe('beepSingle');
    expect(soft(on('D16'))[1]).toBe('beepDouble');
    expect(soft(on('D25'))[1]).toBe('beepBull');
    expect(soft({ settled: { ...t20, kind: 'bounce', score: 0 } })).toEqual(['softBounce', 'beepMiss']);
    expect(soft({ settled: { ...t20, field: MISS_FIELD, score: 0 } })).toEqual(['foam', 'beepMiss']);
    expect(soft({ settled: { ...t20, kind: 'off', field: MISS_FIELD, score: 0 } })).toEqual(['wall', 'beepMiss']);
  });

  it('schneller ist lauter und etwas heller, schwerer ist tiefer, nie unnatürlich', () => {
    const at = (speedMs: number, weightG: number) => impactSounds({ ...base, speedMs, weightG })[0];
    expect(at(7, 23).gain).toBeGreaterThan(at(5.6, 23).gain);
    expect(at(7, 23).rate).toBeGreaterThan(at(5.6, 23).rate);
    expect(at(6, 27).rate).toBeLessThan(at(6, 20).rate);
    for (const speed of [0, 3, 6, 9, 30]) {
      for (const weight of [10, 18, 28, 60]) {
        const { gain, rate } = at(speed, weight);
        expect(gain).toBeGreaterThanOrEqual(0.45);
        expect(gain).toBeLessThanOrEqual(1.05);
        expect(rate).toBeGreaterThanOrEqual(0.92);
        expect(rate).toBeLessThanOrEqual(1.08);
      }
    }
  });

  it('die Barrels klingen hörbar verschieden laut', () => {
    const gains = BARREL_TYPES.map(({ stats }) => impactSounds({ ...base, speedMs: throwParams(stats).speedMs, weightG: stats.weightG })[0].gain);
    expect(20 * Math.log10(Math.max(...gains) / Math.min(...gains))).toBeGreaterThan(2.5);
    // Keiner darf an der Grenze kleben, sonst verschwindet sein Unterschied.
    for (const gain of gains) expect(gain).toBeLessThan(1.05);
  });

  it('der Abpraller läuft in fester Geschwindigkeit, passend zum gezeichneten Fall', () => {
    expect(impactSounds({ ...base, speedMs: 8, weightG: 20, settled: { ...t20, kind: 'bounce', score: 0 } })[0].rate).toBe(1);
  });

  it('Serie steigt als eigene leise Schicht um zwei Halbtöne bis höchstens sechs', () => {
    const layer = (strongStreak: number) => impactSounds({ ...base, strongStreak });
    expect([1, 2, 3, 4, 9].map((n) => layer(n)[1].rate)).toEqual([2, 4, 6, 6, 6].map(semitones));
    expect(layer(3)[0]).toEqual(layer(0)[0]);
    expect(layer(0)).toHaveLength(1);
    expect(impactSounds({ ...base, strongStreak: 2, settled: { ...t20, field: fieldById('S20') } })).toHaveLength(1);
  });
});
