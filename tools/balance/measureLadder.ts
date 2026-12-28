import { planBotDart } from '../../src/game/ai/botPlanner';
import { chooseTarget } from '../../src/game/ai/target';
import { CUP_ROUNDS } from '../../src/game/career/cup';
import { cupOpponentAt, crownOpponentAt, opponentAt, TIERS } from '../../src/game/career/ladder';
import { rivalById } from '../../src/game/ai/roster';
import { onSwell } from '../../src/game/flow/swell';
import { STAGE, feltBy, underPressure } from '../../src/game/flow/pressure';
import { NO_TWEAK, plainGear, type Gear } from '../../src/game/rpg/gear';
import { createMatch, skipToHuman, type FlowDeps } from '../../src/game/flow/matchFlow';
import { botSeat, engineFor, matchConfig, x01Format } from '../../src/game/flow/matchSetup';
import type { MatchFormat } from '../../src/game/flow/modeEngine';
import type { X01State } from '../../src/game/flow/modes/x01Mode';
import { hashInts, streamFor } from '../../src/game/rules/rng';
import { DARTS_PER_VISIT } from '../../src/game/rules/x01';
import { ASSISTS, type AssistId } from '../../src/game/throw/assist';
import { BARREL_TYPES } from '../../src/game/throw/dartStats';
import { settleLanding } from '../../src/game/throw/settleLanding';
import { HUMANS, throwAt, usualSpread, type Player, type Strategy } from './measureSets';

const DART = BARREL_TYPES[0].stats;
const HUMAN = 0;
const SEED = 20261227;

/** Der Mensch am Platz 0 wirft mit dem echten Wurfmodell, der Gegner mit der echten KI. */
const humanDeps = (player: Player, assist: AssistId, strategy: Strategy, mode: MatchFormat['mode']): FlowDeps => {
  let lift = 0;
  if (strategy === 'early') {
    const throws = 400;
    for (let visit = 0; visit < throws; visit += 1) {
      const { breakdown } = throwAt({ x: 0, y: 0 }, DART, player, assist, { matchSeed: SEED, leg: 1, visit, seat: 1, dart: 0 }, strategy);
      lift -= breakdown.timingMm / throws;
    }
  }
  const sigma = usualSpread(player, assist, SEED, strategy, lift);
  return {
    engine: engineFor(mode),
    planBotDart: (state, key) => {
      if (state.seat !== HUMAN) return planBotDart(state, key);
      const { rests, cfg } = state.mode as X01State;
      const { aim } = chooseTarget({ rest: rests[HUMAN], dartsLeft: (DARTS_PER_VISIT - key.dart) as 1 | 2 | 3, out: cfg.out }, sigma, 'best');
      const raw = throwAt({ x: aim.x, y: aim.y + lift }, DART, player, assist, key, strategy, onSwell(underPressure(NO_TWEAK, feltBy(state, HUMAN, assist)), state, assist));
      const settled = settleLanding(raw.point, state.stuck, { bounce: ASSISTS[assist].bounce }, streamFor(key, 'settle'));
      return { aim, settled, flightMs: raw.flightMs, breakdown: raw.breakdown };
    }
  };
};

export interface Result {
  /** Anteil gewonnener Matches. */
  won: number;
  average: number;
  /** Eigene Aufnahmen je Match. */
  visits: number;
}

export const versus = (player: Player, assist: AssistId, rival: { baseId: string; strength: number }, format: MatchFormat, count: number, strategy: Strategy = 'ring', gear?: Gear): Result => {
  const deps = humanDeps(player, assist, strategy, format.mode);
  const offset = rival.strength - rivalById(rival.baseId).strength;
  let [won, points, darts, visits] = [0, 0, 0, 0];
  for (let i = 0; i < count; i += 1) {
    const seats = [{ ...botSeat('Mensch', 'heinz'), ...(gear && { gear }) }, botSeat('Gegner', rival.baseId, offset)];
    const { state } = skipToHuman(createMatch(matchConfig(format, seats, hashInts(SEED, i)), deps), deps);
    const own = state.stats[HUMAN];
    won += state.unitsWon[0] > state.unitsWon[1] ? 1 : 0;
    points += own.points;
    darts += own.darts;
    visits += own.visits;
  }
  return { won: won / count, average: (3 * points) / darts, visits: visits / count };
};

/** Alle Karrierespiele in der Reihenfolge, in der man sie zum ersten Mal spielt. */
export const careerSteps = (): { label: string; rival: { baseId: string; strength: number }; format: MatchFormat }[] => [
  ...(['kneipe', 'verein'] as const).flatMap((tier) => TIERS[tier].rivals.map((id) => ({ label: id, rival: opponentAt(id, 0), format: TIERS[tier].own?.[id] ?? TIERS[tier].format }))),
  { label: 'cup1 joerg', rival: cupOpponentAt('joerg', 0, 0), format: CUP_ROUNDS.stadt[0] },
  { label: 'cup2 selma', rival: cupOpponentAt('selma', 1, 0), format: CUP_ROUNDS.stadt[1] },
  ...[0, 1, 2, 4].map((cups) => ({ label: `Finale ${cups + 1}`, rival: cupOpponentAt('rex', cups, cups), format: CUP_ROUNDS.stadt[2] })),
  ...(['jule', 'enno', 'buchhalter', 'kron'] as const).map((id, round) => ({ label: `Krone${round + 1} ${id}`, rival: crownOpponentAt(id, 0, 0), format: CUP_ROUNDS.krone[round] }))
];

/** Derselbe Weg mit dem Druck, den er im Spiel hat. */
const pressureAt = (label: string): MatchFormat['pressure'] =>
  label.startsWith('Krone') ? { stage: STAGE.palast, ...(label[5] === '4' ? { round: 'final' } : label[5] === '3' ? { round: 'semi' } : {}) } : label.startsWith('Finale') ? { stage: STAGE.halle, round: 'final' } : label.startsWith('cup2') ? { stage: STAGE.halle, round: 'semi' } : label.startsWith('cup') ? { stage: STAGE.halle } : { stage: label === 'bruno' || label === 'selma' ? STAGE.verein : STAGE.kneipe };

/** Ohne Druck, mit Druck ohne Nerven, mit Druck und allem, was Nerven stark macht. */
export const runPressure = (assist: AssistId, count: number): void => {
  const strong: Gear = { ...plainGear('stammgast'), nerve: 6, cool: 1 };
  console.log(assist.padEnd(20) + HUMANS.map(({ id }) => id.padStart(20)).join('') + '   (ohne / mit Druck / mit starken Nerven)');
  for (const { label, rival, format } of careerSteps()) {
    const hot = { ...format, pressure: pressureAt(label) };
    const cells = HUMANS.map((player) => [versus(player, assist, rival, format, count), versus(player, assist, rival, hot, count), versus(player, assist, rival, hot, count, 'ring', strong)].map(({ won }) => (100 * won).toFixed(0)).join(' / '));
    console.log(`${label} (${rival.strength})`.padEnd(20) + cells.map((cell) => cell.padStart(20)).join(''));
  }
};

/** Wellengang am Hafen und die Stimmung im Festzelt, jeweils gegen dasselbe Match ohne. */
export const runPlaces = (assist: AssistId, count: number): void => {
  const places: [string, Partial<MatchFormat>][] = [['Hafen', { swell: true, pressure: { stage: STAGE.hafen } }], ['Festzelt', { tent: true, pressure: { stage: STAGE.zelt } }]];
  console.log(assist.padEnd(24) + HUMANS.map(({ id }) => id.padStart(12)).join('') + '   (ohne / mit)');
  for (const [name, extra] of places) {
    for (const [id, strength] of [['kalle', 36], ['bruno', 45], ['selma', 57], ['rex', 65]] as const) {
      const format = x01Format(501, 'double', 2);
      const cells = HUMANS.map((player) => [format, { ...format, ...extra }].map((entry) => (100 * versus(player, assist, { baseId: id, strength }, entry, count).won).toFixed(0)).join(' / '));
      console.log(`${name} ${id} (${strength})`.padEnd(24) + cells.map((cell) => cell.padStart(12)).join(''));
    }
  }
};

const LONG = x01Format(501, 'double', 1);

export const run = (assist: AssistId, count: number): void => {
  const row = (label: string, cells: string[]): void => console.log(label.padEnd(20) + cells.map((cell) => cell.padStart(12)).join(''));
  row(assist, HUMANS.map(({ id }) => id));
  for (const strategy of ['ring', 'early'] as const) {
    row(`Schnitt ${strategy}`, HUMANS.map((player) => versus(player, assist, opponentAt('heinz', 0), LONG, count, strategy).average.toFixed(1)));
  }
  for (const { label, rival, format } of careerSteps()) {
    row(`${label} (${rival.strength})`, HUMANS.map((player) => {
      const { won, visits } = versus(player, assist, rival, format, count);
      return `${(100 * won).toFixed(0)} % /${visits.toFixed(0)}`;
    }));
  }
};
