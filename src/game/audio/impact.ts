import { BOARD_MM, type BoardId } from '../rules/board';
import type { Settled } from '../throw/settleLanding';
import type { SoundId } from './synth';

export interface Impact {
  settled: Settled;
  /** Abstand der Spitze zum nächsten Draht. */
  wireDistanceMm: number;
  /** Abstand zum nächsten schon steckenden Dart, `Infinity` wenn keiner steckt. */
  nearestStuckMm: number;
  speedMs: number;
  weightG: number;
  /** Starke Darts in Folge, dieser eingeschlossen. */
  strongStreak?: number;
  board?: BoardId;
}

export interface ImpactSound {
  id: SoundId;
  gain: number;
  rate: number;
}

/** Halbe Drahtbreite plus halbe Spitze: näher heran streift der Dart den Draht. */
const WIRE_TOUCH_MM = 1.4;
/** Ein Barrel ist rund 7 mm dick, zwei Darts mit weniger Abstand berühren sich. */
const DART_TOUCH_MM = 7.5;
/** Halbe Höhe der Ziffern. */
const RING_TOUCH_MM = 12;
const REFERENCE = { speedMs: 6, weightG: 23 } as const;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const semitones = (steps: number): number => 2 ** (steps / 12);

export const isStrong = ({ kind, field }: Settled): boolean =>
  kind === 'stuck' && (field.ring === 'triple' || field.ring === 'double' || field.ring === 'bull');

/** Am Automaten entscheidet das Loch, den Rest meldet der Lautsprecher. */
const softSoundOf = ({ settled, nearestStuckMm }: Impact): SoundId => {
  if (settled.kind === 'off') return 'wall';
  if (settled.kind === 'bounce') return 'softBounce';
  if (settled.field.ring === 'miss') return 'foam';
  if (nearestStuckMm < DART_TOUCH_MM) return 'nextToDart';
  return settled.slid ? 'slide' : 'hole';
};

const beepOf = ({ kind, field }: Settled): SoundId => {
  if (kind !== 'stuck' || field.ring === 'miss') return 'beepMiss';
  if (field.ring === 'bull' || field.ring === 'outerBull') return 'beepBull';
  return field.ring === 'triple' ? 'beepTriple' : field.ring === 'double' ? 'beepDouble' : 'beepSingle';
};

const soundOf = ({ settled, wireDistanceMm, nearestStuckMm }: Impact): SoundId => {
  if (settled.kind === 'off') return 'wall';
  if (settled.kind === 'bounce') return 'bounce';
  if (nearestStuckMm < DART_TOUCH_MM) return 'nextToDart';
  if (wireDistanceMm < WIRE_TOUCH_MM) return 'wire';
  const r = Math.hypot(settled.point.x, settled.point.y);
  return Math.abs(r - BOARD_MM.numbers) < RING_TOUCH_MM ? 'numberRing' : 'thud';
};

/** Wählt die Klänge eines Einschlags. Der erste ist immer der Aufprall, ein zweiter die leise Belohnung für starke Darts. */
export const impactSounds = (impact: Impact): ImpactSound[] => {
  const speed = clamp(impact.speedMs / REFERENCE.speedMs, 0.6, 1.6);
  const weight = clamp(impact.weightG / REFERENCE.weightG, 0.7, 1.3);
  const soft = impact.board === 'soft';
  const id = soft ? softSoundOf(impact) : soundOf(impact);
  const sounds: ImpactSound[] = [
    {
      id,
      gain: clamp(0.68 * speed ** 2 * weight ** 0.7, 0.45, 1.05),
      // Nur wenige Prozent, sonst klingt Sisal nach Spielzeugtrommel. Der Abpraller bleibt bei 1, damit er zum sichtbaren Fall passt.
      rate: id === 'bounce' || id === 'softBounce' ? 1 : clamp(speed ** 0.15 * weight ** -0.25, 0.92, 1.08)
    }
  ];
  const streak = impact.strongStreak ?? 0;
  if (soft) {
    // In einer Serie starker Darts steigt der Ton, wie die Glocke am Sisal.
    sounds.push({ id: beepOf(impact.settled), gain: 0.75, rate: streak > 1 && isStrong(impact.settled) ? semitones(Math.min(4, 2 * (streak - 1))) : 1 });
    return sounds;
  }
  if (streak > 0 && isStrong(impact.settled)) sounds.push({ id: 'good', gain: 0.6, rate: semitones(Math.min(6, 2 * streak)) });
  return sounds;
};
