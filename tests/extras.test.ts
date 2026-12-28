import { describe, expect, it } from 'vitest';
import { settle, parseUnseen } from '../src/game/album/award';
import { coasterById } from '../src/game/album/coasters';
import { medalById } from '../src/game/album/medals';
import { cardById, cardMatch, withMeeting } from '../src/game/album/rivals';
import { botBanks, planBotDart } from '../src/game/ai/botPlanner';
import { ARCADE_RIVALS, RIVALS } from '../src/game/ai/roster';
import { betterThrow, parseBestThrow, throwWorth } from '../src/game/extras/bestThrow';
import { accept, countErrands, ERRANDS, errandsOf, giveBack, isFull, MAX_ERRANDS, offerOf, parseErrands, startErrands, type ErrandState } from '../src/game/extras/errands';
import { followGhost, ghostKey, ghostSeat, isBetter, parseGhosts, startGhost, type Ghost } from '../src/game/extras/ghosts';
import { ExtrasKeeper } from '../src/game/extras/keeper';
import { isCode, press } from '../src/game/extras/secretCode';
import { bookWeekly, taskOf, tierOf, WEEKLY, WEEKLY_COINS, weekOf, weeklyMatchId, weeklyOf, weeklySeed } from '../src/game/extras/weekly';
import { daysBetween } from '../src/game/systems/day';
import { createMatch, skipToHuman, type FlowDeps, type FlowEffect, type MatchState, type SeatConfig } from '../src/game/flow/matchFlow';
import { arcadeModeFormat, botSeat, COUNT_UP_FORMAT, engineFor, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { extrasDe } from '../src/ui/texts/extras.de';

const ALL_RIVALS = [...RIVALS, ...ARCADE_RIVALS].map(({ id }) => id);
const depsOf = (format: MatchFormat): FlowDeps => ({ engine: engineFor(format.mode), planBotDart, botBanks });

/** Lässt einen Gegner auf dem Platz des Besitzers spielen, so entsteht ein ganzes eigenes Match. */
const ownRun = (format: MatchFormat, seed: number, seats: SeatConfig[] = [{ ...botSeat('Ich', 'lotte'), profile: 'owner' }]): { start: MatchState; end: MatchState; effects: FlowEffect[] } => {
  const deps = depsOf(format);
  const start = createMatch(matchConfig(format, seats, seed), deps);
  const { state, effects } = skipToHuman(start, deps);
  return { start, end: state, effects };
};
const withErrand = (id: string): SaveV2 => ({ ...defaultSave(), errands: { open: [{ id, n: 0 }], done: {} } });

describe('Aufträge', () => {
  it('haben Text und Spruch, und jeder Gast hat mindestens drei', () => {
    for (const { id, from, coins, target } of ERRANDS) {
      expect(extrasDe.errands.textOf(id), id).not.toBe('');
      expect(extrasDe.errands.saysOf(id), id).not.toBe('');
      expect(ALL_RIVALS).toContain(from);
      expect(coins).toBeGreaterThan(0);
      expect(target).toBeGreaterThan(0);
      expect(ERRANDS.filter((errand) => errand.from === from).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('nimmt höchstens drei an und gibt sie wieder zurück', () => {
    let errands: ErrandState = { open: [], done: {} };
    for (const who of ['heinz', 'mia', 'kalle', 'bruno']) errands = accept({ ...defaultSave(), errands }, who);
    expect(errands.open).toHaveLength(MAX_ERRANDS);
    expect(isFull({ ...defaultSave(), errands })).toBe(true);
    expect(accept({ ...defaultSave(), errands }, 'heinz')).toBe(errands);
    const { id } = errands.open[0];
    expect(giveBack({ ...defaultSave(), errands }, id).open.some((entry) => entry.id === id)).toBe(false);
    expect(offerOf({ errands }, 'dartomat')).toBeNull();
  });

  it('lässt sich jeder in einem echten Spiel erledigen', () => {
    const formats: MatchFormat[] = [x01Format(501, 'double', 3), COUNT_UP_FORMAT, { ...x01Format(301, 'single', 1), board: 'soft' }];
    const seats = [{ ...botSeat('Ich', 'rex'), profile: 'owner' as const }, botSeat('Heinz', 'heinz')];
    // Der Fortschritt bleibt von Match zu Match.
    const saves = new Map(ERRANDS.filter(({ arcade }) => !arcade).map(({ id }) => [id, withErrand(id)]));
    for (let seed = 1; seed <= 60 && saves.size > 0; seed += 1) {
      const { start, end, effects } = ownRun(formats[seed % 3], seed, seats);
      for (const [id, save] of [...saves]) {
        let run = startErrands(start);
        for (const effect of effects) {
          if (!run) break;
          const step = countErrands(save, run, effect, end);
          run = step.run;
          save.errands = step.errands;
          if (step.finished.length > 0) saves.delete(id);
        }
      }
    }
    expect([...saves.keys()]).toEqual([]);
  });

  it('zählen Treffer auch, wo der Modus keine Punkte dafür gibt', () => {
    const save = withErrand('blinken');
    const { start, end } = ownRun(arcadeModeFormat('territory'), 5);
    const run = startErrands(start);
    const dart = { fieldId: 'T20', points: 0, bounced: false } as never;
    const scored = { t: 'dartScored', seat: 0, throwId: 1, verdict: { kind: 'ok' }, dart, couldFinish: false } as unknown as FlowEffect;
    expect(run && countErrands(save, run, scored, end).errands.open).toEqual([{ id: 'blinken', n: 1 }]);
    // Ein Tausch gilt für den ganzen Tag, auch wenn danach etwas zählt.
    save.errands = { ...save.errands!, swapped: '2026-12-27' } as never;
    expect(run && countErrands(save, run, scored, end).errands).toMatchObject({ swapped: '2026-12-27' });
  });

  it('zahlt nach der ersten Runde die Hälfte und überlebt kaputte Stände', () => {
    const [first] = ERRANDS.filter(({ from }) => from === 'heinz');
    expect(offerOf({ errands: { open: [], done: { heinz: 3 } } }, 'heinz')).toMatchObject({ errand: first, coins: Math.round(first.coins / 20) * 10 });
    expect(parseErrands({ open: [{ id: first.id, n: 99 }, { id: first.id, n: 0 }, 'x', { id: 'gibtsnicht' }], done: { heinz: 2, wer: 4 } })).toEqual({ open: [{ id: first.id, n: first.target - 1 }], done: { heinz: 2 } });
    expect(parseErrands(null)).toEqual({ open: [], done: {} });
  });
});

describe('Geisterduell', () => {
  const ghostOf = (format: MatchFormat, seed: number): Ghost => {
    const { start, end, effects } = ownRun(format, seed);
    let run = startGhost(start);
    let best: Ghost | null = null;
    for (const effect of effects) {
      if (!run) break;
      const step = followGhost(run, effect, end);
      run = step.run;
      const next = step.won && { ...step.won, day: '2026-12-26', set: '' };
      if (next && isBetter(next, best ?? undefined)) best = next;
    }
    if (!best) throw new Error('kein Geist');
    return best;
  };

  it('wirft genau die gespeicherten Würfe und kommt auf dasselbe Ergebnis', () => {
    for (const format of [x01Format(301, 'double', 1), x01Format(501, 'single', 1), COUNT_UP_FORMAT, { ...COUNT_UP_FORMAT, board: 'soft' as const }]) {
      const ghost = ghostOf(format, 77);
      const { effects, end } = ownRun(ghost.format, 5, [ghostSeat('Geist', ghost)]);
      const thrown = effects.flatMap((effect) => (effect.t === 'dartScored' ? [effect.settled.settled.field.id] : []));
      expect(thrown).toEqual(ghost.throws.map(([, , field]) => field));
      if (format.mode === 'countup') expect(engineFor('countup').score?.(end.mode, 0)).toBe(ghost.score);
      else expect(end.winner).toBe(0);
    }
  });

  it('bleibt beim Speichern erhalten, Unpassendes verschwindet', () => {
    const ghost = ghostOf(x01Format(301, 'double', 1), 12);
    const key = ghostKey(ghost.format) ?? '';
    expect(parseGhosts(JSON.parse(JSON.stringify({ [key]: ghost })))).toEqual({ [key]: ghost });
    expect(parseGhosts({ falsch: ghost, [key]: { ...ghost, throws: [[1, 2, 'gibtsnicht', 1]] } })).toEqual({});
  });

  it('merkt sich nach dem Fortsetzen mitten im Leg nichts Halbes', () => {
    const { start } = ownRun(x01Format(301, 'double', 1), 3);
    expect(startGhost({ ...start, unitDarts: [4] })?.throws).toBeNull();
  });
});

describe('Automat der Woche', () => {
  it('rechnet Kalenderwochen nach ISO, auch am Jahreswechsel', () => {
    expect(['2026-12-26', '2026-12-31', '2027-01-03', '2027-01-04', '2024-12-30', '2021-01-01'].map(weekOf)).toEqual(['2026-W52', '2026-W53', '2026-W53', '2027-W01', '2025-W01', '2020-W53']);
  });

  it('wechselt jede Woche und bringt alle Aufgaben unter', () => {
    const weeks = Array.from({ length: 104 }, (_, i) => weekOf(new Date(Date.UTC(2026, 11, 21) + i * 7 * 86_400_000).toISOString().slice(0, 10)));
    expect(new Set(weeks).size).toBe(104);
    const tasks = weeks.map((week) => taskOf(week).id);
    expect(tasks.every((id, i) => i === 0 || id !== tasks[i - 1])).toBe(true);
    expect(new Set(tasks).size).toBe(WEEKLY.length);
    expect(new Set(weeks.map(weeklySeed)).size).toBe(104);
  });

  it('hat aufsteigende Ziele, gleiche Bedingungen und einen Text', () => {
    for (const task of WEEKLY) {
      const [a, b, c] = task.goals;
      expect(a < b && b < c, task.id).toBe(true);
      expect(task.format).toMatchObject({ board: 'soft', fair: true });
      expect([0, a, b, c].map((score) => tierOf(task, score))).toEqual([0, 1, 2, 3]);
      expect(extrasDe.weekly.textOf(task.id)).not.toBe('');
    }
  });

  it('zählt Wochen richtig über Jahreswechsel, Woche 53 und Zeitumstellung', () => {
    expect(['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04', '2024-12-30', '2021-01-01'].map(weekOf)).toEqual(['2026-W52', '2026-W53', '2026-W53', '2027-W01', '2025-W01', '2020-W53']);
    const held = { week: '2026-W53', best: 5, tier: 1 as const };
    expect(weeklyOf({ weekly: held }, '2026-W52')).toBe(held);
    expect(weeklyOf({ weekly: held }, '2026-W51')).toMatchObject({ week: '2026-W51', best: 0 });
    expect(weeklyOf({ weekly: held }, '2027-W01')).toMatchObject({ week: '2027-W01', best: 0 });
    expect(weeklyOf({ weekly: { ...held, week: '2027-W01' } }, '2026-W53').week).toBe('2027-W01');
    // Die Nacht der Umstellung hat 23 oder 25 Stunden.
    expect([daysBetween('2026-03-30', '2026-03-29'), daysBetween('2026-10-26', '2026-10-25'), daysBetween('2027-01-01', '2026-12-31')]).toEqual([1, 1, 1]);
  });

  it('zahlt jede Stufe nur einmal und nimmt keine alte Woche mehr an', () => {
    const week = '2026-W52';
    const { end } = ownRun(taskOf(week).format, 9);
    const played: MatchState = { ...end, matchId: weeklyMatchId(week) };
    const first = bookWeekly({}, played);
    expect(first?.score).toBeGreaterThan(0);
    expect(first?.coins).toBe(WEEKLY_COINS.slice(0, first?.weekly.tier).reduce((sum, coins) => sum + coins, 0));
    expect(bookWeekly({ weekly: first?.weekly }, played)).toMatchObject({ coins: 0, tier: 0 });
    expect(bookWeekly({ weekly: { week: '2027-W01', best: 1, tier: 1 } }, played, '2027-W01')).toBeNull();
    // Mitternacht zum Montag im Match: Der Versuch gehört noch zur alten Woche.
    expect(bookWeekly({}, played, '2026-W53')?.weekly.week).toBe(week);
    // Ein Stand aus ferner Zukunft kam von einer falsch gestellten Uhr.
    expect(bookWeekly({ weekly: { week: '2030-W01', best: 9999, tier: 3 } }, played, week)?.weekly).toEqual(first?.weekly);
    expect(bookWeekly({}, end)).toBeNull();
  });
});

describe('Wurf des Tages und Geheimcode', () => {
  it('schätzt schwere Felder und die Mitte höher', () => {
    const none = { x: 0, y: 0 };
    expect(throwWorth('steel', 'S20', { x: 0, y: 140 }, false)).toBeNull();
    const [far, near] = [4, 0].map((dx) => throwWorth('steel', 'T20', { x: dx, y: 103 }, false) ?? 0);
    expect(near).toBeGreaterThan(far);
    expect(throwWorth('steel', 'D20', { x: 0, y: 166 }, true)).toBeGreaterThan(throwWorth('steel', 'D25', none, false) ?? Infinity);
  });

  it('nimmt nur eigene Würfe, und am nächsten Tag beginnt es neu', () => {
    const { effects } = ownRun(x01Format(501, 'double', 1), 21);
    const collect = (seat: number, old?: ReturnType<typeof parseBestThrow>, day = '2026-12-26') => effects.reduce((best, effect) => betterThrow(best, effect, seat, { day, board: 'steel', set: 'a' }) ?? best, old);
    const best = collect(0);
    expect(best?.day).toBe('2026-12-26');
    expect(collect(1)).toBeUndefined();
    expect(collect(0, { ...(best as NonNullable<typeof best>), worth: 999 }, '2026-12-27')?.day).toBe('2026-12-27');
    expect(parseBestThrow(JSON.parse(JSON.stringify(best)))).toEqual(best);
    expect(parseBestThrow({ ...best, field: 'X' })).toBeUndefined();
  });

  it('erkennt die Folge auch mitten im Drücken', () => {
    const type = (keys: number[]): boolean => isCode(keys.reduce(press, [] as number[]));
    expect([type([3, 1, 4, 1]), type([2, 2, 3, 1, 4, 1]), type([3, 1, 4]), type([3, 1, 4, 2])]).toEqual([true, true, false, false]);
  });
});

describe('Mitschreiben', () => {
  it('bucht Lohn, Geist und besten Wurf in den Spielstand, und der übersteht das Laden', () => {
    const store = { data: withErrand('stammplatz'), update: (edit: (save: SaveV2) => void) => edit(store.data) };
    store.data.wallet.coins = 0;
    const keeper = new ExtrasKeeper(store, () => '2026-12-26');
    const { start, end, effects } = ownRun(x01Format(501, 'double', 2), 4);
    keeper.begin(start);
    const news = effects.flatMap((effect) => keeper.follow(effect, end));
    expect(news.map(({ t }) => t)).toEqual(['errand']);
    expect(store.data.wallet.coins).toBeGreaterThan(0);
    expect(errandsOf(store.data).open).toEqual([]);
    expect(Object.keys(store.data.ghosts ?? {})).toHaveLength(1);
    const loaded = parseSave(JSON.parse(JSON.stringify(store.data)));
    expect(loaded).toMatchObject({ errands: store.data.errands, ghosts: store.data.ghosts, bestThrow: store.data.bestThrow });
    // Ein zweiter Tab mit altem Stand zahlt nicht noch einmal.
    const old = { ...withErrand('stammplatz') };
    const fresh = store.data;
    const second = { data: old, update(edit: (save: SaveV2) => void) { this.data = fresh; edit(fresh); } };
    const coins = fresh.wallet.coins;
    const other = new ExtrasKeeper(second, () => '2026-12-26');
    other.begin(start);
    effects.forEach((effect) => other.follow(effect, end));
    expect(fresh.wallet.coins).toBe(coins);
    keeper.end();
    expect(effects.flatMap((effect) => keeper.follow(effect, end))).toEqual([]);
  });
});

describe('Nachbesserungen am Album', () => {
  it('eine offene Revanche übersteht Siege außerhalb der Karten', () => {
    const save = defaultSave();
    save.album = withMeeting({ rivals: {} }, 'gerda', true);
    const match = cardMatch(save, 'gerda', 1);
    save.album = withMeeting(save.album, 'gerda', true);
    expect(cardById(save, match?.id ?? '')?.opponent.id).toBe('gerda');
    save.album = withMeeting(save.album, 'gerda', true, 1, true);
    expect(cardById(save, match?.id ?? '')).toBeNull();
  });

  it('Stehauf verlangt fünf Niederlagen in Folge und erst dann den Sieg', () => {
    const medal = medalById('stehauf');
    const after = (results: boolean[]): readonly [number, number] | undefined => medal?.progress({ ...defaultSave(), album: results.reduce((album, won) => withMeeting(album, 'heinz', won), { rivals: {} }) });
    expect(after([true, false, false, false, false, false])).toEqual([0, 5]);
    expect(after([false, false, false, false, false, true])).toEqual([5, 5]);
  });

  it('Bierdeckel zählen Darts aus allen Modi', () => {
    const save = defaultSave();
    save.setStats = { a: { darts: 600, points: 0, stuck: 0, bounces: 12, trebles: 0, doublesAimed: 0, doublesHit: 0, bull: 0, count180: 0, legs: 0, bestLegs: {} } };
    expect(settle(save, '2026-12-26')?.coasters).toEqual(expect.arrayContaining(['fuenfhundert', 'klang']));
    expect(coasterById('fuenftausend')).not.toBeNull();
  });

  it('merkt sich Ehrungen und wirft Unbekanntes weg', () => {
    const row = { kind: 'row', row: { id: 'kneipe', unlock: null, coins: 400 } };
    expect(parseUnseen([{ kind: 'medal', id: 'erste180' }, { kind: 'medal', id: 'x' }, { kind: 'coaster', id: 'theke' }, row, 7])).toEqual([{ kind: 'medal', id: 'erste180' }, { kind: 'coaster', id: 'theke' }, row]);
  });
});
