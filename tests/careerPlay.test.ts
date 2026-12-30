import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RIVALS } from '../src/game/ai/roster';
import { bookById, bookRecord, buy, careerConfig, forfeit, matchById, nextMatch, openMatches, seatsToday, startCup, UNLOCKS, isAvailable, venueOf, type CareerMatch } from '../src/game/career/career';
import { LEAGUE, leagueConfig, stepOf } from '../src/game/career/league';
import { CUP_GUESTS, opponentAt, opponentOf, tierProgress } from '../src/game/career/ladder';
import { FEAT_COINS, emptied, isDue, record, startRecorder, type Recorder } from '../src/game/career/stats';
import { FIGURES, dressed } from '../src/game/characters/figures';
import { DART_SETS } from '../src/game/darts/catalogue';
import { GameClock } from '../src/game/flow/GameClock';
import type { MatchState } from '../src/game/flow/matchFlow';
import { MatchRunner } from '../src/game/flow/matchRunner';
import { arcadeModeFormat, engineFor, hasHeadStart, humanSeat, x01Format } from '../src/game/flow/matchSetup';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import { aimPoint, fieldById } from '../src/game/rules/board';
import { bestRoute } from '../src/game/rules/checkout';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { careerDe } from '../src/ui/texts/career.de';
import { careerNews, defeatLine } from '../src/ui/hud/careerCard';

const DAY = '2026-12-24';
const LENA = humanSeat('Lena', 'owner');
const id = (save: SaveV2, opponent: string): string => openMatches(save.career).find((m) => m.opponent.id === opponent)!.id;
const book = (save: SaveV2, matchId: string, legs: [number, number]) => bookById(save, matchId, legs, DAY)!;
const beat = (save: SaveV2, ...ids: string[]): SaveV2 => ids.reduce((s, name) => book(s, id(s, name), [2, 0]).save, save);
const city = (): SaveV2 => {
  const save = beat(defaultSave(), 'heinz', 'mia', 'kalle', 'bruno', 'selma');
  return { ...save, career: startCup(save.career) };
};
const hit = (fieldId: string): SettledThrow => {
  const field = fieldById(fieldId);
  return { aim: aimPoint(fieldId), settled: { kind: 'stuck', field, score: field.score, point: aimPoint(fieldId) }, flightMs: 300, breakdown: null };
};

/** Spielt wie das Spiel: Ablauf, Protokoll und Buchung am selben Empfänger. Der Verlierer trifft nur die 1. */
const play = (start: SaveV2, matchId: string, winner: 0 | 1, stopAfter = Infinity, from: MatchState | null = null) => {
  let save = start;
  let saved: MatchState | null = null;
  let bookings = 0;
  let rec: Recorder | null = null;
  let darts = 0;
  const clock = new GameClock();
  const aim = (state: MatchState): string => {
    if (state.seat !== winner) return 'S1';
    const { cfg, rests } = state.mode as X01State;
    return bestRoute(rests[state.seat], (3 - state.visitDarts.length) as 1 | 2 | 3, cfg.out)?.darts[0] ?? 'T20';
  };
  const runner = new MatchRunner(
    { engine: engineFor('x01'), planBotDart: (state) => hit(aim(state)) },
    clock,
    (effect, state) => {
      if (rec) {
        rec = record(rec, effect);
        if (isDue(rec, effect)) {
          save = bookRecord(save, rec).save;
          rec = emptied(rec);
        }
      }
      if (effect.t === 'phase' && effect.phase === 'result') {
        const booking = bookById(save, state.matchId, [state.unitsWon[0], state.unitsWon[1]], DAY);
        bookings += booking ? 1 : 0;
        save = booking?.save ?? save;
      }
    },
    (state) => (saved = state)
  );
  if (from) runner.restore(from);
  else runner.start(careerConfig(matchById(save.career, matchId)!, LENA, 5));
  rec = startRecorder(runner.state!, { day: DAY, goalId: null, assist: 'locker' });
  for (let i = 0, now = 0; i < 20000 && runner.state!.phase !== 'result' && darts < stopAfter; i += 1) {
    const state = runner.state!;
    if (state.phase === 'aiming') {
      runner.send({ t: 'holdStart' });
      runner.send({ t: 'release', settled: hit(aim(state)) });
      darts += 1;
    }
    clock.frame((now += 100));
  }
  return { save, saved: saved as MatchState | null, bookings, state: runner.state! };
};

const lines = (booking: Parameters<typeof careerNews>[0]): string[] => [...defeatLine(booking), ...careerNews(booking).map(({ text }) => text)];

describe('Karriere-Match im Ablauf', () => {
  it('bucht Sieg und Niederlage genau einmal, nach den Zahlen des letzten Legs', () => {
    const save = defaultSave();
    const won = play(save, 'ladder:heinz:0', 0);
    expect(won).toMatchObject({ bookings: 1, saved: null, state: { winner: 0 } });
    expect(won.save.career.beaten).toEqual({ heinz: 1 });
    expect(won.save.stats.legsWon).toBe(1);
    // 10 + Stärke 28, dazu die besonderen Würfe des Durchlaufs
    expect(won.save.wallet.coins).toBe(38 + FEAT_COINS.oneEighty * won.save.stats.count180 + (won.save.stats.highestCheckout >= 100 ? FEAT_COINS.highFinish : 0));
    const lost = play(save, 'ladder:heinz:0', 1);
    expect(lost).toMatchObject({ bookings: 1, state: { winner: 1 } });
    expect(lost.save.career).toMatchObject({ beaten: {}, met: { heinz: 1 }, tier: 'kneipe' });
    expect(lost.save.wallet.coins).toBe(5);
  });

  it('findet nach Neuladen in die Karriere zurück', () => {
    const save = beat(defaultSave(), 'heinz', 'mia', 'kalle');
    const matchId = id(save, 'bruno');
    const before = play(save, matchId, 0, 5);
    expect(before.bookings).toBe(0);
    const snapshot = parseMatch(JSON.parse(JSON.stringify(before.saved)))!;
    const loaded = parseSave(JSON.parse(JSON.stringify(before.save)))!;
    expect(matchById(loaded.career, snapshot.matchId)?.opponent.id).toBe('bruno');
    const after = play(loaded, matchId, 0, Infinity, snapshot);
    expect(after.bookings).toBe(1);
    expect(after.save.career.beaten.bruno).toBe(1);
  });

  it('zahlt einen Sieg und eine Turnierrunde nicht zweimal, freie Spiele gar nicht', () => {
    const { save } = book(defaultSave(), 'ladder:mia:0', [1, 0]);
    expect(bookById(save, 'ladder:mia:0', [1, 0], DAY)).toBeNull();
    const cup = city();
    const round = openMatches(cup.career)[0].id;
    const played = book(cup, round, [2, 1]).save;
    expect(bookById(played, round, [2, 1], DAY)).toBeNull();
    expect(bookById(defaultSave(), 'k3j9x', [1, 0], DAY)).toBeNull();
  });

  it('verworfenes Turniermatch zählt als Niederlage, bringt keine Münzen und lässt sich nicht wiederholen', () => {
    const save = city();
    const round = openMatches(save.career)[0];
    const [rival] = [round.opponent.id];
    for (const own of [0, 1, 2]) {
      const after = forfeit(save, round.id, own)!.save;
      expect(after.career.cup).toMatchObject({ status: 'lost' });
      expect(after.career.met[rival]).toBe((save.career.met[rival] ?? 0) + 1);
      expect(after.career.beaten).toEqual(save.career.beaten);
      expect(after.wallet).toEqual(save.wallet);
      expect(matchById(after.career, round.id)).toBeNull();
      expect(forfeit(after, round.id, own)).toBeNull();
    }
    expect(forfeit(save, 'ladder:heinz:1', 0)).toBeNull();
    expect(forfeit(save, 'k3j9x', 0)).toBeNull();
  });

  it('führt weiter zur Revanche oder zur nächsten Runde', () => {
    const start = defaultSave();
    const first = matchById(start.career, 'ladder:kalle:0')!;
    expect(nextMatch(book(start, first.id, [1, 0]).save.career, first)).toMatchObject({ id: 'ladder:kalle:1', opponent: { growth: 4 } });
    expect(nextMatch(book(start, first.id, [0, 1]).save.career, first)?.id).toBe('ladder:kalle:0');
    let save = city();
    for (const round of [1, 2]) {
      const match = openMatches(save.career)[0];
      save = book(save, match.id, [2, 0]).save;
      expect(nextMatch(save.career, match)?.id).toMatch(new RegExp(`:${round}$`));
    }
    const final = openMatches(save.career)[0];
    expect(nextMatch(book(save, final.id, [2, 0]).save.career, final)).toBeNull();
    expect(nextMatch(book(save, final.id, [1, 2]).save.career, final)).toBeNull();
  });
});

describe('Ergebniskarte', () => {
  it('nennt Aufstieg, Sets und Pokal', () => {
    const save = beat(defaultSave(), 'heinz', 'mia');
    expect(lines(book(save, id(save, 'kalle'), [1, 0]))).toEqual([
      `Aufstieg: Verein. ${careerDe.tierHint.verein}`, 'Neues Dart-Set: Mitternacht'
    ]);
    expect(lines(book(save, id(save, 'kalle'), [0, 1]))).toEqual(['Diesmal nicht. Du behältst alles, was du hast.']);
    let cup = city();
    const lost = lines(book(cup, openMatches(cup.career)[0].id, [0, 2]));
    expect(lost[0]).toMatch(/^Ausgeschieden\. Den Pokal holt (?!undefined)\S/);
    for (let i = 0; i < 2; i += 1) cup = book(cup, openMatches(cup.career)[0].id, [2, 0]).save;
    expect(lines(book(cup, openMatches(cup.career)[0].id, [2, 0]))).toEqual(['Du bist Stadtmeister!', 'Neues Dart-Set: Thronfolger']);
    expect(lines(null)).toEqual([]);
  });
});

describe('Weiterspielen nach einer Änderung', () => {
  it('nimmt die Stärke, die auch angezeigt und bezahlt wird', () => {
    const save = city();
    const [match] = openMatches(save.career);
    const seats = careerConfig(match, humanSeat('Du', 'owner'), 1).seats;
    const old = seats.map((seat) => (seat.kind === 'bot' ? { ...seat, strengthOffset: 40 } : seat));
    expect(seatsToday(save, { matchId: match.id, seats: old })).toEqual(seats);
    const free = { matchId: '', seats: old };
    expect(seatsToday(save, free)).toBe(old);
    const lotte = LEAGUE.find(({ id }) => id === 'lotte')!;
    const [me, bot] = leagueConfig(save.career, lotte, humanSeat('Du', 'owner'), 1).seats;
    expect(stepOf('liga:lotte:3')).toBe(lotte);
    expect(bot.strengthOffset).toBe(lotte.offset);
    expect(me.strengthOffset).toBe(0);
  });

  it('zählt in „Leiter und Rutsche“ nur Bestwerte ohne Starthilfe', () => {
    const format = arcadeModeFormat('ladder');
    expect([hasHeadStart({ format, starter: 0 }, 0), hasHeadStart({ format, starter: 1 }, 0)]).toEqual([false, true]);
  });
});

describe('Gegner im Bild', () => {
  it('jeder Auftritt hat Figur, vollständige Farben, Dart-Set und Porträt', () => {
    for (const who of [...RIVALS.map((r) => r.id), ...CUP_GUESTS]) {
      for (const times of [0, 1, 2]) {
        const opponent = opponentAt(who, times);
        const spec = dressed(opponent)!;
        const base = FIGURES[opponent.baseId as keyof typeof FIGURES].palette;
        expect(spec.palette, who).toEqual({ ...base, ...opponent.palette });
        for (const slot of Object.keys(opponent.palette)) expect(base, `${who} ${slot}`).toHaveProperty(slot);
        expect(DART_SETS.some((set) => set.id === opponent.dart), who).toBe(true);
        expect(readFileSync(`public/assets/portraits/${opponent.portrait}.webp`).length, opponent.portrait).toBeGreaterThan(1000);
      }
    }
    expect(dressed({ baseId: 'niemand', palette: {} })).toBeNull();
  });

  it('zählt den Fortschritt einer Stufe', () => {
    const save = beat(defaultSave(), 'heinz', 'heinz', 'mia');
    expect(tierProgress(save.career, 'kneipe')).toEqual({ beaten: 2, all: 3 });
  });
});

describe('Laden', () => {
  it('jedes gesperrte Dart-Set ist nach einem Pokal geschenkt oder zu kaufen', () => {
    let save = city();
    while (openMatches(save.career)[0].kind === 'cup') save = book(save, openMatches(save.career)[0].id, [2, 0]).save;
    save = book({ ...save, career: { ...save.career, league: { automat1: 1 } } }, openMatches(save.career)[0].id, [2, 0]).save;
    save = { ...save, wallet: { ...save.wallet, coins: UNLOCKS.reduce((sum, { id, price }) => sum + (id.startsWith('set:') ? price : 0), 0) } };
    // Das Kronjuwel gibt es nur für die Krone, „Letzte Runde“ nur für die Geschichte.
    for (const unlock of UNLOCKS.filter((u) => u.id.startsWith('set:') && u.id !== 'set:kronjuwel' && u.id !== 'set:letzterunde')) {
      expect(isAvailable(save.career, unlock), unlock.id).toBe(true);
      if (unlock.price > 0) save = { ...save, wallet: buy(save, unlock.id)! };
      expect(save.wallet.unlocked).toContain(unlock.id);
    }
    expect(save.wallet.coins).toBe(0);
  });
});

describe('Spielort', () => {
  const at = (id: string, kind: CareerMatch['kind']): string =>
    venueOf({ id: 'x', kind, opponent: { ...opponentOf(defaultSave().career, id) }, format: x01Format(301, 'single') });

  it('Turnier und Matches gegen den Stadtmeister sind in der Halle, der Rest in der Kneipe', () => {
    expect(venueOf(null)).toBe('kneipe');
    expect([at('heinz', 'ladder'), at('selma', 'ladder')]).toEqual(['kneipe', 'kneipe']);
    expect([at('rex', 'ladder'), at('heinz', 'cup')]).toEqual(['halle', 'halle']);
  });
});
