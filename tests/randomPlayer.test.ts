import { describe, expect, it } from 'vitest';
import { botBanks, planBotDart } from '../src/game/ai/botPlanner';
import { RIVALS } from '../src/game/ai/roster';
import { bookRecord, withDaily } from '../src/game/career/career';
import { emptied, isDue, record, startRecorder, type Recorder } from '../src/game/career/stats';
import { ExtrasKeeper } from '../src/game/extras/keeper';
import { GameClock } from '../src/game/flow/GameClock';
import type { FlowEffect, MatchState } from '../src/game/flow/matchFlow';
import { MatchRunner } from '../src/game/flow/matchRunner';
import {
  CHALLENGE_FORMAT, CLOCK_FORMAT, COUNT_UP_FORMAT, CRICKET_FORMAT, FINISH_FORMAT, arcadeModeFormat, botSeat, drillFormat, engineFor, humanSeat, isTraining, matchConfig, x01Format
} from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { ARCADE_MODE_IDS, ARCADE_NEEDS } from '../src/game/flow/modes/arcadeModes';
import { SEGMENTS, fieldById, type FieldId } from '../src/game/rules/board';
import { SKILL_IDS } from '../src/game/rpg/state';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { mulberry } from './helpers';
import { thrown } from './thrown';

/** Mehr davon mit `RUNDEN=1000 npx vitest run tests/randomPlayer.test.ts`. */
const ROUNDS = Number(process.env.RUNDEN ?? 12);
const MOST_STEPS = 60000;
const DAYS = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-04'];

const FORMATS: [string, MatchFormat][] = [
  ['x01 301', x01Format(301, 'single')],
  ['x01 501 Doppel-Out, zwei Legs', x01Format(501, 'double', 2)],
  ['x01 170 Master-Out', x01Format(170, 'master')],
  ['Challenge', CHALLENGE_FORMAT],
  ['Rund um die Uhr', CLOCK_FORMAT],
  ['Finish', FINISH_FORMAT],
  ['Cricket', CRICKET_FORMAT],
  ['Count-Up', COUNT_UP_FORMAT],
  ...SKILL_IDS.map((id): [string, MatchFormat] => [`Übung ${id}`, drillFormat(id)]),
  ...ARCADE_MODE_IDS.map((id): [string, MatchFormat] => [id, id === 'boss' ? { ...arcadeModeFormat(id), stage: 2 } : arcadeModeFormat(id)])
];

const seatsFor = (format: MatchFormat, next: () => number) => {
  const need = ARCADE_NEEDS[format.mode as keyof typeof ARCADE_NEEDS];
  const solo = format.mode === 'challenge' || format.mode === 'finish' || format.mode === 'drill';
  const count = solo ? 1 : need === 'duel' ? 2 : need === 'team' ? 1 + Math.floor(next() * 2) : Math.max(1 + Math.floor(next() * 4), format.mode === 'killer' || format.mode === 'cutthroat' ? 2 : 1);
  const seats = Array.from({ length: count }, (_, i) =>
    i === 0 ? humanSeat('Du', 'owner') : need === 'team' || next() < 0.3 ? humanSeat(`Gast ${i}`, i === 1 ? 'guest' : 'guest2') : botSeat(`Bot ${i}`, RIVALS[Math.floor(next() * RIVALS.length)].id)
  );
  return seats;
};

/** Wirft mal gezielt, mal irgendwohin, mal daneben und mal einen Abpraller. */
const anyThrow = (state: MatchState, next: () => number) => {
  const luck = next();
  // Übungen, Challenge und Finish kennen keinen Computergegner, von dem sich ein guter Wurf leihen ließe.
  const hasPlan = !['challenge', 'finish', 'drill', 'bomb'].includes(state.format.mode);
  if (luck < 0.55 && hasPlan) {
    const seats = state.seats.map((seat, i) => (i === state.seat ? botSeat('ich', 'rex') : seat));
    return { ...planBotDart({ ...state, seats }, { seed: Math.floor(next() * 1e9), throwId: state.throwId, dart: state.dartInVisit } as never), breakdown: null };
  }
  if (luck < 0.62) return thrown();
  const kind = 'SDT'[Math.floor(next() * 3)];
  const settled = thrown(`${kind}${SEGMENTS[Math.floor(next() * 20)]}` as FieldId);
  return luck < 0.67 ? { ...settled, settled: { ...settled.settled, kind: 'bounce' as const, field: fieldById('MISS'), score: 0 } } : settled;
};

const playOne = (format: MatchFormat, seed: number) => {
  const next = mulberry(seed);
  let save: SaveV2 = withDaily(defaultSave(), DAYS[0]);
  let day = 0;
  let saved: MatchState | null = null;
  let recorder: Recorder | null = null;
  let last: MatchState | null = null;
  const seen = { won: 0, result: 0, resumed: 0 };
  const store = { get data() { return save; }, update: (edit: (data: SaveV2) => void) => { save = structuredClone(save); edit(save); } };
  const extras = new ExtrasKeeper(store, () => DAYS[day]);
  const setup = () => ({ day: save.daily?.day ?? DAYS[day], goalId: save.daily?.goalId ?? null, assist: 'normal' as const });
  const book = (rec: Recorder): void => { save = bookRecord(save, rec).save; };
  const onFlow = (effect: FlowEffect, state: MatchState): void => {
    last = state;
    if (effect.t === 'matchWon') seen.won += 1;
    if (effect.t === 'phase' && effect.phase === 'result') seen.result += 1;
    if (recorder) {
      recorder = record(recorder, effect);
      if (isDue(recorder, effect)) { book(recorder); recorder = emptied(recorder); }
    }
    extras.follow(effect, state);
  };
  const open = (begin: (runner: MatchRunner) => void): MatchRunner => {
    const runner = new MatchRunner({ engine: engineFor(format.mode), planBotDart, botBanks }, new GameClock(), onFlow, (state) => { saved = state && (JSON.parse(JSON.stringify(state)) as MatchState); });
    begin(runner);
    recorder = runner.state && startRecorder(runner.state, setup());
    if (runner.state) extras.begin(runner.state);
    return runner;
  };
  const close = (runner: MatchRunner): void => {
    // Wie beim Verlassen im Spiel: Vom offenen Wurf zählt nur, was das Dart-Set erlebt hat.
    if (recorder && recorder.tally.set.darts > 0) book({ ...recorder, tally: { ...emptied(recorder).tally, set: recorder.tally.set } });
    recorder = null;
    extras.end();
    runner.dispose();
  };
  const seats = seatsFor(format, next);
  let runner = open((fresh) => fresh.start(matchConfig(format, seats, seed, Math.floor(next() * seats.length))));
  let steps = 0;
  for (; steps < MOST_STEPS && seen.result === 0; steps += 1) {
    const { state } = runner;
    if (!state) break;
    const luck = next();
    if (luck < 0.004 && !isTraining(format.mode)) {
      close(runner);
      const again = parseMatch(saved);
      if (!again) throw new Error(`Stand unlesbar in ${state.phase}`);
      if (next() < 0.3) { day = Math.min(DAYS.length - 1, day + 1); save = withDaily(save, DAYS[day]); }
      seen.resumed += 1;
      runner = open((fresh) => fresh.restore({ ...again, paused: false, holding: false }));
    } else if (luck < 0.02) {
      runner.send({ t: 'pause' });
      runner.send({ t: 'tick', dtMs: 5000 });
      runner.send({ t: 'holdStart' });
      runner.send({ t: 'resume' });
    } else if (luck < 0.05) runner.skip();
    else if (luck < 0.08) runner.send({ t: 'continue' });
    else if (luck < 0.09) runner.send({ t: 'bank' });
    else if (luck < 0.1) runner.send({ t: 'landed', throwId: state.throwId - 1 });
    else if (state.phase === 'aiming' && luck < 0.5) {
      runner.send({ t: 'holdStart' });
      if (next() < 0.1) runner.send({ t: 'holdCancel' });
      else runner.send({ t: 'release', settled: anyThrow(state, next) as never });
    } else if (state.phase === 'flight' && luck < 0.7) runner.send({ t: 'landed', throwId: state.throwId });
    else runner.send({ t: 'tick', dtMs: 40 + next() * 400 });
  }
  return { save, seen, steps, saved: saved as MatchState | null, last: last as MatchState | null };
};

describe('Zufallsspieler', () => {
  it.each(FORMATS)('%s: jedes Match endet, kein Dart zählt doppelt', (_name, format) => {
    for (let round = 0; round < ROUNDS; round += 1) {
      const seed = 7000 + round * 13;
      const { save, seen, steps, saved, last } = playOne(format, seed);
      const at = `Startwert ${seed}, ${steps} Schritte, ${seen.resumed} mal fortgesetzt`;
      expect(seen.result, at).toBe(1);
      expect(seen.won, at).toBe(last?.winner == null ? 0 : 1);
      if (last && last.seats.length > 1 && format.mode !== 'bomb') expect(last.winner, at).not.toBeNull();
      expect(saved, at).toBeNull();
      const own = last?.stats[0].darts ?? 0;
      if (format.mode === 'drill') continue;
      const sets = Object.values(save.setStats ?? {}).reduce((sum, set) => sum + (set?.darts ?? 0), 0);
      expect(sets, `Darts des Sets, ${at}`).toBe(own);
      if (format.mode === 'x01') expect(save.stats.darts, `Darts der Statistik, ${at}`).toBe(own);
      expect(Object.values(save.stats.perMode).reduce((sum, { played }) => sum + played, 0), at).toBe(1);
      expect(save.wallet.coins, at).toBeGreaterThanOrEqual(0);
      expect(parseSave(JSON.parse(JSON.stringify(save))), at).toBeTruthy();
    }
  });
});
