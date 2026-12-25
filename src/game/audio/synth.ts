// Alle Klänge als Rechenmodell, ohne Dateien und ohne Browser. Gleicher Startwert ergibt gleiche Abtastwerte.
// Zeiten in Sekunden, Frequenzen in Hz. Nur Typ-Importe, damit tools/audio/render.mjs die Datei direkt laden kann.
import type { Rng } from '../rules/rng';

export type SoundId =
  | 'thud'
  | 'wire'
  | 'bounce'
  | 'nextToDart'
  | 'numberRing'
  | 'wall'
  | 'whoosh'
  | 'pull'
  | 'ui'
  | 'good'
  | 'oneEighty'
  | 'bust'
  | 'win'
  | 'applause'
  | 'step';

/** Ein Klang in Arbeit. Jeder Auftrag rechnet eine Schicht, so lässt sich die Arbeit auf viele Bilder verteilen. */
export interface Track {
  readonly rng: Rng;
  readonly sr: number;
  readonly out: Float32Array<ArrayBuffer>;
  readonly jobs: (() => void)[];
}

/** Rechnet alle offenen Aufträge auf einmal. */
export const bake = (track: Track): Float32Array<ArrayBuffer> => {
  while (track.jobs.length > 0) track.jobs.shift()?.();
  return track.out;
};

/** [Frequenz, Pegel, Abklingzeit auf 1/e] */
type Partial = readonly [hz: number, level: number, tau: number];

const TAU = Math.PI * 2;

const createTrack = (rng: Rng, sr: number, seconds: number): Track => ({ rng, sr, out: new Float32Array(Math.round(sr * seconds)), jobs: [] });
/** Gleichverteilt um 1, z. B. 0,94 bis 1,06. */
const vary = (rng: Rng, spread: number): number => 1 + (rng.next() * 2 - 1) * spread;
const between = (rng: Rng, from: number, to: number): number => from + rng.next() * (to - from);

/** Weicher Anstieg über `attack`, danach Abklingen je Abtastwert um einen festen Faktor. Beginnt immer bei 0. */
const createEnvelope = (sr: number, attack: number, tau: number): ((i: number) => number) => {
  const rise = Math.ceil(attack * sr);
  const factor = Math.exp(-1 / (tau * sr));
  let level = 1;
  return (i) => (i < rise ? 0.5 - 0.5 * Math.cos((Math.PI * i) / rise) : (level *= factor));
};

interface ToneOptions {
  attack?: number;
  /** Anteil, um den der Ton höher beginnt und binnen weniger ms absinkt. */
  drop?: number;
}

const addTone = ({ out, sr, jobs }: Track, at: number, [hz, level, tau]: Partial, o: ToneOptions = {}): void => {
  const { attack = 0.0004, drop = 0 } = o;
  jobs.push(() => {
    const start = Math.round(at * sr);
    const count = Math.min(out.length - start, Math.ceil((attack + tau * 7) * sr));
    const envelope = createEnvelope(sr, attack, tau);
    // Drehung eines Zeigers statt Math.sin je Abtastwert, das spart auf schwachen Handys viel Zeit.
    let x = 1;
    let y = 0;
    let c = 1;
    let s = 0;
    for (let i = 0; i < count; i += 1) {
      if (i === 0 || (drop > 0 && i % 16 === 0)) {
        const step = (TAU * hz * (1 + drop * Math.exp(-i / sr / 0.008))) / sr;
        c = Math.cos(step);
        s = Math.sin(step);
      }
      out[start + i] += y * level * envelope(i);
      const turned = x * c - y * s;
      y = x * s + y * c;
      x = turned;
    }
  });
};

interface NoiseOptions {
  attack: number;
  tau: number;
  /** Danach ist Schluss, unabhängig vom Abklingen. */
  length: number;
  hz: number;
  /** Güte des Filters: kleiner heißt breiteres Band. */
  q: number;
  type?: 'low' | 'band';
  /** Zusätzliche Hüllkurve, z. B. für Flattern oder einzelne Fasern. */
  shape?: (t: number) => number;
  sweep?: (t: number) => number;
}

/** Rauschen durch ein Zustandsfilter, dessen Frequenz sich bewegen darf. */
const addNoise = ({ out, sr, rng, jobs }: Track, at: number, level: number, o: NoiseOptions): void => {
  jobs.push(() => {
    const start = Math.round(at * sr);
    const count = Math.min(out.length - start, Math.round(o.length * sr));
    const fade = Math.min(0.002, o.length / 4) * sr;
    const envelope = createEnvelope(sr, o.attack, o.tau);
    const k = 1 / o.q;
    let g = Math.tan((Math.PI * o.hz) / sr);
    let s1 = 0;
    let s2 = 0;
    let gain = o.shape?.(0) ?? 1;
    let slope = 0;
    for (let i = 0; i < count; i += 1) {
      // Bewegte Werte nur alle 16 Abtastwerte neu, dazwischen geradlinig.
      if (i % 16 === 0) {
        if (o.sweep) g = Math.tan((Math.PI * o.sweep(i / sr)) / sr);
        if (o.shape) slope = (o.shape((i + 16) / sr) - gain) / 16;
      }
      const high = (rng.next() * 2 - 1 - (g + k) * s1 - s2) / (1 + g * (g + k));
      const band = g * high + s1;
      s1 = g * high + band;
      const low = g * band + s2;
      s2 = g * band + low;
      const y = o.type === 'low' ? low : band * k;
      out[start + i] += y * level * envelope(i) * Math.min(1, (count - i) / fade) * gain;
      gain += slope;
    }
  });
};

interface FinishOptions {
  fadeOut?: number;
  /** Zielwert für den Effektivwert der lautesten 50 ms. Gleiche Spitzen allein klängen je Variante verschieden laut. */
  loud?: number;
}

/** Effektivwert der lautesten 50 ms. */
const loudest = (out: Float32Array, sr: number): number => {
  const size = Math.min(out.length, Math.round(sr * 0.05));
  let sum = 0;
  let max = 0;
  for (let i = 0; i < out.length; i += 1) {
    sum += out[i] ** 2 - (i >= size ? out[i - size] ** 2 : 0);
    max = Math.max(max, sum);
  }
  return Math.sqrt(max / size);
};

/** Regelt den Pegel mit `peak` als Obergrenze, entfernt den Gleichanteil und blendet die Ränder aus, damit nichts knackt. */
const finish = (track: Track, peak: number, { fadeOut = 0.012, loud }: FinishOptions = {}): Track => {
  const { out, sr, jobs } = track;
  let max = 1e-9;
  jobs.push(() => {
    const r = Math.exp((-TAU * 35) / sr);
    const tail = Math.round(fadeOut * sr);
    let lastIn = 0;
    let last = 0;
    for (let i = 0; i < out.length; i += 1) {
      last = out[i] - lastIn + r * last;
      lastIn = out[i];
      const left = out.length - 1 - i;
      out[i] = last * Math.min(1, i / 4) * (left < tail ? left / tail : 1);
      max = Math.max(max, Math.abs(out[i]));
    }
  });
  jobs.push(() => {
    const scale = Math.min(peak / max, loud ? loud / Math.max(loudest(out, sr), 1e-9) : Infinity);
    for (let i = 0; i < out.length; i += 1) out[i] *= scale;
  });
  return track;
};

// Stark gedämpfte Eigenschwingungen von Sisal auf Holz. Tragend sind 300 bis 900 Hz, weil Handys darunter kaum etwas abgeben.
const SISAL: readonly Partial[] = [
  [138, 0.42, 0.017],
  [221, 0.5, 0.014],
  [347, 0.95, 0.0125],
  [468, 0.9, 0.011],
  [617, 0.75, 0.0095],
  [804, 0.5, 0.0075],
  [1090, 0.2, 0.005]
];

/** Dieselbe Scheibe am freien Rand: weniger gedämpft und dadurch hohler. */
const HOLLOW: readonly Partial[] = [
  [182, 0.4, 0.022],
  [294, 0.7, 0.021],
  [421, 1, 0.019],
  [655, 0.6, 0.014],
  [930, 0.25, 0.008]
];

const addBody = (track: Track, at: number, level: number, hard: number, modes = SISAL): void => {
  const { rng } = track;
  // Einschlagort und Fasern verstimmen jede Schwingung ein wenig anders.
  const tune = vary(rng, 0.04);
  const damp = vary(rng, 0.15);
  // Die Spitze bremst über etwa 6 mm in rund 2 ms ab. Ein längerer Anstieg verschluckt die erste Welle, dann wirkt der Schlag weich und zu spät.
  const attack = between(rng, 0.0005, 0.0009) / hard;
  for (const [hz, amp, tau] of modes) {
    const partial: Partial = [hz * tune * vary(rng, 0.05), level * amp * vary(rng, 0.3), tau * damp * vary(rng, 0.12)];
    addTone(track, at + rng.next() * 0.0004, partial, { attack, drop: 0.05 });
  }
  // Fasern rauschen, Holz tönt: Mit weniger Rauschen klingt die Scheibe nach Holzblock.
  addNoise(track, at, level * 6, { attack, tau: 0.0095 * damp, length: 0.07, hz: 500 * tune * hard, q: 1 });
  addNoise(track, at, level * 0.8, { attack, tau: 0.004, length: 0.03, hz: 1500 * hard, q: 0.6, type: 'low' });
};

/** Anriss der Spitze in den Fasern: unter 3 ms, 1,5 bis 6 kHz. */
const addTick = (track: Track, at: number, level: number): void =>
  addNoise(track, at, level * vary(track.rng, 0.25), {
    attack: 0.0003,
    tau: 0.0008,
    length: 0.0028,
    hz: between(track.rng, 2600, 3600),
    q: 0.7
  });

/** Leises Nachzittern: Barrel klingt hell nach, Schaft und Flight flattern. */
const addQuiver = (track: Track, at: number, level: number): void => {
  const { rng } = track;
  const base = between(rng, 2500, 2950);
  for (const [ratio, amp, tau] of [[1, 0.016, 0.026], [1.62, 0.011, 0.02], [2.41, 0.007, 0.015]] as const) {
    addTone(track, at, [base * ratio * vary(rng, 0.03), level * amp * vary(rng, 0.3), tau], { attack: 0.001 });
  }
  const flutter = between(rng, 95, 175);
  const phase = rng.next() * TAU;
  addNoise(track, at + 0.006, level * 0.13, {
    attack: 0.006,
    tau: 0.026,
    length: 0.13,
    hz: between(rng, 480, 680),
    q: 1.1,
    // Die Schwingung des Schafts wird beim Auspendeln etwas langsamer.
    shape: (t) => 0.5 + 0.5 * Math.sin(phase + TAU * flutter * t * (1 - t))
  });
};

const addThud = (track: Track, at: number, level: number, hard = 1): void => {
  addTick(track, at, level * 2.5 * hard);
  addBody(track, at + 0.0006, level, hard);
  addQuiver(track, at + 0.003, level);
};

/** Kurzer Anschlag auf Metall mit unharmonischen Teiltönen. */
const addMetal = (track: Track, at: number, level: number, partials: readonly Partial[], stretch = 1): void => {
  const { rng } = track;
  addNoise(track, at, level * 0.9, { attack: 0.0002, tau: 0.0005, length: 0.0015, hz: 5200, q: 0.6 });
  const tune = vary(rng, 0.05);
  for (const [hz, amp, tau] of partials) {
    addTone(track, at, [hz * tune * vary(rng, 0.025), level * amp * vary(rng, 0.35), tau * stretch * vary(rng, 0.2)], { attack: 0.0002 });
  }
};

const WIRE: readonly Partial[] = [
  [3150, 0.5, 0.017],
  [4720, 0.42, 0.013],
  [7310, 0.24, 0.009],
  [9800, 0.12, 0.006]
];

const BARREL: readonly Partial[] = [
  [2730, 0.4, 0.012],
  [4180, 0.5, 0.014],
  [5890, 0.35, 0.01],
  [7640, 0.18, 0.007]
];

const RING: readonly Partial[] = [
  [1480, 0.32, 0.03],
  [2210, 0.4, 0.034],
  [3370, 0.36, 0.026],
  [4860, 0.22, 0.018],
  [6420, 0.12, 0.012]
];

const WALL: readonly Partial[] = [
  [410, 0.7, 0.007],
  [690, 1, 0.006],
  [1130, 0.75, 0.0045],
  [1720, 0.45, 0.003],
  [2600, 0.2, 0.002]
];

/** Lässt Luft bis zum Begrenzer in AudioBus.ts, sonst bügelt er die Unterschiede von Tempo und Gewicht weg. */
const HIT_LOUD = 0.12;

const thud = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.2);
  addThud(track, 0, 1);
  return finish(track, 0.9, { loud: HIT_LOUD });
};

const wire = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.22);
  addMetal(track, 0, 0.95, WIRE);
  addThud(track, between(rng, 0.0012, 0.0024), 0.8, 1.05);
  return finish(track, 0.85, { loud: HIT_LOUD });
};

const bounce = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.03);
  addMetal(track, 0, 1, WIRE, 2.1);
  // Die Scheibe bekommt nur einen Schubs ab, die Spitze dringt nicht ein.
  addBody(track, 0.0006, 0.16, 1.2);
  // Freier Fall aus Scheibenhöhe, passend zu DartLayer.drop.
  let at = between(rng, 0.6, 0.66);
  const taps = rng.next() < 0.5 ? 2 : 3;
  let level = 0.6;
  for (let i = 0; i < taps; i += 1) {
    addMetal(track, at, level, BARREL, 1.3);
    addNoise(track, at, level * 3.5, { attack: 0.0008, tau: 0.007, length: 0.04, hz: between(rng, 520, 760), q: 1 });
    at += between(rng, 0.055, 0.13) * (1 - i * 0.25);
    level *= between(rng, 0.45, 0.75);
  }
  return finish(track, 0.33);
};

const nextToDart = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.2);
  addThud(track, 0, 1);
  const at = between(rng, 0.0015, 0.005);
  addMetal(track, at, 0.8, BARREL, 1.3);
  // Die Schäfte schlagen oft noch ein zweites Mal leise aneinander.
  addMetal(track, at + between(rng, 0.014, 0.03), between(rng, 0.06, 0.16), BARREL);
  return finish(track, 0.9, { loud: HIT_LOUD });
};

const numberRing = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.3);
  addTick(track, 0, 1.1);
  addBody(track, 0.0006, 0.8, 1, HOLLOW);
  // Der Ring liegt lose in seinen Klammern und klappert mehrmals nach.
  let at = 0.0005;
  let level = 0.75;
  for (let i = 0; i < 5; i += 1) {
    addMetal(track, at, level, RING);
    at += between(rng, 0.012, 0.03);
    level *= between(rng, 0.45, 0.72);
  }
  return finish(track, 0.8, { loud: HIT_LOUD });
};

/** Zufällig verteilte kurze Spitzen, wie einzelne reißende Fasern. */
const grains = (rng: Rng, seconds: number, count: number, width: number): ((t: number) => number) => {
  const peaks = Array.from({ length: count }, () => [rng.next() * seconds, between(rng, 0.3, 1)] as const);
  return (t) => {
    let sum = 0;
    for (const [at, level] of peaks) sum += level * Math.max(0, 1 - Math.abs(t - at) / width);
    return sum;
  };
};

/** Dielen auf Balken: tief und stark gedämpft. */
const PLANK: readonly Partial[] = [
  [92, 0.55, 0.03],
  [168, 0.8, 0.022],
  [287, 1, 0.014],
  [455, 0.5, 0.009],
  [760, 0.2, 0.005]
];

/** Schritt mit Gummisohle auf Holzboden: Ferse, kurz darauf der Ballen, ab und zu knarrt es leise. */
const step = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.2);
  const tune = vary(rng, 0.07);
  const press = (at: number, level: number): void => {
    for (const [hz, amp, tau] of PLANK) addTone(track, at, [hz * tune * vary(rng, 0.05), level * amp * vary(rng, 0.3), tau * vary(rng, 0.2)], { attack: 0.002, drop: 0.06 });
    addNoise(track, at, level * 1.6, { attack: 0.0018, tau: 0.009, length: 0.05, hz: 700 * tune, q: 0.6, type: 'low' });
  };
  press(0, 1);
  press(between(rng, 0.055, 0.075), between(rng, 0.3, 0.45));
  // Sohle schleift
  addNoise(track, 0.05, 0.05, { attack: 0.012, tau: 0.03, length: 0.1, hz: 2300 * tune, q: 0.7 });
  if (rng.next() < 0.34) addNoise(track, 0.06, 0.22, { attack: 0.02, tau: 0.05, length: 0.13, hz: between(rng, 520, 760), q: 9, shape: grains(rng, 0.13, 14, 0.003) });
  return finish(track, 0.7, { fadeOut: 0.03, loud: 0.07 });
};

const wall = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.12);
  const tune = vary(rng, 0.08);
  for (const [hz, amp, tau] of WALL) {
    addTone(track, 0, [hz * tune * vary(rng, 0.06), amp * vary(rng, 0.3), tau * vary(rng, 0.15)], { attack: 0.0006, drop: 0.03 });
  }
  addNoise(track, 0, 1.6, { attack: 0.0005, tau: 0.003, length: 0.025, hz: 1500 * tune, q: 0.6 });
  // Etwas Putz rieselt.
  addNoise(track, 0.008, 0.06, { attack: 0.004, tau: 0.018, length: 0.08, hz: 3800, q: 0.8, shape: grains(rng, 0.08, 14, 0.0015) });
  return finish(track, 0.85, { loud: 0.11 });
};

const whoosh = (rng: Rng, sr: number): Track => {
  const seconds = 0.26;
  const track = createTrack(rng, sr, seconds);
  const top = between(rng, 750, 1100);
  const middle = between(rng, 0.38, 0.5);
  addNoise(track, 0, 1, {
    attack: 0.001,
    tau: 1e3,
    length: seconds,
    hz: 400,
    q: 1.6,
    shape: (t) => {
      const x = t / seconds;
      return Math.sin(Math.PI * (x < middle ? (x / middle) * 0.5 : 0.5 + ((x - middle) / (1 - middle)) * 0.5)) ** 2;
    },
    sweep: (t) => 400 + (top - 400) * Math.sin((Math.PI * t) / seconds)
  });
  return finish(track, 0.08);
};

const pull = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.14);
  const rip = between(rng, 0.06, 0.09);
  const fibres = grains(rng, rip, 26, 0.0022);
  addNoise(track, 0, 1, {
    attack: 0.004,
    tau: 1e3,
    length: rip,
    hz: 1300,
    q: 0.6,
    shape: (t) => (0.12 + fibres(t)) * (0.4 + (0.6 * t) / rip),
    sweep: (t) => 1300 + (1300 * t) / rip
  });
  // Die Spitze kommt frei.
  addTone(track, rip * 0.92, [between(rng, 330, 420), 0.35, 0.007], { attack: 0.001, drop: 0.1 });
  return finish(track, 0.35, { loud: 0.05 });
};

/** Holzstab wie bei einer Marimba: Grundton und ein Teilton bei knapp der vierfachen Frequenz. */
const addBar = (track: Track, at: number, hz: number, level: number, tau: number, bright = 0.22): void => {
  addTone(track, at, [hz, level, tau], { attack: 0.003 });
  addTone(track, at, [hz * 3.93, level * bright, tau * 0.3], { attack: 0.002 });
  addTone(track, at, [hz * 2, level * 0.12, tau * 0.6], { attack: 0.004 });
};

const ui = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.07);
  addBar(track, 0, 880 * vary(rng, 0.02), 1, 0.011);
  return finish(track, 0.12);
};

const good = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.42);
  addBar(track, 0.008, 523.25, 0.7 * vary(rng, 0.15), 0.07);
  addBar(track, 0.008 + between(rng, 0.045, 0.055), 783.99, 1, 0.075);
  return finish(track, 0.17);
};

type Note = readonly [at: number, hz: number, level: number, tau: number];

const melody =
  (seconds: number, peak: number, notes: readonly Note[], bright?: number) =>
  (rng: Rng, sr: number): Track => {
    const track = createTrack(rng, sr, seconds);
    for (const [at, hz, level, tau] of notes) addBar(track, at + rng.next() * 0.006, hz, level * vary(rng, 0.08), tau, bright);
    return finish(track, peak, { fadeOut: 0.06 });
  };

const oneEighty = melody(1.1, 0.32, [
  [0, 392, 0.7, 0.1],
  [0.11, 523.25, 0.8, 0.1],
  [0.22, 659.26, 0.9, 0.12],
  [0.33, 783.99, 1, 0.2],
  [0.33, 523.25, 0.6, 0.2],
  [0.48, 1046.5, 0.7, 0.2]
]);

// Tiefe Töne: Ohne kräftigen Oberton bliebe auf Handys kaum etwas übrig.
const bust = melody(
  0.6,
  0.28,
  [
    [0, 415.3, 1, 0.07],
    [0.15, 311.13, 1, 0.11],
    [0.15, 440, 0.35, 0.08]
  ],
  0.45
);

const win = melody(1.6, 0.36, [
  [0, 523.25, 0.8, 0.1],
  [0.14, 523.25, 0.6, 0.08],
  [0.28, 659.26, 0.85, 0.12],
  [0.42, 783.99, 0.9, 0.14],
  [0.62, 1046.5, 1, 0.2],
  [0.62, 659.26, 0.6, 0.2],
  [0.62, 392, 0.6, 0.2]
]);

const applause = (rng: Rng, sr: number): Track => {
  const seconds = 2.4;
  const track = createTrack(rng, sr, seconds);
  const { out, jobs } = track;
  // Wenige fertige Klatscher, oft versetzt gemischt: klingt dicht und kostet kaum Rechenzeit.
  const claps = Array.from({ length: 10 }, () => {
    const clap: Track = { ...createTrack(rng, sr, 0.03), jobs };
    addNoise(clap, 0, 1, { attack: 0.0006, tau: between(rng, 0.003, 0.006), length: 0.03, hz: between(rng, 850, 1900), q: 1.3 });
    return clap.out;
  });
  const clapAlong = (): void => {
    const beat = between(rng, 0.2, 0.31);
    const level = between(rng, 0.25, 1);
    const stop = seconds * between(rng, 0.7, 0.98);
    for (let at = rng.next() * 0.35; at < stop; at += beat * vary(rng, 0.12)) {
      const clap = claps[Math.floor(rng.next() * claps.length)];
      const swell = level * Math.min(1, 0.3 + at / 0.4) * Math.min(1, (seconds - at) / (seconds * 0.45));
      const start = Math.round(at * sr);
      for (let i = 0; i < clap.length && start + i < out.length; i += 1) out[start + i] += clap[i] * swell;
    }
  };
  for (let person = 0; person < 22; person += 1) jobs.push(clapAlong);
  return finish(track, 0.28, { fadeOut: 0.15 });
};

/** Nachhall eines Raums für den Falter: dunkles Rauschen, dessen Höhen schneller sterben, plus ein paar frühe Rückwürfe. */
export const roomImpulse = (rng: Rng, sr: number, rt60: number): Track => {
  const track = createTrack(rng, sr, rt60 * 1.1);
  const { out, jobs } = track;
  const decay = Math.exp(-6.91 / (rt60 * sr));
  const start = Math.round(0.006 * sr);
  const block = 8192;
  let level = 0.35;
  let low = 0;
  let dark = 0;
  for (let from = start; from < out.length; from += block) {
    jobs.push(() => {
      let a = 0;
      for (let i = from; i < Math.min(out.length, from + block); i += 1) {
        if ((i - from) % 64 === 0) a = 1 - Math.exp((-TAU * (450 + 1700 * Math.exp(-(i - start) / (sr * rt60 * 0.2)))) / sr);
        low += a * (rng.next() * 2 - 1 - low);
        dark += a * (low - dark);
        out[i] = dark * level;
        level *= decay;
      }
    });
  }
  for (let i = 0; i < 6; i += 1) {
    addNoise(track, between(rng, 0.005, 0.032), between(rng, 0.2, 0.5), { attack: 0.0004, tau: 0.0008, length: 0.004, hz: 1100, q: 0.6, type: 'low' });
  }
  return finish(track, 0.8, { fadeOut: 0.04 });
};

/** Nachhallzeit in Sekunden und Anteil des Halls. */
export const SPACES = { pub: { rt60: 0.45, wet: 0.4 }, arena: { rt60: 1.6, wet: 0.32 } } as const;

export interface SoundSpec {
  /** Eigene Abtastrate spart Speicher, der Browser rechnet beim Abspielen um. */
  rate: number;
  variants: number;
  /** Durch den Raumhall geschickt oder trocken wie eine Bedienmeldung. */
  room: boolean;
  create: (rng: Rng, sr: number) => Track;
}

const IMPACT_RATE = 32000;
const SOFT_RATE = 24000;

/** Reihenfolge ist auch die Reihenfolge der Erzeugung: Was zuerst gebraucht wird, steht vorn. */
export const SOUNDS: Record<SoundId, SoundSpec> = {
  thud: { rate: IMPACT_RATE, variants: 8, room: true, create: thud },
  whoosh: { rate: SOFT_RATE, variants: 5, room: true, create: whoosh },
  wire: { rate: IMPACT_RATE, variants: 5, room: true, create: wire },
  nextToDart: { rate: IMPACT_RATE, variants: 5, room: true, create: nextToDart },
  ui: { rate: SOFT_RATE, variants: 3, room: false, create: ui },
  good: { rate: SOFT_RATE, variants: 3, room: false, create: good },
  bounce: { rate: IMPACT_RATE, variants: 5, room: true, create: bounce },
  numberRing: { rate: IMPACT_RATE, variants: 5, room: true, create: numberRing },
  wall: { rate: IMPACT_RATE, variants: 5, room: true, create: wall },
  pull: { rate: IMPACT_RATE, variants: 5, room: true, create: pull },
  bust: { rate: SOFT_RATE, variants: 1, room: false, create: bust },
  oneEighty: { rate: SOFT_RATE, variants: 1, room: false, create: oneEighty },
  win: { rate: SOFT_RATE, variants: 1, room: false, create: win },
  applause: { rate: SOFT_RATE, variants: 1, room: true, create: applause },
  step: { rate: SOFT_RATE, variants: 5, room: true, create: step }
};

export const SOUND_IDS = Object.keys(SOUNDS) as SoundId[];

/** Fester Startwert je Klang und Variante, damit Spiel, Test und WAV-Ausgabe dasselbe erzeugen. */
export const variantSeed = (id: SoundId, variant: number): number => 1000 * (SOUND_IDS.indexOf(id) + 1) + variant;
