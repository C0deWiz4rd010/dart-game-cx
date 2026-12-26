import { describe, expect, it } from 'vitest';
import { UNLOCKS, bookById, isUnlocked } from '../src/game/career/career';
import { LEAGUE, isOpenStep, leagueConfig, leagueStrength, nextStep, stepByMatch } from '../src/game/career/league';
import { planBotDart } from '../src/game/ai/botPlanner';
import { createMatch, reduce, skipToHuman, type MatchState } from '../src/game/flow/matchFlow';
import { arcadeModeFormat, botSeat, engineFor, humanSeat, matchConfig } from '../src/game/flow/matchSetup';
import { BOSS_GLIMPSE_MS, BOSS_ROUNDS, BOSS_TIMES, bossMode, bossRound, type BossStage, type BossState } from '../src/game/flow/modes/bossMode';
import { SEGMENTS, fieldById } from '../src/game/rules/board';
import { toScoredDart } from '../src/game/rules/x01';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { positionAt, velocityAt, type FlightPath } from '../src/game/throw/flightPath';
import { careerDe } from '../src/ui/texts/career.de';
import { leagueDe } from '../src/ui/texts/league.de';
import { thrown } from './thrown';

const DAY = '2026-12-26';
const ME = humanSeat('Du', 'owner');
const dart = (id: string) => toScoredDart({ kind: 'stuck', point: { x: 0, y: 0 }, field: fieldById(id), score: fieldById(id).score });
const start = (stage: BossStage, seed = 5): BossState => bossMode.init({ ...arcadeModeFormat('boss'), stage }, 2, seed);
const inRound = (state: BossState, round: number): BossState => ({ ...state, rounds: { ...state.rounds, visits: [round, round] } });
const win = (save: SaveV2, id: string): SaveV2 => {
  const step = LEAGUE.find((entry) => entry.id === id);
  if (!step) throw new Error(id);
  const { matchId } = leagueConfig(save.career, step, ME, 1);
  const booked = bookById(save, matchId, [1, 0], DAY);
  if (!booked) throw new Error(`${id} ist gesperrt`);
  return booked.save;
};

describe('Lichterduell', () => {
  it('zählt das Leuchtfeld vierfach, für beide dasselbe', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const state = bossMode.beginVisit(start(1, seed), 0);
      const { target } = bossRound(state, 0);
      expect(target).toBeGreaterThanOrEqual(9);
      const lit = bossMode.applyDart(state, 0, dart(`T${target}`), thrown());
      expect(lit.state.points[0]).toBe(target * 3 * BOSS_TIMES);
      const other = SEGMENTS.find((n) => n !== target) ?? 0;
      expect(bossMode.applyDart(state, 0, dart(`S${other}`), thrown()).state.points[0]).toBe(other);
      for (let round = 1; round <= BOSS_ROUNDS; round += 1) expect(bossRound(inRound(state, round), 0)).toEqual(bossRound(inRound(state, round), 1));
      expect(new Set(Array.from({ length: BOSS_ROUNDS }, (_, i) => bossRound(inRound(state, i + 1), 0).target)).size).toBe(BOSS_ROUNDS);
    }
  });

  it('trickst mit jeder Stufe öfter und nie in der ersten Runde', () => {
    const count = (stage: BossStage) => Array.from({ length: BOSS_ROUNDS }, (_, i) => bossRound(inRound(start(stage), i + 1), 0).tricks.length);
    expect(count(1)).toEqual([0, 0, 1, 0, 1, 0, 1, 0]);
    expect(count(2)).toEqual([0, 1, 1, 1, 1, 1, 1, 1]);
    expect(count(3)).toEqual([0, 2, 2, 2, 2, 2, 2, 3]);
  });

  it('zeigt vertauschte Lampen genau gegenüber und bei Stromausfall nur kurz', () => {
    const last = bossMode.beginVisit(inRound(start(3), BOSS_ROUNDS - 1), 0);
    const { target, lamp } = bossRound(last, 0);
    expect((SEGMENTS.indexOf(lamp) - SEGMENTS.indexOf(target) + 20) % 20).toBe(10);
    expect(bossMode.lights?.(last, 0)).toMatchObject({ dark: true });
    expect(bossMode.lights?.(last, 0).targets.length).toBeGreaterThan(0);
    const later = bossMode.tick?.(last, BOSS_GLIMPSE_MS) ?? last;
    expect(bossMode.lights?.(later, 0).targets).toEqual([]);
    expect(bossMode.tick?.(later, 50)).toBe(later);
  });

  it('nimmt unter Zeitdruck den Rest der Aufnahme und läuft weiter', () => {
    const deps = { engine: engineFor('boss'), planBotDart };
    const cfg = matchConfig({ ...arcadeModeFormat('boss'), stage: 3 }, [ME, botSeat('DART-O-MAT', 'dartomat', 10)], 11);
    let state: MatchState = createMatch(cfg, deps);
    const seen = new Set<string>();
    for (let i = 0; i < 4000 && state.phase !== 'result'; i += 1) {
      const step = reduce(state, { t: 'tick', dtMs: 500 }, deps);
      step.effects.forEach(({ t }) => seen.add(t));
      state = step.state;
      const { tricks } = bossRound(state.mode as BossState, state.seat);
      // Ohne Uhr wartet der Automat ewig, also dort danebenwerfen.
      if (state.phase === 'aiming' && !tricks.includes('rush') && !state.playoff) {
        state = reduce(state, { t: 'holdStart' }, deps).state;
        state = reduce(state, { t: 'release', settled: planBotDart({ ...state, seat: 1 }, { matchSeed: 1, leg: 0, visit: i, seat: 1, dart: 0 }) }, deps).state;
      }
    }
    expect(seen.has('timeUp')).toBe(true);
    expect(state.phase).toBe('result');
    expect(state.winner).not.toBeNull();
  });

  it('ist auf Stufe III deutlich schwerer als auf Stufe I', () => {
    const deps = { engine: engineFor('boss'), planBotDart };
    const wins = (offset: number): number =>
      Array.from({ length: 80 }, (_, seed) => skipToHuman(createMatch(matchConfig(arcadeModeFormat('boss'), [botSeat('Lotte', 'lotte'), botSeat('DART-O-MAT', 'dartomat', offset)], seed), deps), deps).state.winner).filter((winner) => winner === 1).length;
    expect(wins(10)).toBeGreaterThan(wins(-10) + 8);
  });
});

describe('Arcade-Liga', () => {
  it('öffnet einen Gegner nach dem anderen und belohnt den Sieg über den Automaten', () => {
    let save = defaultSave();
    expect(LEAGUE.filter((step) => isOpenStep(save.career, step)).map(({ id }) => id)).toEqual(['heinz']);
    for (const { id } of LEAGUE.slice(0, 6)) save = win(save, id);
    expect(nextStep(save.career)?.id).toBe('automat1');
    expect(isUnlocked(save.wallet, 'set:laserlicht')).toBe(false);
    expect(save.achievements.steckerZiehen).toBeUndefined();
    save = win(save, 'automat1');
    expect(isUnlocked(save.wallet, 'set:laserlicht')).toBe(true);
    expect(save.achievements.steckerZiehen).toBe(DAY);
    save = win(win(save, 'automat2'), 'automat3');
    expect(nextStep(save.career)).toBeNull();
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.career.league).toEqual(save.career.league);
  });

  it('zahlt jeden Sieg nur einmal, eine Niederlage nimmt nichts weg', () => {
    const save = defaultSave();
    const { matchId } = leagueConfig(save.career, LEAGUE[0], ME, 1);
    const first = bookById(save, matchId, [1, 0], DAY);
    expect(first?.coins).toBe(38);
    expect(first && bookById(first.save, matchId, [1, 0], DAY)).toBeNull();
    const again = first && bookById(first.save, leagueConfig(first.save.career, LEAGUE[0], ME, 1).matchId, [1, 0], DAY);
    expect(again?.coins).toBe(13);
    const lost = bookById(save, matchId, [0, 1], DAY);
    expect(lost).toMatchObject({ won: false, coins: 5 });
    expect(stepByMatch(lost?.save.career ?? save.career, matchId)?.id).toBe('heinz');
    expect(bookById(save, 'liga:automat1:0', [1, 0], DAY)).toBeNull();
  });

  it('hat zu jedem Schritt Namen, Text und eine passende Stärke', () => {
    for (const step of LEAGUE) {
      expect(leagueDe.says[step.id], step.id).toBeTruthy();
      expect(leagueStrength(step)).toBeGreaterThan(20);
    }
    for (const { needs } of UNLOCKS) expect(careerDe.shop.needs(needs)).not.toContain('undefined');
  });
});

describe('Pfeile aus der Klappe', () => {
  const path: FlightPath = { from: { x: 0, y: 0.8, z: 0.1 }, via: { x: 0.1, y: 1.6, z: 1.9 }, to: { x: 0.05, y: 1.8, z: 0 }, startDelayMs: 0, durationMs: 600 };
  const at = (ms: number) => ({ ...positionAt(path, ms, { x: 0, y: 0, z: 0 }) });

  it('kommen heraus, wenden und treffen mit der Spitze voran genau das Feld', () => {
    expect(at(0)).toEqual(path.from);
    expect(at(600)).toEqual(path.to);
    expect(at(300).z).toBeGreaterThan(0.8);
    expect(velocityAt(path, 20, { x: 0, y: 0, z: 0 }).z).toBeGreaterThan(0);
    expect(velocityAt(path, 590, { x: 0, y: 0, z: 0 }).z).toBeLessThan(0);
    const [a, b, v] = [at(299), at(301), velocityAt(path, 300, { x: 0, y: 0, z: 0 })];
    expect((b.y - a.y) / 0.002).toBeCloseTo(v.y, 2);
  });
});
