import { SEGMENTS, type FieldId, type PointMm } from '../../rules/board';
import { lampsOf } from '../../rules/lamps';
import { createRng, hashInts } from '../../rules/rng';
import { DRILLS, starsFor } from '../../rpg/drills';
import type { SkillId } from '../../rpg/state';
import type { SettledThrow } from '../../throw/settleLanding';
import { FIRST_RING_MS, RING_EVERY_MS } from '../../throw/timing';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, only, wedge } from './lights';

/** Ein Gegenstand vor der Scheibe. Maße in mm, `w` und `h` sind halbe Breite und Höhe. */
export interface Spot extends PointMm {
  id: string;
  kind: 'dose' | 'ballon';
  w: number;
  h: number;
}

export interface DrillState {
  seed: number;
  drill: SkillId;
  score: number;
  thrown: number;
  /** Dosenwerfen: wie oft die Dose schon neu aufgestellt wurde. */
  step: number;
  /** Ballonwand: welche Ballons dieser Traube geplatzt sind. */
  popped: number[];
  /** Was der letzte Dart gebracht hat, -1 bei zu kurzem Halten. */
  last: number;
}

/** So lange läuft die Uhr bei den Ballons. Sie zählt nur beim Zielen. */
export const ARM_MS = 40_000;
/** So lange muss das Wasserglas mindestens gehalten werden. */
export const HOLD_MS = 2_000;
const CLUSTER = 6;
const CAN_HALF_MM = [56, 49, 42, 36, 30, 25, 20, 16, 13];
const BALLOON = { w: 33, h: 40 };

const pick = <T>(list: readonly T[], seed: number): T => list[Math.floor(createRng(seed).next() * list.length)];

/** Was gerade vor der Scheibe hängt oder steht. Folgt allein aus dem Zustand. */
export const spotsOf = ({ drill, seed, step, popped, score }: DrillState): Spot[] => {
  if (drill === 'auge') {
    const h = CAN_HALF_MM[Math.min(score, CAN_HALF_MM.length - 1)];
    const { next } = createRng(hashInts(seed, 11, step));
    // Nicht zu weit außen, damit Dose und Brett ganz vor der Scheibe stehen.
    const [turn, far] = [next() * Math.PI * 2, 105 * Math.sqrt(next())];
    return [{ id: `dose-${step}`, kind: 'dose', x: Math.cos(turn) * far, y: Math.sin(turn) * far, w: h * 0.72, h }];
  }
  if (drill !== 'arm') return [];
  const { next } = createRng(hashInts(seed, 12, step));
  const turn = next() * Math.PI * 2;
  return Array.from({ length: CLUSTER }, (_, i) => {
    const at = turn + (i * Math.PI * 2) / CLUSTER;
    const far = 92 + 34 * next();
    return { id: `ballon-${step}-${i}`, kind: 'ballon' as const, x: Math.cos(at) * far, y: Math.sin(at) * far, ...BALLOON };
  }).filter((_, i) => !popped.includes(i));
};

export const hitsSpot = ({ kind, x, y, w, h }: Spot, point: PointMm): boolean => {
  const [dx, dy] = [Math.abs(point.x - x) / w, Math.abs(point.y - y) / h];
  return kind === 'dose' ? dx <= 1 && dy <= 1 : Math.hypot(dx, dy) <= 1;
};

/** Das Doppel, um das es beim nächsten Dart geht. */
export const drillDouble = ({ seed, thrown }: DrillState): FieldId => `D${pick(SEGMENTS, hashInts(seed, 13, thrown))}` as FieldId;

/** Die Zahl des nächsten Darts beim Marathon, nie zweimal dieselbe nacheinander. */
export const drillNumber = ({ seed, thrown }: DrillState): number => {
  const steps = Array.from({ length: thrown + 1 }, (_, i) => 1 + Math.floor(createRng(hashInts(seed, 14, i)).next() * (SEGMENTS.length - 1)));
  return SEGMENTS[steps.reduce((sum, n) => sum + n, 0) % SEGMENTS.length];
};

/** Wie lange der Dart gehalten wurde. */
export const heldMs = ({ breakdown }: SettledThrow): number =>
  breakdown ? FIRST_RING_MS + breakdown.timing.ringIndex * RING_EVERY_MS + breakdown.timing.rawMs : FIRST_RING_MS + RING_EVERY_MS;

const steps = (value: number, limits: readonly number[]): number => limits.filter((limit) => value <= limit).length;

/** Punkte für die Nähe von Ziel und Schwanken zum Bull. Streuung und Loslassen zählen hier nicht. */
const calmPoints = (thrown: SettledThrow): number => {
  if (heldMs(thrown) < HOLD_MS) return -1;
  const { x, y } = thrown.breakdown?.swayMm ?? { x: 0, y: 0 };
  return steps(Math.hypot(thrown.aim.x + x, thrown.aim.y + y), [28, 16, 8]);
};

const beatPoints = ({ breakdown }: SettledThrow): number => steps(Math.abs(breakdown?.timing.errorMs ?? 0), [75, 40, 18]);

/** Übungen in der Trainingsecke: sechs Aufgaben, die alle mit demselben Wurf gelöst werden. */
export const drillMode: ModeEngine<DrillState> = {
  id: 'drill',
  init: ({ drill }, _seats, seed) => ({ seed, drill: drill ?? 'auge', score: 0, thrown: 0, step: 0, popped: [], last: 0 }),
  beginVisit: (state) => state,
  applyDart: (state, seat, dart, settled) => {
    const { drill } = state;
    const next: DrillState = { ...state, thrown: state.thrown + 1 };
    const gain = ((): number => {
      switch (drill) {
        case 'auge': {
          if (!spotsOf(state).some((spot) => hitsSpot(spot, settled.settled.point))) return 0;
          next.step += 1;
          return 1;
        }
        case 'arm': {
          const hit = spotsOf(state).find((spot) => hitsSpot(spot, settled.settled.point));
          if (!hit) return 0;
          next.popped = [...state.popped, Number(hit.id.split('-')[2])];
          if (next.popped.length === CLUSTER) [next.popped, next.step] = [[], state.step + 1];
          return 1;
        }
        case 'ruhe':
          return calmPoints(settled);
        case 'timing':
          return beatPoints(settled);
        case 'nerven': {
          const wanted = drillDouble(state);
          return dart.fieldId === wanted ? 4 : fieldOf(dart).segment === Number(wanted.slice(1)) ? 1 : 0;
        }
        case 'ausdauer':
          return fieldOf(dart).segment === drillNumber(state) ? 1 : 0;
      }
    })();
    next.last = gain;
    next.score += Math.max(0, gain);
    const over = next.thrown === DRILLS[drill].darts;
    return {
      state: next, verdict: { kind: gain > 0 ? 'hit' : 'miss' }, points: Math.max(0, gain),
      // Bei „Letzter Pfeil“ gibt es je Aufnahme nur einen.
      visitOver: drill === 'nerven', unitWonBy: over && starsFor(drill, next.score) > 0 ? seat : null, sessionOver: over
    };
  },
  timeLimitMs: ({ drill }) => (drill === 'arm' ? ARM_MS : null),
  onTimeout: (state) => ({ state, verdict: { kind: 'miss' }, visitOver: true, unitWonBy: starsFor(state.drill, state.score) > 0 ? 0 : null, sessionOver: true }),
  lights: (state) => (state.drill === 'nerven' ? only(lampsOf(drillDouble(state), false)) : state.drill === 'ausdauer' ? only(wedge(drillNumber(state))) : only([]))
};

/** Was vor der Scheibe zu sehen ist. */
export interface DrillView {
  /** Wechselt mit jedem Durchgang. */
  id: string;
  spots: Spot[];
  /** Füllstand des Glases von 0 bis 1. */
  water: number | null;
  /** Das Metronom steht da. */
  beat: boolean;
}

export const waterLeft = ({ thrown, score }: DrillState): number => 1 - (3 * thrown - score) / 18;

export const drillView = (state: DrillState): DrillView => ({
  id: `${state.drill}-${state.seed}`,
  spots: spotsOf(state),
  water: state.drill === 'ruhe' ? waterLeft(state) : null,
  beat: state.drill === 'timing'
});

/** Was die Übung dem Werfer schwerer macht: Publikum beim letzten Pfeil, ein müder Arm beim Marathon. */
export const drillStrain = ({ drill, thrown }: DrillState): { sway: number; tiredMs: number; finishing: boolean } => {
  if (drill === 'nerven') return { sway: 1.35, tiredMs: 0, finishing: true };
  if (drill === 'ausdauer') return { sway: 1 + thrown / 60, tiredMs: -50 * thrown, finishing: false };
  return { sway: 1, tiredMs: 0, finishing: false };
};
