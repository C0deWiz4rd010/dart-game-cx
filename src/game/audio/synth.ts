// Alle Klänge als Rechenmodell, ohne Dateien und ohne Browser. Gleicher Startwert ergibt gleiche Abtastwerte.
// Zeiten in Sekunden, Frequenzen in Hz. Nur Typ-Importe, damit tools/audio/render.mjs die Datei direkt laden kann.
import type { Rng } from '../rules/rng';

export type SoundId =
  | 'purr'
  | 'meow'
  | 'bell'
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
  | 'errand'
  | 'oneEighty'
  | 'bust'
  | 'win'
  | 'applause'
  | 'step'
  // Am Automaten
  | 'hole'
  | 'slide'
  | 'softBounce'
  | 'foam'
  | 'beepMiss'
  | 'beepSingle'
  | 'beepDouble'
  | 'beepTriple'
  | 'beepBull'
  | 'arcadeMax'
  | 'arcadeWin'
  | 'arcadeBust'
  | 'arcadeTurn'
  | 'coin'
  | 'key'
  // In der Trainingsecke
  | 'tin'
  | 'pop'
  | 'splash'
  | 'tick'
  | 'screw'
  // Druck
  | 'heart'
  | 'exhale'
  // Luftgitarre
  | 'strum'
  | 'chug'
  | 'strumEnd'
  | 'horn'
  | 'creak'
  | 'tusch'
  | 'pfiffe'
  // Flipper und die anderen Geräte der Halle
  | 'flick'
  | 'chime'
  | 'thwack'
  | 'spring'
  | 'glass'
  | 'sink'
  | 'jackpot'
  | 'clack'
  | 'rail'
  // Geschichte
  | 'fuse';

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

/** Die Sicherung fliegt: ein harter Schalter, danach läuft das Brummen des Kühlschranks aus. */
const fuse = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.9);
  addNoise(track, 0, 1.8, { attack: 0.0005, tau: 0.008, length: 0.05, hz: 1900, q: 0.7 });
  for (const [hz, amp, tau] of [[180, 1, 0.05], [410, 0.6, 0.035], [960, 0.35, 0.02]] as const) addTone(track, 0, [hz, amp, tau], { attack: 0.0008, drop: 0.2 });
  for (const [hz, amp] of [[100, 0.32], [200, 0.16], [300, 0.07]] as const) addTone(track, 0.01, [hz, amp, 0.2], { attack: 0.004 });
  return finish(track, 0.55, { fadeOut: 0.1 });
};

/** Schnurren: tiefe, weiche Stöße, 25 je Sekunde, beim Einatmen etwas leiser und höher. */
const purr = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 2.7);
  const { out, jobs } = track;
  jobs.push(() => {
    let [low, body] = [0, 0];
    for (let i = 0; i < out.length; i += 1) {
      const t = i / sr;
      const inhale = Math.sin(t * TAU * 0.62) > 0 ? 0 : 1;
      const beat = (t * (24.5 + 2.5 * inhale)) % 1;
      const puff = Math.exp(-beat * 5) * (1 - 0.35 * inhale) * Math.min(t / 0.25, 1);
      low += (rng.next() * 2 - 1 - low) * 0.055;
      body += (low - body) * 0.3;
      out[i] += puff * (body * 5 + 0.28 * Math.sin(TAU * 52 * t) + 0.12 * Math.sin(TAU * 104 * t));
    }
  });
  return finish(track, 0.3, { fadeOut: 0.5 });
};

/** Ein kurzes, fragendes Maunzen: der Ton steigt und fällt, der Mund geht auf und wieder zu. */
const meow = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.62);
  const { out, jobs } = track;
  const base = 520 * vary(rng, 0.12);
  const long = 0.4 + 0.12 * rng.next();
  jobs.push(() => {
    let phase = 0;
    for (let i = 0; i < Math.min(out.length, long * sr); i += 1) {
      const u = i / sr / long;
      const hz = base * (0.86 + 0.42 * Math.sin(Math.min(u * 1.25, 1) * Math.PI * 0.72) - 0.16 * u) * (1 + 0.012 * Math.sin(u * 40));
      phase += (TAU * hz) / sr;
      const open = Math.sin(Math.PI * u ** 0.75);
      let sum = 0;
      // Zwei Formanten wandern von „i“ über „a“ zu „u“.
      for (let k = 1; k <= 9; k += 1) {
        const f = hz * k;
        const first = 520 + 620 * open;
        const second = 2300 - 1100 * u;
        sum += (Math.sin(phase * k) / k ** 0.6) * (Math.exp(-(((f - first) / 340) ** 2)) + 0.55 * Math.exp(-(((f - second) / 420) ** 2)));
      }
      out[i] += sum * Math.min(u / 0.12, 1) * Math.min((1 - u) / 0.25, 1);
    }
  });
  return finish(track, 0.22, { fadeOut: 0.04 });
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

/** Kalles Messingglocke: zwei Schläge mit schwebenden Obertönen. */
/** Auftrag erledigt: drei Münzen auf die Theke, dann ein kleiner Dreiklang nach oben. */
const errand = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.4);
  for (const [at, level] of [[0, 0.5], [0.07, 0.42], [0.13, 0.5]] as const) addMetal(track, at + rng.next() * 0.012, level, [[3420, 0.5, 0.05], [5230, 0.4, 0.035], [7900, 0.25, 0.02]]);
  for (const [at, hz, level, tau] of [[0.2, 659.25, 0.6, 0.12], [0.31, 783.99, 0.7, 0.13], [0.42, 1046.5, 0.85, 0.16], [0.56, 1318.5, 1, 0.42], [0.56, 783.99, 0.6, 0.4], [0.56, 523.25, 0.55, 0.4]] as const) addBar(track, at, hz, level, tau);
  return finish(track, 0.36, { fadeOut: 0.08 });
};

const bell = melody(2.4, 0.34, [0, 0.42].flatMap((at): Note[] => [[at, 1244.5, 1, 0.62], [at, 1249.2, 0.7, 0.55], [at, 2489, 0.45, 0.4], [at, 3372, 0.36, 0.24], [at, 5230, 0.2, 0.1], [at, 622.3, 0.35, 0.7]]));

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

// --- Automat ---------------------------------------------------------------

/** Dünner Kunststoff vor einem hohlen Kasten. */
const PLASTIC: readonly Partial[] = [
  [236, 0.55, 0.016],
  [412, 0.6, 0.011],
  [845, 0.8, 0.006],
  [1490, 1, 0.0042],
  [2380, 0.6, 0.003],
  [3650, 0.25, 0.002]
];

const addPlastic = (track: Track, at: number, level: number): void => {
  const { rng } = track;
  const tune = vary(rng, 0.09);
  for (const [hz, amp, tau] of PLASTIC) addTone(track, at, [hz * tune * vary(rng, 0.05), level * amp * vary(rng, 0.3), tau * vary(rng, 0.2)], { attack: 0.0004, drop: 0.03 });
  addNoise(track, at, level * 1.6, { attack: 0.0003, tau: 0.0018, length: 0.012, hz: 2100 * tune, q: 0.7 });
};

/** Die Spitze klackt ins Loch, dahinter schließt die Schaltmatte. */
const addHole = (track: Track, at: number, level: number): void => {
  addPlastic(track, at, level);
  addPlastic(track, at + between(track.rng, 0.007, 0.012), level * between(track.rng, 0.3, 0.45));
};

const hole = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.16);
  addHole(track, 0, 1);
  return finish(track, 0.88, { loud: 0.1 });
};

const slide = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.22);
  const scrape = between(rng, 0.032, 0.05);
  addPlastic(track, 0, 0.5);
  addNoise(track, 0.002, 1.5, { attack: 0.003, tau: 1e3, length: scrape, hz: between(rng, 2300, 3300), q: 1.4, shape: grains(rng, scrape, 16, 0.0016) });
  addHole(track, scrape + 0.004, 0.9);
  return finish(track, 0.88, { loud: 0.1 });
};

/** Prallt vom Steg ab und fällt auf die Wurfmatte. Fallzeit wie beim Abpraller vom Draht. */
const softBounce = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1);
  addPlastic(track, 0, 1);
  let at = between(rng, 0.6, 0.66);
  let level = 0.75;
  for (let i = 0; i < 3; i += 1) {
    addNoise(track, at, level * 3, { attack: 0.001, tau: 0.011, length: 0.06, hz: between(rng, 210, 330), q: 0.8, type: 'low' });
    addMetal(track, at, level * 0.35, BARREL);
    at += between(rng, 0.06, 0.12) * (1 - i * 0.25);
    level *= between(rng, 0.35, 0.55);
  }
  return finish(track, 0.4);
};

/** Dumpf im Fangring. */
const foam = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.16);
  const tune = vary(rng, 0.1);
  for (const [hz, amp, tau] of [[165, 0.7, 0.02], [290, 1, 0.014], [470, 0.6, 0.009]] as const) addTone(track, 0, [hz * tune * vary(rng, 0.06), amp, tau * vary(rng, 0.2)], { attack: 0.0014, drop: 0.08 });
  addNoise(track, 0, 3, { attack: 0.0014, tau: 0.011, length: 0.07, hz: 620 * tune, q: 0.7, type: 'low' });
  return finish(track, 0.7, { loud: 0.085 });
};

/** Weiches Rechteck wie aus einem alten Klangchip: ungerade Obertöne mit gerader Lautstärke und sauberen Kanten. */
const addBeep = ({ out, sr, jobs }: Track, at: number, hz: number, level: number, length: number, to = hz): void => {
  jobs.push(() => {
    const start = Math.round(at * sr);
    const count = Math.min(out.length - start, Math.round(length * sr));
    const edge = Math.min(count / 3, 0.004 * sr);
    let phase = 0;
    for (let i = 0; i < count; i += 1) {
      phase += (TAU * (hz + ((to - hz) * i) / count)) / sr;
      const wave = Math.sin(phase) + Math.sin(3 * phase) * 0.28 + Math.sin(5 * phase) * 0.11;
      out[start + i] += wave * level * Math.min(1, i / edge, (count - i) / edge) * (1 - (0.45 * i) / count);
    }
  });
};

type Beep = readonly [at: number, hz: number, length: number, level?: number, to?: number];

const chip =
  (seconds: number, peak: number, beeps: readonly Beep[]) =>
  (rng: Rng, sr: number): Track => {
    const track = createTrack(rng, sr, seconds);
    // Der Lautsprecher im Kasten hat wenig Bass und einen kleinen Schlag beim Einschalten.
    addNoise(track, 0, 0.05, { attack: 0.0005, tau: 0.0015, length: 0.008, hz: 1800, q: 0.6 });
    for (const [at, hz, length, level = 1, to] of beeps) addBeep(track, at, hz, level, length, to);
    return finish(track, peak, { fadeOut: 0.03 });
  };

const beepMiss = chip(0.3, 0.11, [[0, 196, 0.11], [0.12, 147, 0.15]]);
const beepSingle = chip(0.12, 0.1, [[0, 784, 0.07]]);
const beepDouble = chip(0.24, 0.1, [[0, 784, 0.06], [0.085, 1046.5, 0.1]]);
const beepTriple = chip(0.32, 0.095, [[0, 784, 0.055], [0.075, 1046.5, 0.055], [0.15, 1318.5, 0.12]]);
const beepBull = chip(0.48, 0.088, [[0, 523.25, 0.18, 0.8, 1568], [0.19, 1568, 0.05], [0.26, 1568, 0.05], [0.33, 2093, 0.11]]);
const arcadeTurn = chip(0.22, 0.1, [[0, 587.33, 0.06], [0.08, 880, 0.09]]);
const arcadeBust = chip(0.75, 0.2, [[0, 392, 0.13], [0.15, 349.23, 0.13], [0.3, 311.13, 0.13], [0.45, 261.63, 0.25, 1, 185]]);
/** Lauf nach oben, dann ein gehaltener Akkord. */
const arcadeMax = chip(1.5, 0.24, [
  ...[523.25, 659.26, 783.99, 1046.5, 1318.5, 1568].map((hz, i): Beep => [i * 0.075, hz, 0.065]),
  ...[0, 1, 2, 3].flatMap((i): Beep[] => [[0.5 + i * 0.16, 1046.5, 0.12, 0.6], [0.5 + i * 0.16, 1318.5, 0.12, 0.5], [0.5 + i * 0.16, i % 2 ? 1760 : 1568, 0.12, 0.6]])
]);
const arcadeWin = chip(2, 0.24, [
  ...([[0, 523.25], [0.12, 523.25], [0.24, 523.25], [0.36, 698.46], [0.6, 587.33], [0.72, 698.46], [0.84, 880]] as const).map(([at, hz]): Beep => [at, hz, 0.1, 0.9]),
  [0.36, 349.23, 0.2, 0.5],
  [0.72, 440, 0.2, 0.4],
  [1, 1046.5, 0.8, 0.8],
  [1, 698.46, 0.8, 0.5],
  [1, 349.23, 0.8, 0.5]
]);

/** Münze: Klimpern im Schlitz, Fall in die Kasse, Bestätigung. */
const coin = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.05);
  const ring: readonly Partial[] = [[3420, 0.5, 0.05], [5230, 0.4, 0.035], [7900, 0.25, 0.02]];
  addMetal(track, 0, 0.6, ring);
  addNoise(track, 0.03, 0.5, { attack: 0.01, tau: 0.09, length: 0.24, hz: 4200, q: 1.2, shape: grains(rng, 0.24, 9, 0.004) });
  for (const [at, level] of [[0.2, 0.5], [0.31, 0.8], [0.355, 0.4]] as const) {
    addMetal(track, at + rng.next() * 0.015, level, ring, 0.7);
    addPlastic(track, at + 0.002, level * 0.7);
  }
  addBeep(track, 0.52, 987.77, 0.35, 0.09);
  addBeep(track, 0.62, 1318.5, 0.35, 0.34);
  return finish(track, 0.24, { fadeOut: 0.05 });
};

/** Magnetspule zieht den Flipperfinger hoch: trockener Schlag, dann fällt er zurück. */
const flick = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.16);
  addPlastic(track, 0, 0.8);
  addTone(track, 0, [128 * vary(rng, 0.05), 1, 0.014], { attack: 0.0006, drop: 0.5 });
  addNoise(track, 0, 1.1, { attack: 0.0004, tau: 0.006, length: 0.04, hz: 1500, q: 0.7 });
  addPlastic(track, between(rng, 0.07, 0.09), 0.25);
  return finish(track, 0.3);
};

/** Schlagturm: Spule und eine helle Glocke. Die Varianten klingen verschieden hoch. */
const CHIMES = [784, 988, 1175, 1319] as const;
const chime = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.62);
  const hz = CHIMES[Math.floor(rng.next() * CHIMES.length)];
  addTone(track, 0, [150, 1, 0.012], { attack: 0.0006, drop: 0.6 });
  for (const [times, level, tau] of [[1, 0.8, 0.16], [2.01, 0.42, 0.09], [3.9, 0.24, 0.045], [5.4, 0.12, 0.025]] as const) addTone(track, 0.002, [hz * times, level, tau]);
  addNoise(track, 0, 0.7, { attack: 0.0003, tau: 0.004, length: 0.02, hz: 3200, q: 0.8 });
  return finish(track, 0.3, { fadeOut: 0.04 });
};

/** Gummiband der Schleuder. */
const thwack = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.18);
  const tune = vary(rng, 0.08);
  addTone(track, 0, [210 * tune, 1.1, 0.03], { attack: 0.0005, drop: 0.55 });
  addNoise(track, 0, 1.5, { attack: 0.0004, tau: 0.008, length: 0.05, hz: 1000 * tune, q: 0.6 });
  return finish(track, 0.34);
};

/** Der Abzug schnellt los, die Feder schwingt nach. */
const spring = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.5);
  addTone(track, 0, [170, 1.2, 0.02], { attack: 0.0006, drop: 0.6 });
  addNoise(track, 0.004, 0.8, { attack: 0.02, tau: 0.1, length: 0.34, hz: 900, q: 0.9, sweep: (t) => 700 + 4200 * t });
  for (let i = 0; i < 6; i += 1) addMetal(track, 0.03 + i * 0.045, 0.3 * 0.7 ** i, [[1480, 0.5, 0.02], [2630, 0.35, 0.014]]);
  return finish(track, 0.34, { fadeOut: 0.05 });
};

/** Kugel an Stahl und Draht. */
const glass = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.2);
  addMetal(track, 0, 0.8, [[2350, 0.6, 0.03], [4120, 0.45, 0.02], [6900, 0.2, 0.012]]);
  return finish(track, 0.2);
};

/** Kugel weg: fallende Töne, die sich entschuldigen. */
const sink = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.85);
  [523.25, 466.16, 392, 293.66].forEach((hz, i) => addBeep(track, i * 0.13, hz, 0.4 - i * 0.04, i === 3 ? 0.36 : 0.12, i === 3 ? hz * 0.7 : hz));
  return finish(track, 0.24, { fadeOut: 0.05 });
};

/** Alles läutet, alles blinkt. */
const jackpot = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.7);
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1568].forEach((hz, i) => {
    addBeep(track, i * 0.085, hz, 0.34, i === 7 ? 0.6 : 0.1);
    addTone(track, i * 0.085, [hz * 2, 0.4, i === 7 ? 0.4 : 0.09]);
  });
  for (let i = 0; i < 9; i += 1) addMetal(track, 0.72 + i * 0.075, 0.34 * (1 - i / 12), [[2093, 0.6, 0.06], [4186, 0.35, 0.035]]);
  return finish(track, 0.32, { fadeOut: 0.1 });
};

/** Schläger auf Puck: hartes, trockenes Klacken mit hohlem Tisch darunter. */
const clack = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.2);
  const tune = vary(rng, 0.09);
  addPlastic(track, 0, 1);
  addTone(track, 0, [980 * tune, 0.7, 0.012], { attack: 0.0004, drop: 0.85 });
  addTone(track, 0, [172 * tune, 0.8, 0.03], { attack: 0.0006, drop: 0.7 });
  addNoise(track, 0, 1.2, { attack: 0.0003, tau: 0.005, length: 0.03, hz: 2600 * tune, q: 0.7 });
  return finish(track, 0.34);
};

/** Puck an der Bande: leiser und dumpfer. */
const rail = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.16);
  const tune = vary(rng, 0.1);
  addPlastic(track, 0, 0.6);
  addTone(track, 0, [620 * tune, 0.6, 0.014], { attack: 0.0005, drop: 0.8 });
  addNoise(track, 0, 0.8, { attack: 0.0004, tau: 0.007, length: 0.035, hz: 1500 * tune, q: 0.7 });
  return finish(track, 0.2);
};

/** Dicker Taster mit Feder: runter, kurz darauf wieder hoch. */
const key = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.14);
  addPlastic(track, 0, 1);
  addPlastic(track, between(rng, 0.055, 0.075), 0.45);
  return finish(track, 0.2);
};

/** Leere Blechdose: heller Schlag, dann scheppert sie auf den Boden. */
const tin = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.85);
  const sheet: readonly Partial[] = [[620, 0.7, 0.05], [1130, 0.9, 0.06], [1870, 0.6, 0.045], [2960, 0.45, 0.03], [4300, 0.25, 0.02]];
  addMetal(track, 0, 1, sheet, 1);
  addNoise(track, 0, 1.6, { attack: 0.0006, tau: 0.012, length: 0.06, hz: 1700, q: 0.8 });
  let at = between(rng, 0.42, 0.5);
  let level = 0.55;
  for (let i = 0; i < 4; i += 1) {
    addMetal(track, at, level, sheet, vary(rng, 0.12));
    addNoise(track, at, level, { attack: 0.0008, tau: 0.01, length: 0.05, hz: between(rng, 1200, 2200), q: 0.8 });
    at += between(rng, 0.07, 0.11) * (1 - i * 0.18);
    level *= between(rng, 0.45, 0.65);
  }
  return finish(track, 0.5, { fadeOut: 0.04 });
};

/** Gewinde: Metall reibt in drei schneller werdenden Zügen, zum Schluss sitzt das Teil mit einem satten Klack. */
const screw = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.95);
  const thread: readonly Partial[] = [[2900, 0.5, 0.012], [4700, 0.4, 0.009], [7300, 0.2, 0.006]];
  let at = 0.01;
  for (let turn = 0; turn < 3; turn += 1) {
    const length = 0.2 - turn * 0.02;
    addNoise(track, at, 0.22 + turn * 0.05, { attack: 0.03, tau: 0.09, length, hz: 2300 + turn * 420, q: 2.4, shape: grains(rng, length, 16, 0.004) });
    for (let i = 0; i < 6; i += 1) addMetal(track, at + (i / 6) * length + rng.next() * 0.006, 0.1 + turn * 0.03, thread, 1 + turn * 0.09);
    at += length + 0.012;
  }
  addPlastic(track, at, 0.55);
  addMetal(track, at, 0.9, [[1850, 0.7, 0.035], [3150, 0.5, 0.03], [5400, 0.25, 0.016]]);
  return finish(track, 0.22, { fadeOut: 0.05 });
};

/** Herzschlag von innen: zwei dumpfe Stöße. Die Obertöne machen ihn auch auf kleinen Lautsprechern hörbar. */
const heart = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.5);
  for (const [at, level] of [[0.005, 1], [0.2 + rng.next() * 0.008, 0.62]] as const) {
    addTone(track, at, [58, level, 0.07], { attack: 0.006, drop: 0.25 });
    addTone(track, at, [116, 0.55 * level, 0.045], { attack: 0.005, drop: 0.2 });
    addTone(track, at, [205, 0.2 * level, 0.022], { attack: 0.003, drop: 0.2 });
    addNoise(track, at, 0.35 * level, { attack: 0.004, tau: 0.018, length: 0.09, hz: 240, q: 0.7, type: 'low' });
  }
  return finish(track, 0.42, { fadeOut: 0.05 });
};

/** Ausatmen durch den Mund, wird dabei tiefer. */
const exhale = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.2);
  const tune = vary(rng, 0.08);
  for (const [at, level, hz, tau] of [[0, 0.5, 1750, 0.16], [0.12, 0.6, 1300, 0.22], [0.3, 0.45, 950, 0.26]] as const) addNoise(track, at, level, { attack: 0.12, tau, length: 0.85, hz: hz * tune, q: 0.9 });
  return finish(track, 0.2, { fadeOut: 0.2 });
};

/** Platzender Ballon: sehr kurzer Druckstoß, danach flattert das Gummi. */
const pop = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.24);
  const tune = vary(rng, 0.14);
  addNoise(track, 0, 6, { attack: 0.0006, tau: 0.007, length: 0.05, hz: 900 * tune, q: 0.5, type: 'low' });
  addTone(track, 0, [230 * tune, 1.1, 0.018], { attack: 0.0006, drop: 0.9 });
  addNoise(track, 0.012, 0.5, { attack: 0.004, tau: 0.03, length: 0.14, hz: 2300 * tune, q: 1.4, shape: grains(rng, 0.14, 5, 0.006) });
  return finish(track, 0.62);
};

/** Wasser schwappt über den Rand. */
const splash = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.6);
  addNoise(track, 0, 1.4, { attack: 0.03, tau: 0.1, length: 0.4, hz: 1100, q: 0.9, sweep: (t) => 1500 - 1900 * Math.min(t, 0.4) });
  for (let i = 0; i < 6; i += 1) {
    const hz = between(rng, 620, 1500);
    addTone(track, 0.05 + rng.next() * 0.32, [hz, between(rng, 0.12, 0.34), between(rng, 0.018, 0.04)], { attack: 0.003, drop: -0.35 });
  }
  return finish(track, 0.3, { fadeOut: 0.05 });
};

/** Holz auf Holz im Metronom. */
const tick = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.12);
  const tune = vary(rng, 0.015);
  for (const [hz, amp, tau] of [[1180, 1, 0.011], [1960, 0.6, 0.008], [3120, 0.3, 0.005]] as const) addTone(track, 0, [hz * tune, amp, tau], { attack: 0.0006 });
  addNoise(track, 0, 0.9, { attack: 0.0005, tau: 0.003, length: 0.02, hz: 2400, q: 0.8 });
  return finish(track, 0.34);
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

// --- Luftgitarre --------------------------------------------------------------

/** Gezupfte Saite: ein Rauschstoß läuft im Kreis und wird dabei runder und leiser. `damp` ist die Hand auf der Saite. */
const addString = ({ out, sr, jobs, rng }: Track, at: number, hz: number, level: number, ring: number, damp: number): void => {
  jobs.push(() => {
    const length = sr / hz - 0.5 - damp;
    const line = new Float32Array(Math.ceil(length) + 1);
    let soft = 0;
    for (let i = 0; i < line.length; i += 1) line[i] = soft += 0.55 * (rng.next() * 2 - 1 - soft);
    const average = line.reduce((sum, v) => sum + v, 0) / line.length;
    for (let i = 0; i < line.length; i += 1) line[i] -= average;
    const loss = 10 ** (-3 / (hz * ring));
    const whole = Math.floor(length);
    const part = length - whole;
    let before = 0;
    let turn = 0;
    for (let i = Math.round(at * sr); i < out.length; i += 1) {
      const a = line[(turn + line.length - whole) % line.length];
      const b = line[(turn + line.length - whole - 1 + line.length) % line.length];
      const now = a + (b - a) * part;
      const next = loss * (now * (1 - damp) + before * damp);
      before = now;
      line[turn] = next;
      turn = (turn + 1) % line.length;
      out[i] += next * level;
    }
  });
};

/** Übersteuerter Verstärker und ein kleiner Lautsprecher, der oben und unten nichts durchlässt. */
const addAmp = ({ out, sr, jobs }: Track, drive: number): void => {
  jobs.push(() => {
    const [low, high] = [1 - Math.exp((-TAU * 3400) / sr), 1 - Math.exp((-TAU * 130) / sr)];
    let peak = 1e-9;
    for (const v of out) peak = Math.max(peak, Math.abs(v));
    let [rumble, a, b] = [0, 0, 0];
    for (let i = 0; i < out.length; i += 1) {
      rumble += high * (out[i] - rumble);
      const hot = Math.tanh(((out[i] - rumble) / peak) * drive + 0.12) - Math.tanh(0.12);
      a += low * (hot - a);
      b += low * (a - b);
      out[i] = b;
    }
  });
};

/** Grundton, Quinte und Oktave auf A, kurz nacheinander angeschlagen. */
const POWER = [110, 164.81, 220, 329.63] as const;

const strum = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.95);
  POWER.forEach((hz, i) => addString(track, i * 0.006, hz, 1 - i * 0.12, 1.9, 0.32));
  addAmp(track, 7);
  return finish(track, 0.34, { fadeOut: 0.25 });
};

const chug = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 0.24);
  POWER.slice(0, 2).forEach((hz, i) => addString(track, i * 0.004, hz, 1, 0.22, 0.5));
  addAmp(track, 6);
  return finish(track, 0.3, { fadeOut: 0.08 });
};

/** Schlussakkord. Mit der Faust in der Luft zieht der hohe Ton noch eine Quarte hinauf und zittert aus. */
const strumEnd = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 2.3);
  const { out, jobs } = track;
  POWER.forEach((hz, i) => addString(track, i * 0.007, hz, 1 - i * 0.12, 3.4, 0.3));
  addAmp(track, 7);
  const start = Math.round(0.2 * sr);
  jobs.push(() => {
    let phase = 0;
    let low = 0;
    for (let i = start; i < out.length; i += 1) {
      const t = (i - start) / sr;
      const bend = Math.min(1, t / 0.16);
      const shake = 0.012 * Math.min(1, Math.max(0, t - 0.4) / 0.3) * Math.sin(TAU * 5.6 * t);
      phase += (TAU * 659.26 * 2 ** ((5 / 12) * bend * bend * (3 - 2 * bend)) * (1 + shake)) / sr;
      const sing = Math.tanh(2.6 * (Math.sin(phase) + 0.45 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase)));
      low += 0.42 * (sing - low);
      out[i] += low * 0.3 * Math.min(1, t / 0.02) * Math.exp(-t / 0.75);
    }
  });
  return finish(track, 0.36, { fadeOut: 0.5 });
};

// --- Hafenkneipe ---------------------------------------------------------------

/** Nebelhorn: zwei Zungen dicht nebeneinander, die Luft braucht einen Moment und sackt am Ende ab. */
const horn = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.9);
  const { out, jobs } = track;
  jobs.push(() => {
    let [phase, low, air] = [0, 0, 0];
    for (let i = 0; i < out.length; i += 1) {
      const t = i / sr;
      const blow = Math.min(1, t / 0.16) * Math.min(1, Math.max(0, 1.75 - t) / 0.28);
      phase += (TAU * 116.5 * (0.94 + 0.06 * Math.min(1, t / 0.12) - 0.05 * Math.max(0, t - 1.45))) / sr;
      let sum = 0;
      for (let k = 1; k <= 12; k += 1) sum += (Math.sin(phase * k) + 0.8 * Math.sin(phase * k * 1.189)) / k ** 0.9;
      air += 0.2 * (rng.next() * 2 - 1 - air);
      low += 0.2 * (Math.tanh(sum * 0.7) + air * 0.25 - low);
      out[i] = low * blow;
    }
  });
  return finish(track, 0.4, { fadeOut: 0.1 });
};

/** Altes Holz unter Last: viele kleine Rucke, die schneller und wieder langsamer kommen. */
const creak = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.5);
  const { out, jobs } = track;
  const base = 190 + 90 * rng.next();
  jobs.push(() => {
    let at = 0.02;
    for (let k = 0; k < 34 && at < 1.4; k += 1) {
      const u = k / 34;
      const hz = base * (1 + 0.35 * Math.sin(u * Math.PI)) * (0.97 + 0.06 * rng.next());
      const start = Math.round(at * sr);
      const loud = Math.sin((u + 0.03) * Math.PI) * (0.6 + 0.4 * rng.next());
      for (let i = 0; i < 0.06 * sr && start + i < out.length; i += 1) {
        const t = i / sr;
        out[start + i] += loud * Math.exp(-t * 80) * (Math.sin(TAU * hz * t) + 0.6 * Math.sin(TAU * hz * 2.31 * t) + 0.3 * Math.sin(TAU * hz * 4.1 * t));
      }
      at += 0.02 + 0.05 * Math.abs(u - 0.5) + 0.012 * rng.next();
    }
  });
  return finish(track, 0.2, { fadeOut: 0.1 });
};

// --- Festzelt ------------------------------------------------------------------

/** Tusch der Blaskapelle: drei kurze Akkorde, dann ein langer, dazu Becken und große Trommel. */
const tusch = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.75);
  const { out, jobs } = track;
  const chord = [116.54, 233.08, 293.66, 349.23, 466.16];
  for (const [at, length, loud] of [[0.02, 0.1, 0.75], [0.17, 0.1, 0.75], [0.32, 0.1, 0.8], [0.48, 1, 1]]) {
    for (const hz of chord) {
      jobs.push(() => {
        const start = Math.round(at * sr);
        const off = rng.next() * TAU;
        const late = rng.next() * 0.008;
        for (let i = 0; i < (length + 0.09) * sr && start + i < out.length; i += 1) {
          const t = i / sr - late;
          if (t < 0) continue;
          // Blech wird mit dem Anblasen erst nach und nach hell.
          const blow = Math.min(1, t / 0.028) * Math.min(1, Math.max(0, length + 0.08 - t) / 0.08) * (0.82 + 0.18 * Math.exp(-t * 9));
          const phase = off + TAU * hz * (t - 0.012 * Math.exp(-t * 30)) + 0.05 * Math.sin(TAU * 5.4 * t) * Math.min(1, t * 2);
          let v = 0;
          for (let k = 1; k <= 9; k += 1) v += (Math.sin(phase * k) / k ** 0.75) * Math.min(1, blow * (10 - k) * 0.22);
          out[start + i] += v * blow * loud * (hz < 150 ? 1.2 : 0.7);
        }
      });
    }
  }
  jobs.push(() => {
    let last = 0;
    for (let i = Math.round(0.48 * sr); i < out.length; i += 1) {
      const t = i / sr - 0.48;
      const hiss = rng.next() * 2 - 1;
      out[i] += (hiss - last) * 0.8 * Math.exp(-t * 4.5) + 2.4 * Math.sin(TAU * (52 * t + 1.6 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 11);
      last = hiss;
    }
  });
  return finish(track, 0.42, { fadeOut: 0.12 });
};

/** Pfiffe aus der Menge: vier Leute, jeder zieht den Ton auf seine Art. */
const pfiffe = (rng: Rng, sr: number): Track => {
  const track = createTrack(rng, sr, 1.5);
  const { out, jobs } = track;
  for (let who = 0; who < 4; who += 1) {
    jobs.push(() => {
      const [from, length, base, bend, loud] = [0.02 + who * 0.17 + 0.12 * rng.next(), 0.45 + 0.35 * rng.next(), 1650 + 900 * rng.next(), 0.75 + 0.5 * rng.next(), 0.5 + 0.5 * rng.next()];
      const start = Math.round(from * sr);
      let [phase, air] = [0, 0];
      for (let i = 0; i < length * sr && start + i < out.length; i += 1) {
        const u = i / (length * sr);
        const hz = base * (1 + 0.28 * Math.sin(Math.min(u * 1.6, 1) * Math.PI) * bend - 0.22 * u);
        phase += (TAU * hz * (1 + 0.006 * Math.sin(TAU * 27 * (i / sr)))) / sr;
        air += 0.45 * (rng.next() * 2 - 1 - air);
        out[start + i] += loud * Math.sin(Math.PI * u) ** 0.6 * (Math.sin(phase) * (1 + 0.5 * air) + 0.12 * Math.sin(phase * 2));
      }
    });
  }
  return finish(track, 0.22, { fadeOut: 0.1 });
};

/** Nachhallzeit in Sekunden und Anteil des Halls. */
export const SPACES = { pub: { rt60: 0.45, wet: 0.4 }, arena: { rt60: 1.6, wet: 0.32 } } as const;

export interface SoundSpec {
  /** Eigene Abtastrate spart Speicher, der Browser rechnet beim Abspielen um. */
  rate: number;
  variants: number;
  /** Durch den Raumhall geschickt oder trocken wie eine Bedienmeldung. */
  room: boolean;
  /** Wird erst gerechnet, wenn ein Automat in der Nähe ist. */
  arcade?: true;
  /** Nur in den Übungen der Trainingsecke. */
  drill?: true;
  /** Erst wenn es etwas zu feiern geben kann. */
  feast?: true;
  /** Nur an der Werkbank zu hören. */
  bench?: true;
  /** Nur zur Luftgitarre. */
  guitar?: true;
  /** Nur in der Hafenkneipe. */
  harbour?: true;
  /** Nur im Festzelt. */
  tent?: true;
  /** Nur in den Szenen der Geschichte. */
  tale?: true;
  /** Nur in der Kneipe: der Kater. */
  pub?: true;
  /** Erst wenn man vor Flipper, Greifer oder Lufthockey steht. */
  table?: true;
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
  bell: { rate: SOFT_RATE, variants: 1, room: false, feast: true, create: bell },
  applause: { rate: SOFT_RATE, variants: 1, room: true, create: applause },
  step: { rate: SOFT_RATE, variants: 5, room: true, create: step },
  hole: { rate: IMPACT_RATE, variants: 6, room: true, arcade: true, create: hole },
  slide: { rate: IMPACT_RATE, variants: 5, room: true, arcade: true, create: slide },
  softBounce: { rate: IMPACT_RATE, variants: 5, room: true, arcade: true, create: softBounce },
  foam: { rate: SOFT_RATE, variants: 5, room: true, arcade: true, create: foam },
  beepMiss: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: beepMiss },
  beepSingle: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: beepSingle },
  beepDouble: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: beepDouble },
  beepTriple: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: beepTriple },
  beepBull: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: beepBull },
  arcadeMax: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: arcadeMax },
  arcadeWin: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: arcadeWin },
  arcadeBust: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: arcadeBust },
  arcadeTurn: { rate: SOFT_RATE, variants: 1, room: true, arcade: true, create: arcadeTurn },
  coin: { rate: IMPACT_RATE, variants: 3, room: true, arcade: true, create: coin },
  key: { rate: SOFT_RATE, variants: 3, room: true, arcade: true, create: key },
  tin: { rate: SOFT_RATE, variants: 3, room: true, drill: true, create: tin },
  pop: { rate: SOFT_RATE, variants: 3, room: true, drill: true, create: pop },
  splash: { rate: SOFT_RATE, variants: 2, room: true, drill: true, create: splash },
  tick: { rate: SOFT_RATE, variants: 2, room: true, drill: true, create: tick },
  errand: { rate: SOFT_RATE, variants: 1, room: false, feast: true, create: errand },
  screw: { rate: IMPACT_RATE, variants: 2, room: false, bench: true, create: screw },
  heart: { rate: SOFT_RATE, variants: 2, room: false, feast: true, create: heart },
  exhale: { rate: SOFT_RATE, variants: 2, room: false, feast: true, create: exhale },
  strum: { rate: IMPACT_RATE, variants: 1, room: true, guitar: true, create: strum },
  chug: { rate: IMPACT_RATE, variants: 1, room: true, guitar: true, create: chug },
  strumEnd: { rate: IMPACT_RATE, variants: 1, room: true, guitar: true, create: strumEnd },
  horn: { rate: SOFT_RATE, variants: 1, room: true, harbour: true, create: horn },
  creak: { rate: SOFT_RATE, variants: 2, room: true, harbour: true, create: creak },
  tusch: { rate: SOFT_RATE, variants: 1, room: true, tent: true, create: tusch },
  pfiffe: { rate: SOFT_RATE, variants: 2, room: true, tent: true, create: pfiffe },
  flick: { rate: SOFT_RATE, variants: 3, room: true, table: true, create: flick },
  chime: { rate: SOFT_RATE, variants: 4, room: true, table: true, create: chime },
  thwack: { rate: SOFT_RATE, variants: 3, room: true, table: true, create: thwack },
  spring: { rate: SOFT_RATE, variants: 1, room: true, table: true, create: spring },
  glass: { rate: SOFT_RATE, variants: 3, room: true, table: true, create: glass },
  sink: { rate: SOFT_RATE, variants: 1, room: true, table: true, create: sink },
  jackpot: { rate: SOFT_RATE, variants: 1, room: true, table: true, create: jackpot },
  clack: { rate: SOFT_RATE, variants: 4, room: true, table: true, create: clack },
  rail: { rate: SOFT_RATE, variants: 3, room: true, table: true, create: rail },
  fuse: { rate: SOFT_RATE, variants: 1, room: true, tale: true, create: fuse },
  purr: { rate: SOFT_RATE, variants: 1, room: true, pub: true, create: purr },
  meow: { rate: SOFT_RATE, variants: 3, room: true, pub: true, create: meow }
};

export const SOUND_IDS = Object.keys(SOUNDS) as SoundId[];

/** Fester Startwert je Klang und Variante, damit Spiel, Test und WAV-Ausgabe dasselbe erzeugen. */
export const variantSeed = (id: SoundId, variant: number): number => 1000 * (SOUND_IDS.indexOf(id) + 1) + variant;
