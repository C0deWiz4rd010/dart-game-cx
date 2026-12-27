import { chooseTarget } from '../../src/game/ai/target';
import { NUMBERS, addFieldDart, emptyFields, masteryOf, ranksOf, type FieldStats } from '../../src/game/career/fieldStats';
import { STEEL } from '../../src/game/rules/board';
import { streamFor } from '../../src/game/rules/rng';
import { applyDart, beginVisit, toScoredDart } from '../../src/game/rules/x01';
import { ASSISTS } from '../../src/game/throw/assist';
import { BARREL_TYPES } from '../../src/game/throw/dartStats';
import { settleLanding } from '../../src/game/throw/settleLanding';
import { HUMANS, throwAt, usualSpread, type Player } from './measureSets';

const dart = BARREL_TYPES[0].stats;

const thrown = (stats: FieldStats, aim: { x: number; y: number }, player: Player, n: number): { stats: FieldStats; settled: ReturnType<typeof settleLanding> } => {
  const key = { matchSeed: 77, leg: 0, visit: n, seat: 0 as const, dart: 0 as const };
  const settled = settleLanding(throwAt(aim, dart, player, 'normal', key).point, [], { bounce: ASSISTS.normal.bounce, bounceTimes: 1 }, streamFor(key, 'settle'));
  return { stats: addFieldDart(stats, { aim, settled, flightMs: 0, breakdown: null }), settled };
};

/** Wer sich vornimmt, eine Zahl nach der anderen zu vergolden. */
const dedicated = (player: Player): number => {
  let stats = emptyFields();
  let n = 0;
  for (const number of NUMBERS) {
    for (let next = masteryOf(stats, number).next; next && n < 1e5; next = masteryOf(stats, number).next) {
      const field = number === 25 ? 'D25' : next.task === 'doubles' ? `D${number}` : `T${number}`;
      stats = thrown(stats, STEEL.aimPoint(field), player, (n += 1)).stats;
    }
  }
  return n;
};

/** Wer nur 501 spielt: Stufen nach so vielen Darts. */
const playing = (player: Player, marks: readonly number[]): string[] => {
  const cfg = { start: 501, out: 'double' } as const;
  const sigma = usualSpread(player, 'normal', 77);
  let stats = emptyFields();
  let visit = beginVisit(cfg.start);
  let left = 3;
  const out: string[] = [];
  for (let n = 1; n <= marks[marks.length - 1]; n += 1) {
    const { aim } = chooseTarget({ rest: visit.rest, dartsLeft: left as 1 | 2 | 3, out: cfg.out }, sigma, 'best');
    const step = thrown(stats, aim, player, n);
    stats = step.stats;
    const { visit: after, visitOver } = applyDart(cfg, visit, toScoredDart(step.settled));
    left = visitOver || left === 1 ? 3 : left - 1;
    visit = after.rest === 0 ? beginVisit(cfg.start) : left === 3 ? beginVisit(after.rest) : after;
    if (marks.includes(n)) out.push(`${n}: ${[1, 2, 3].map((rank) => ranksOf(stats).filter((r) => r >= rank).length).join('/')}`);
  }
  return out;
};

export const run = (): void => {
  for (const player of HUMANS) console.log(player.id.padEnd(8), `gezielt bis alles Gold: ${dedicated(player)} Darts`, `| nur 501, Bronze/Silber/Gold nach Darts:`, playing(player, [100, 500, 2000, 5000]).join('  '));
};
