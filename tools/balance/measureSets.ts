import { chooseTarget } from '../../src/game/ai/target';
import { DART_SETS } from '../../src/game/darts/catalogue';
import { threeDartAverage, type LegTotals } from '../../src/game/rules/average';
import type { PointMm } from '../../src/game/rules/board';
import { streamFor, type DartKey } from '../../src/game/rules/rng';
import { STEEL } from '../../src/game/rules/board';
import { bestRoute, isFinishDart } from '../../src/game/rules/checkout';
import { DARTS_PER_VISIT, applyDart, beginVisit, isMissed, toScoredDart, type ScoredDart } from '../../src/game/rules/x01';
import { NO_TWEAK, tweakOf, type Gear, type Tweak } from '../../src/game/rpg/gear';
import { FULL_CHARGE, boostOf, fitsStyle, newSpark, sparkAfter, sparkUsed, withBoost, type StyleId } from '../../src/game/rpg/style';
import { ASSISTS, type AssistId } from '../../src/game/throw/assist';
import { BARREL_TYPES, throwParams, type DartStats } from '../../src/game/throw/dartStats';
import { resolveThrow } from '../../src/game/throw/resolveThrow';
import { settleLanding } from '../../src/game/throw/settleLanding';
import { swayAt, swayPhases } from '../../src/game/throw/sway';
import { ABORT_BEFORE_MS, FIRST_RING_MS } from '../../src/game/throw/timing';

/** Annahmen über Menschen, noch ohne Messung am Handy. */
export interface Player {
  id: string;
  /** Streuung der Hand beim Zielen je Achse. */
  aimMm: number;
  /** Streuung des Loslassens um den Ringschluss. */
  timingMs: number;
  /** Anteil des Schwankens, den der Spieler nicht ausgleicht. */
  swayLeft: number;
}

export const PLAYERS: readonly Player[] = [
  { id: 'schwach', aimMm: 18, timingMs: 70, swayLeft: 1 },
  { id: 'gut', aimMm: 6, timingMs: 28, swayLeft: 0.6 }
];

/** Drei Stufen für die Karriere. Der mittlere liegt dazwischen, ist also doppelt geschätzt. */
export const HUMANS: readonly Player[] = [PLAYERS[0], { id: 'mittel', aimMm: 11, timingMs: 45, swayLeft: 0.8 }, PLAYERS[1]];

/** `ring` lässt am Ringschluss los, `early` lange davor und gleicht den Versatz beim Zielen aus. Das darf sich nie lohnen. */
export type Strategy = 'ring' | 'early';
const EARLY_MS = { mean: 640, spread: 80, min: 420, max: 840 };

const holdOf = (player: Player, strategy: Strategy, roll: number): number =>
  strategy === 'early'
    ? Math.min(Math.max(EARLY_MS.mean + roll * EARLY_MS.spread, EARLY_MS.min), EARLY_MS.max)
    : Math.max(ABORT_BEFORE_MS, FIRST_RING_MS + roll * player.timingMs);

export const throwAt = (aim: PointMm, dart: DartStats, player: Player, assistId: AssistId, key: DartKey, strategy: Strategy = 'ring', tweak: Tweak & { speed?: number } = NO_TWEAK) => {
  const assist = ASSISTS[assistId];
  const human = streamFor(key, 'mood');
  const at = { x: aim.x + human.gauss() * player.aimMm, y: aim.y + human.gauss() * player.aimMm };
  const holdMs = holdOf(player, strategy, human.gauss());
  const sway = swayAt(holdMs, throwParams(dart).swayMm * assist.sway * tweak.sway * player.swayLeft, swayPhases(streamFor(key, 'sway')), tweak.tiredMs);
  return resolveThrow({ aim: at, swayShown: sway, holdMs, calibrationMs: 0, dart, assist, tweak }, streamFor(key, 'skill'));
};

/** Mittlere Streuung je Achse mit dem Standarddart. Danach wählt der Spieler sein Ziel, mit jedem Set das gleiche. */
export const usualSpread = (player: Player, assist: AssistId, seed: number, strategy: Strategy = 'ring', lift = 0): number => {
  const throws = 2000;
  let sum = 0;
  for (let visit = 0; visit < throws; visit += 1) {
    const p = throwAt({ x: 0, y: lift }, BARREL_TYPES[0].stats, player, assist, { matchSeed: seed, leg: 0, visit, seat: 1, dart: 0 }, strategy).point;
    sum += p.x * p.x + p.y * p.y;
  }
  return Math.sqrt(sum / (2 * throws));
};

const MAX_VISITS = 400;
/** Ohne Timing wirken Tempo und Nachsicht nicht, deshalb zählt „ruhig“ nicht zur Abwägung. */
export const BALANCED_ASSISTS = ['locker', 'normal', 'profi'] as const satisfies readonly AssistId[];
/** Größter erlaubter Abstand zwischen bestem und schwächstem Set, gemessen am Mittel aller Sets. */
export const MAX_BAND = 0.07;

/** Was außer den vier Werten am Platz steht. */
export type Body = Pick<Gear, 'nerve' | 'stamina' | 'trait' | 'traitUp'> & {
  style?: StyleId;
  /** `now` zündet den Kniff sofort, `finish` spart ihn für Darts, die das Leg beenden können. */
  use?: 'now' | 'finish';
};

/** Zählt mit, wie oft der Kniff in allen Legs bereit war und benutzt wurde. */
export const sparkCount = { used: 0, legs: 0 };
export const NO_BODY: Body = { nerve: 0, stamina: 0, trait: null };

/** Schnitt über ganze Legs 501 mit Doppel-Out. Gleicher Startwert heißt für jeden Dart gleiche Hand und gleiches Glück. */
export const measureSet = (dart: DartStats, player: Player, assist: AssistId, legs: number, matchSeed: number, body: Body = NO_BODY): number => {
  const cfg = { start: 501, out: 'double' } as const;
  const sigma = usualSpread(player, assist, matchSeed);
  const totals: LegTotals[] = [];
  const { style, use = 'now' } = body;
  for (let leg = 0; leg < legs; leg += 1) {
    let rest: number = cfg.start;
    let dartsThrown = 0;
    let visit = 0;
    let missedDouble = '';
    let spark = newSpark();
    sparkCount.legs += 1;
    for (; rest > 0 && visit < MAX_VISITS; visit += 1) {
      let open = beginVisit(rest);
      const stuck: PointMm[] = [];
      let last: ScoredDart | null = null;
      for (const d of [0, 1, 2] as const) {
        const key: DartKey = { matchSeed, leg, visit, seat: 0, dart: d };
        const { aim } = chooseTarget({ rest: open.rest, dartsLeft: (DARTS_PER_VISIT - d) as 1 | 2 | 3, out: cfg.out }, sigma, 'best');
        const target = STEEL.fieldAt(aim);
        const finishing = isFinishDart(open.rest, cfg.out);
        const plan = bestRoute(open.rest, DARTS_PER_VISIT - d, cfg.out)?.darts[0] ?? null;
        if (style && spark.charge >= FULL_CHARGE && fitsStyle(style, target, plan) && (use === 'now' || finishing)) spark = { ...spark, armed: true };
        const boost = style && spark.armed ? boostOf(style, assist) : null;
        const own = tweakOf(body, { dart: d, missed: last !== null && isMissed(last), aimed: target, finishing, again: missedDouble === target.id, visit: visit + 1 });
        const tweak = withBoost(own, boost);
        const raw = throwAt(aim, dart, player, assist, key, 'ring', tweak);
        const settled = settleLanding(raw.point, stuck, { bounce: ASSISTS[assist].bounce, bounceTimes: tweak.bounce }, streamFor(key, 'settle'));
        if (settled.kind === 'stuck') stuck.push(settled.point);
        last = toScoredDart(settled);
        if (style) {
          const { timing, swayMm } = raw.breakdown;
          const landed = { aimed: target, hit: settled.kind === 'stuck' && settled.field.ring !== 'miss' ? settled.field : null, plan, leftMm: Math.hypot(swayMm.x, swayMm.y), onTime: ASSISTS[assist].timing === 0 ? null : timing.effectiveMs === 0 };
          if (sparkUsed(style, spark, landed)) sparkCount.used += 1;
          spark = sparkAfter(style, spark, landed);
        }
        missedDouble = target.isDouble && last.fieldId !== target.id ? target.id : '';
        const step = applyDart(cfg, open, last);
        open = step.visit;
        dartsThrown += 1;
        if (step.visitOver) break;
      }
      rest = open.rest;
    }
    if (rest > 0) throw new Error(`Leg ohne Ende: ${player.id}, ${assist}, Leg ${leg}`);
    totals.push({ points: cfg.start, dartsThrown });
  }
  return threeDartAverage(totals);
};

export interface Column {
  player: Player;
  assist: AssistId;
  /** Schnitt je Set, in der Reihenfolge von `DART_SETS`. */
  averages: number[];
  band: number;
}

export const measureColumn = (player: Player, assist: AssistId, legs: number, seed: number): Column => {
  const averages = DART_SETS.map((set) => measureSet(set.stats, player, assist, legs, seed));
  const mean = averages.reduce((sum, value) => sum + value, 0) / averages.length;
  return { player, assist, averages, band: (Math.max(...averages) - Math.min(...averages)) / mean };
};

export const rankOf = (averages: readonly number[], index: number): number => 1 + averages.filter((value) => value > averages[index]).length;

export const run = (assists: readonly AssistId[], legs: number): void => {
  const columns = assists.flatMap((assist) => PLAYERS.map((player) => measureColumn(player, assist, legs, 20261224)));
  const row = (label: string, cells: string[]): void => console.log(label.padEnd(16) + cells.map((cell) => cell.padStart(16)).join(''));
  row('', columns.map(({ player, assist }) => `${player.id}/${assist}`));
  DART_SETS.forEach((set, i) => row(set.id, columns.map(({ averages }) => `${averages[i].toFixed(2)} (${rankOf(averages, i)})`)));
  row('Spanne', columns.map(({ band }) => `${(100 * band).toFixed(1)} %`));
};
