import { describe, expect, it } from 'vitest';
import { parseUnseen } from '../src/game/album/award';
import { planBotDart } from '../src/game/ai/botPlanner';
import { PRACTICES, practiceOf, practiceSpread, practised } from '../src/game/ai/practice';
import { RIVALS, rivalById } from '../src/game/ai/roster';
import { bookById, careerConfig, forfeit, isRankedId, matchById, nextUp, openMatches, withDaily } from '../src/game/career/career';
import { PAWN_MATCHES, STAKES, STAKE_COINS, acceptDuel, decline, feudMatch, feudOf, offeredStake, parseFeud, passed, withClose, type Stake } from '../src/game/career/feud';
import { CUP_GUESTS, TOUR, cupOpponentOf, opponentAt } from '../src/game/career/ladder';
import { seasonMatch, startSeason } from '../src/game/career/season';
import { inPawn, ownAvatar } from '../src/game/characters/jersey';
import { createMatch } from '../src/game/flow/matchFlow';
import { engineFor, humanSeat } from '../src/game/flow/matchSetup';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { duelFacts } from '../src/ui/hud/duelCard';
import { boardLine } from '../src/ui/feudLines';
import { feudDe } from '../src/ui/texts/feud.de';

const DAY = '2026-12-27';
const base = (): SaveV2 => {
  const save = defaultSave();
  return { ...save, wallet: { ...save.wallet, coins: 300 }, career: startSeason({ ...save.career, tier: 'stadt', cupsWon: 1, seedCounter: 5 }) };
};
const asked = (id = 'mia'): SaveV2 => {
  const save = base();
  return { ...save, career: { ...save.career, feud: { close: {}, series: {}, ask: id } } };
};
const inDuel = (stake: Stake, id?: string): SaveV2 => {
  const save = asked(id);
  const next = acceptDuel(save.career, save.wallet.coins, stake)!;
  return { ...save, career: next.career, wallet: { ...save.wallet, coins: next.coins } };
};
const evening = (save: SaveV2, won: boolean) => bookById(save, feudMatch(save.career)!.id, won ? [2, 1] : [0, 2], DAY)!;
const waited = (save: SaveV2): SaveV2 => ({ ...save, career: passed(save.career) });

describe('Erzrivale', () => {
  it('fordert nach zwei knappen Ligaspielen heraus, danach erst nach drei', () => {
    let { career } = base();
    career = withClose(career, 'mia', [2, 0]);
    expect(career.feud).toBeUndefined();
    career = withClose(career, 'mia', [2, 1]);
    career = withClose(career, 'bruno', [1, 2]);
    expect(career.feud?.ask).toBeUndefined();
    career = withClose(career, 'mia', [1, 2]);
    expect(career.feud).toMatchObject({ ask: 'mia', close: { bruno: 1 } });
    // Solange jemand fragt, fragt niemand sonst, gemerkt wird es trotzdem.
    career = withClose(career, 'bruno', [2, 1]);
    expect(career.feud).toMatchObject({ ask: 'mia', close: { bruno: 2 } });
    let later = { ...career, feud: { close: { bruno: 1 }, series: { mia: [1, 0] as [number, number] } } };
    later = withClose(later, 'bruno', [2, 1]) as typeof later;
    expect(feudOf(later).ask).toBeUndefined();
    expect(feudOf(withClose(later, 'bruno', [2, 1])).ask).toBe('bruno');
  });

  it('ein einziges Leg ist nie knapp', () => {
    expect(withClose(base().career, 'mia', [1, 0]).feud).toBeUndefined();
  });

  it('kommt aus echten Ligaspielen und steht auf der Ergebniskarte', () => {
    const save = base();
    const match = seasonMatch(save.career)!;
    const close = { ...save, career: { ...save.career, feud: { close: { [match.opponent.id]: 1 }, series: {} } } };
    expect(bookById(close, match.id, [1, 2], DAY)?.asks).toBe(match.opponent.id);
    expect(bookById(save, match.id, [1, 2], DAY)?.asks).toBeUndefined();
  });

  it('Ablehnen kostet nichts', () => {
    const save = asked();
    const career = decline(save.career);
    expect(career).toEqual({ ...save.career, feud: { close: {}, series: {} } });
    expect(feudMatch(career)).toBeNull();
  });

  it('der Vorschlag ist immer bezahlbar', () => {
    for (let seedCounter = 0; seedCounter < 6; seedCounter += 1) expect(offeredStake({ ...asked().career, seedCounter }, STAKE_COINS - 1)).not.toBe('muenzen');
    expect(acceptDuel(asked().career, STAKE_COINS - 1, 'muenzen')).toBeNull();
    expect(acceptDuel(base().career, 500, 'tafel')).toBeNull();
  });

  it('um Münzen legen beide 100 hin, wer gewinnt, nimmt alles', () => {
    let save = inDuel('muenzen');
    expect(save.wallet.coins).toBe(200);
    const first = evening(save, true);
    expect(first.feud).toMatchObject({ evening: 0, won: 1, lost: 0, end: null });
    save = waited(first.save);
    const second = evening(save, true);
    expect(second.feud?.end).toEqual({ won: true, stake: 'muenzen', coins: 200, fame: 3 });
    expect(second.save.wallet.coins - save.wallet.coins).toBe(second.coins);
    expect(second.coins).toBeGreaterThan(200);
    expect(second.save.career.feud).toEqual({ close: {}, series: { mia: [1, 0] } });
    expect(second.save.career.season?.fame).toBe(3);
  });

  it('zwischen zwei Abenden liegt ein anderes Match oder ein neuer Tag, und derselbe Abend zahlt nur einmal', () => {
    const save = inDuel('tafel');
    const { id } = feudMatch(save.career)!;
    const { save: after } = evening(save, false);
    expect(feudMatch(after.career)).toBeNull();
    expect(bookById(after, id, [2, 0], DAY)).toBeNull();
    const league = bookById(after, seasonMatch(after.career)!.id, [2, 0], DAY)!;
    expect(feudMatch(league.save.career)?.id).toBe(id.replace(':0', ':1'));
    const tomorrow = withDaily({ ...after, daily: { ...withDaily(after, DAY).daily! } }, '2026-12-28');
    expect(feudMatch(tomorrow.career)).not.toBeNull();
    expect(feudMatch(withDaily({ ...after, daily: withDaily(after, DAY).daily }, DAY).career)).toBeNull();
    // Die Uhr geht einen Tag nach.
    expect(feudMatch(withDaily({ ...after, daily: withDaily(after, DAY).daily }, '2026-12-26').career)).toBeNull();
  });

  it('steht hinter dem Turnier und vor der Liga, ein Verwerfen kostet den Abend', () => {
    const save = inDuel('tafel');
    expect(nextUp(save.career)?.kind).toBe('feud');
    const { id } = openMatches(save.career)[0];
    expect(isRankedId(id)).toBe(true);
    const lost = forfeit(save, id, 1)!;
    expect(lost.save.career.feud?.duel).toMatchObject({ won: 0, lost: 1, due: false });
    expect(lost.save.wallet).toEqual(save.wallet);
    expect(matchById(lost.save.career, id)).toBeNull();
  });

  it('sagt beim Verwerfen, wenn damit die Serie weg ist', () => {
    expect(feudDe.discard(false).text).toContain('geht danach weiter');
    expect(feudDe.discard(true).text).toContain('ganze Serie');
  });

  it('ein verspieltes Trikot trägt fünf Matches lang die Farbe des anderen', () => {
    const own = ownAvatar(base()).colors.top;
    let won = evening(waited(evening(inDuel('trikot'), true).save), true).save;
    expect(inPawn(won, opponentAt('mia', 0)).palette.shirt).toBe(own);
    expect(inPawn(won, opponentAt('bruno', 0)).palette).toEqual(opponentAt('bruno', 0).palette);
    expect(ownAvatar(won).colors.top).toBe(own);
    const lost = evening(waited(evening(inDuel('trikot', 'heinz'), false).save), false).save;
    expect(ownAvatar(lost).colors.top).toBe('#6d7c4f');
    expect(lost.owner.avatar).toEqual(base().owner.avatar);
    for (let n = 0; n < PAWN_MATCHES; n += 1) {
      expect(won.career.feud?.pawn?.left).toBe(PAWN_MATCHES - n);
      won = waited(won);
    }
    expect(won.career.feud?.pawn).toBeUndefined();
  });

  it('jede Figur hat ihre Sätze, und der Name steht darin', () => {
    for (const id of [...RIVALS.map(({ id: rival }) => rival), ...CUP_GUESTS, ...TOUR]) {
      expect(feudDe.challenge[id], id).toBeTruthy();
      expect(feudDe.theirs[id], id).toContain('{ich}');
      expect(boardLine({ id, mine: false, seed: 1 }, 'Mara').text).toContain('Mara');
      for (let seed = 0; seed < 4; seed += 1) expect(boardLine({ id, mine: true, seed }, 'Mara').text).toContain(cupOpponentOf(base().career, id).name);
    }
  });

  it('übt nur, was bei dieser Figur auch wirkt, und jeden Abend etwas anderes', () => {
    for (const { id, traits } of RIVALS) {
      const three = [0, 1, 2].map((n) => practiceOf(traits, n));
      expect(new Set(three).size, id).toBe(3);
      for (const practice of three) {
        const changed = JSON.stringify(practised(traits, practice)) !== JSON.stringify(traits) || practiceSpread(practice, true) < 1 || practiceSpread(practice, false) < 1;
        expect(changed, `${id} ${practice}`).toBe(true);
      }
    }
    for (const practice of PRACTICES) expect(feudDe.practice[practice].length).toBeGreaterThan(1);
  });

  it('das Geübte wirkt nur in diesem Match und übersteht das Speichern', () => {
    const match = feudMatch(inDuel('tafel', 'heinz').career)!;
    const cfg = careerConfig(match, humanSeat('Mara', 'owner'), 7);
    expect(cfg.seats[1].practice).toBe('punkte');
    expect(careerConfig({ ...match, practice: undefined }, humanSeat('Mara', 'owner'), 7).seats[1]).not.toHaveProperty('practice');
    const state = { ...createMatch(cfg, { engine: engineFor('x01'), planBotDart }), phase: 'aiming' as const, seat: 1 };
    expect(parseMatch(JSON.parse(JSON.stringify(state)))?.seats[1].practice).toBe('punkte');
    expect(parseMatch(JSON.parse(JSON.stringify({ ...state, seats: [state.seats[0], { ...state.seats[1], practice: 'zaubern' }] })))).toBeNull();
    const key = { matchSeed: 7, leg: 1, visit: 0, seat: 1, dart: 0 };
    const off = (practice?: 'punkte'): number => {
      const { aim, settled } = planBotDart({ ...state, seats: [state.seats[0], { ...state.seats[1], practice }] }, key as never);
      return Math.hypot(settled.point.x - aim.x, settled.point.y - aim.y);
    };
    expect(off('punkte')).toBeLessThan(off());
    expect(rivalById('heinz').traits.clutch).toBe(0);
  });

  it('kaputte Stände laden trotzdem', () => {
    const save = inDuel('trikot');
    const again = parseSave(JSON.parse(JSON.stringify(save)))!;
    expect(again.career.feud).toEqual(save.career.feud);
    const count = (n: unknown): number => (typeof n === 'number' ? n : 0);
    expect(parseFeud('x', count)).toBeUndefined();
    expect(parseFeud({ ask: 'niemand', duel: { id: 'mia', stake: 'haus' }, pawn: { id: 'mia', kind: 'trikot', left: 0 }, close: { niemand: 3, mia: 1 } }, count)).toEqual({ close: { mia: 1 }, series: {} });
    expect(parseFeud({ duel: { id: 'mia', stake: STAKES[0], won: 2 } }, count)?.duel).toBeUndefined();
    const honour = { kind: 'feud', id: 'mia', seed: 3, won: true, stake: 'tafel', coins: 0, fame: 3, series: [1, 0] };
    expect(parseUnseen([honour, { ...honour, id: 'niemand' }, { ...honour, stake: 'haus' }])).toEqual([honour]);
  });

  it('die Duellkarte zählt nur Matches gegen diese Figur', () => {
    const save = base();
    const note = (vs: string, won: boolean, avg?: number) => ({ day: DAY, mode: 'x01:301:double', vs, won, ...(avg !== undefined && { avg }) });
    save.chronicle = { matches: [note('mia', true, 40), note('bruno', false, 90), note('mia', false), note('mia', true, 50)], weeks: [], marks: [] };
    save.album = { rivals: { mia: { met: 3, won: 2, lost: 1, high: 0, own: 0, stages: [2, 0, 0] } } };
    expect(duelFacts(save, 'mia')).toEqual({ won: 2, lost: 1, average: 45, last: [true, false, true] });
    expect(duelFacts(save, 'rex')).toEqual({ won: 0, lost: 0, average: null, last: [] });
  });
});
