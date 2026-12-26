import { planDart } from '../../src/game/ai/planDart';
import type { RivalSpec } from '../../src/game/ai/roster';
import type { BoardSpec, PointMm } from '../../src/game/rules/board';
import { threeDartAverage, type LegTotals } from '../../src/game/rules/average';
import { DARTS_PER_VISIT, applyDart, beginVisit, toScoredDart, visitScore, type X01Config } from '../../src/game/rules/x01';

export interface Seat {
  rival: RivalSpec;
  strengthOffset: number;
  /** Fehlt bei der Sisalscheibe. */
  board?: BoardSpec;
}

export interface VisitKey {
  matchSeed: number;
  leg: number;
  visit: number;
  seat: 0 | 1;
}

/** Eine ganze Aufnahme nach den echten Regeln. */
export const playVisit = (cfg: X01Config, rest: number, opponentRest: number | null, seat: Seat, key: VisitKey) => {
  let visit = beginVisit(rest);
  const stuck: PointMm[] = [];
  for (const dart of [0, 1, 2] as const) {
    const { settled } = planDart({
      rest: visit.rest,
      dartsLeft: (DARTS_PER_VISIT - dart) as 1 | 2 | 3,
      out: cfg.out,
      stuck,
      opponentRest,
      key: { ...key, dart },
      ...seat
    });
    if (settled.kind === 'stuck') stuck.push(settled.point);
    const step = applyDart(cfg, visit, toScoredDart(settled));
    visit = step.visit;
    if (step.visitOver) return { rest: visit.rest, darts: visit.darts.length, points: visitScore(visit, step.verdict), won: step.verdict.kind === 'checkout' };
  }
  throw new Error('Aufnahme ohne Ende');
};

export const MAX_VISITS = 400;

/** Schnitt eines geübten Menschen. Gegen ihn soll die angezeigte Stärke stimmen. */
const HUMAN_PACE = 40;

/**
 * Schnitt bei 501 mit Doppel-Out über ganze Legs. Als Gegner dient jemand, der stur den Schnitt `pace` spielt:
 * So wirkt auch die Nervenstärke mit, ohne dass verlorene und damit abgebrochene Legs den Schnitt verfälschen.
 */
export const measureAverage = (seat: Seat, legs: number, matchSeed: number, pace = HUMAN_PACE): number => {
  const cfg: X01Config = { start: 501, out: 'double' };
  const totals: LegTotals[] = [];
  for (let leg = 0; leg < legs; leg += 1) {
    let rest = cfg.start;
    let dartsThrown = 0;
    let won = false;
    for (let visit = 0; !won; visit += 1) {
      if (visit >= MAX_VISITS) throw new Error(`Leg ohne Ende: ${seat.rival.id}, Startwert ${matchSeed}, Leg ${leg}`);
      const opponentRest = Math.max(2, Math.round(cfg.start - visit * pace));
      const result = playVisit(cfg, rest, opponentRest, seat, { matchSeed, leg, visit, seat: 0 });
      rest = result.rest;
      dartsThrown += result.darts;
      won = result.won;
    }
    totals.push({ points: cfg.start, dartsThrown });
  }
  return threeDartAverage(totals);
};
