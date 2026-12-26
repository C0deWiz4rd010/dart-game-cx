import { ARM_MS, drillDouble, drillMode, drillNumber, drillStrain, spotsOf, type DrillState } from '../../src/game/flow/modes/drillMode';
import { drillFormat } from '../../src/game/flow/matchSetup';
import { SOFT, type PointMm } from '../../src/game/rules/board';
import { streamFor, type DartKey } from '../../src/game/rules/rng';
import { toScoredDart } from '../../src/game/rules/x01';
import { NO_TWEAK, TIRED_MS } from '../../src/game/rpg/gear';
import { starsFor } from '../../src/game/rpg/drills';
import type { SkillId } from '../../src/game/rpg/state';
import { ASSISTS, type AssistId } from '../../src/game/throw/assist';
import { throwParams, type DartStats } from '../../src/game/throw/dartStats';
import { resolveThrow } from '../../src/game/throw/resolveThrow';
import { settleLanding } from '../../src/game/throw/settleLanding';
import { swayAt, swayPhases } from '../../src/game/throw/sway';
import { FIRST_RING_MS, RING_EVERY_MS } from '../../src/game/throw/timing';
import type { Player } from './measureSets';

/** So lange zielt jemand bei den Ballons insgesamt je Dart, vom Hinsehen bis zum Loslassen. Geschätzt. */
const AIM_MS = { schwach: 2600, gut: 1900 } as Record<string, number>;

const aimOf = (state: DrillState): PointMm => {
  const [spot] = spotsOf(state);
  if (spot) return spot;
  if (state.drill === 'nerven') return SOFT.aimPoint(drillDouble(state));
  if (state.drill === 'ausdauer') return SOFT.aimPoint(`S${drillNumber(state)}` as never);
  return { x: 0, y: 0 };
};

/** Punktzahl einer Übung mit einem angenommenen Menschen. */
export const playDrill = (drill: SkillId, player: Player, dart: DartStats, assistId: AssistId, seed: number): number => {
  const assist = ASSISTS[assistId];
  let state = drillMode.init(drillFormat(drill), 1, seed);
  let left = ARM_MS;
  for (let n = 0; n < 99; n += 1) {
    const key: DartKey = { matchSeed: seed, leg: 0, visit: n, seat: 0, dart: 0 };
    const human = streamFor(key, 'mood');
    const aim = aimOf(state);
    const at = { x: aim.x + human.gauss() * player.aimMm, y: aim.y + human.gauss() * player.aimMm };
    const strain = drillStrain(state);
    const ring = drill === 'ruhe' ? FIRST_RING_MS + RING_EVERY_MS : FIRST_RING_MS;
    const holdMs = Math.max(400, ring + human.gauss() * player.timingMs);
    const swayShown = swayAt(holdMs, throwParams(dart).swayMm * assist.sway * player.swayLeft * strain.sway, swayPhases(streamFor(key, 'sway')), TIRED_MS + strain.tiredMs);
    const raw = resolveThrow({ aim: at, swayShown, holdMs, calibrationMs: 0, dart, assist, board: SOFT, tweak: NO_TWEAK }, streamFor(key, 'skill'));
    const settled = settleLanding(raw.point, [], { bounce: assist.bounce, board: 'soft' }, streamFor(key, 'settle'));
    const result = drillMode.applyDart(state, 0, toScoredDart(settled), { aim: at, settled, flightMs: raw.flightMs, breakdown: raw.breakdown });
    state = result.state;
    left -= AIM_MS[player.id] ?? 2200;
    if (result.sessionOver || (drill === 'arm' && left < 0)) break;
  }
  return state.score;
};

export interface DrillReport {
  mean: number;
  /** Anteil der Durchgänge mit 0, 1, 2 und 3 Sternen. */
  stars: number[];
}

export const measureDrill = (drill: SkillId, player: Player, dart: DartStats, assist: AssistId, rounds: number): DrillReport => {
  const scores = Array.from({ length: rounds }, (_, i) => playDrill(drill, player, dart, assist, 1000 + i));
  return {
    mean: scores.reduce((sum, n) => sum + n, 0) / rounds,
    stars: [0, 1, 2, 3].map((n) => scores.filter((score) => starsFor(drill, score) === n).length / rounds)
  };
};
