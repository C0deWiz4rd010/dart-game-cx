import { describe, expect, it } from 'vitest';
import { createCrown, createCup, nextPlayerMatch, resolveRound } from '../src/game/career/cup';
import { clippings, cupIssue, hasPressWall, isUnread, parsePress, photosOf, pressOf, taleIssue, withIssue, type Issue, type PressState } from '../src/game/career/press';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { copyOf, spoken } from '../src/ui/paper/press';
import { paperDe } from '../src/ui/texts/paper.de';

const played = (kind: 'stadt' | 'krone', wins: number): SaveV2 => {
  const save = defaultSave();
  let cup = (kind === 'krone' ? createCrown : createCup)(7);
  for (let i = 0; nextPlayerMatch(cup); i += 1) cup = resolveRound(cup, i < wins ? [2, 1] : [0, 2], () => 50);
  save.career.cup = cup;
  return save;
};
const issue = (kind: Issue['kind'], won: boolean): Omit<Issue, 'no'> => ({ day: '2026-12-28', kind, won, foe: 'rex', legs: won ? [2, 1] : [1, 2], ...(!won && { champ: 'kron' }), avg: 50.5, big: 140 });

describe('Der Kneipenbote', () => {
  it('erscheint erst, wenn das Turnier vorbei ist', () => {
    const save = defaultSave();
    expect(cupIssue(save, '2026-12-28', {})).toBeNull();
    save.career.cup = createCup(7);
    expect(cupIssue(save, '2026-12-28', {})).toBeNull();
    const won = cupIssue(played('stadt', 3), '2026-12-28', { avg: 44.4, big: 100 });
    expect(won).toMatchObject({ kind: 'stadt', won: true, round: 2, legs: [2, 1], avg: 44.4, big: 100 });
    expect(won?.path).toHaveLength(3);
    expect(won?.champ).toBeUndefined();
    const lost = cupIssue(played('krone', 1), '2026-12-28', {});
    expect(lost).toMatchObject({ kind: 'krone', won: false, round: 1, legs: [0, 2] });
    expect(lost?.champ).toBeTruthy();
    expect(lost?.path).toHaveLength(2);
  });

  it('behält den ersten Triumph jeder Art, auch nach vielen Ausgaben', () => {
    let press: PressState = { issues: [], read: 0 };
    press = withIssue(press, issue('stadt', true));
    for (let i = 0; i < 40; i += 1) press = withIssue(press, issue('stadt', i % 2 === 0));
    expect(press.issues).toHaveLength(24);
    expect(press.issues[0].no).toBe(1);
    expect(press.issues[23].no).toBe(41);
    expect(isUnread({ press })).toBe(true);
    expect(isUnread({ press: { ...press, read: 41 } })).toBe(false);
  });

  it('das Ende der Geschichte steht genau einmal darin', () => {
    const save = defaultSave();
    expect(taleIssue(save, '2026-12-28')).toBeNull();
    save.career.tale = { done: ['krone'], step: 0, flags: [] } as never;
    const story = taleIssue(save, '2026-12-28');
    expect(story).toMatchObject({ kind: 'pfeil', won: true });
    save.press = withIssue(pressOf(save), story as Omit<Issue, 'no'>);
    expect(taleIssue(save, '2026-12-29')).toBeNull();
  });

  it('an der Wand hängen die größten Erfolge, höchstens zwei Seiten und drei Fotos', () => {
    const save = defaultSave();
    expect(hasPressWall(save)).toBe(false);
    let press = pressOf(save);
    for (const [kind, won] of [['stadt', false], ['stadt', true], ['liga', true], ['krone', false], ['krone', true]] as const) press = withIssue(press, issue(kind, won));
    expect(clippings(press).map(({ kind, won }) => [kind, won])).toEqual([['krone', true], ['stadt', true]]);
    expect(clippings(withIssue({ issues: [], read: 0 }, issue('stadt', false)))).toHaveLength(1);
    Object.assign(save.stats, { count180: 1, highestCheckout: 120 });
    Object.assign(save.career, { cupsWon: 1, crownsWon: 1 });
    expect(photosOf(save)).toEqual(['krone', 'pokal', 'max']);
    expect(hasPressWall(save)).toBe(true);
  });

  it('übersteht Speichern und kaputte Angaben', () => {
    const press = withIssue(withIssue({ issues: [], read: 1 }, issue('stadt', false)), { ...issue('krone', true), round: 3, path: [['willi', 2, 0], ['kron', 3, 2]] });
    expect(parsePress(JSON.parse(JSON.stringify(press)))).toEqual(press);
    expect((parseSave({ ...JSON.parse(JSON.stringify(defaultSave())), press }) as SaveV2).press).toEqual(press);
    expect(parsePress({ issues: [{ no: 1, kind: 'x' }, { no: 2, kind: 'stadt', day: 'gestern' }, null, 5], read: 'x' })).toEqual({ issues: [], read: 0 });
    expect(parsePress('nichts')).toEqual({ issues: [], read: 0 });
  });

  it('liest sich jedes Mal gleich und füllt jede Lücke im Text', () => {
    const kinds = [['stadt', true], ['stadt', false], ['krone', true], ['krone', false], ['liga', true], ['pfeil', true]] as const;
    const heads = new Set<string>();
    for (const [kind, won] of kinds) {
      for (let no = 1; no <= 30; no += 1) {
        const copy = copyOf({ no, ...issue(kind, won) }, 'Maximiliane');
        expect(copy).toEqual(copyOf({ no, ...issue(kind, won) }, 'Maximiliane'));
        expect(spoken(copy)).not.toMatch(/[{}]|undefined/);
        expect(copy.head.length).toBeLessThanOrEqual(46);
        expect(copy.sub.length).toBeLessThanOrEqual(56);
        // Der Text muss über die Gerüchte passen.
        expect(copy.body.length).toBeLessThanOrEqual(340);
        expect(new Set([...copy.gossip, ...copy.ads]).size).toBe(8);
        heads.add(copy.head);
      }
    }
    expect(heads.size).toBeGreaterThanOrEqual(16);
    for (const text of [...paperDe.gossip, ...paperDe.notices]) expect(text.length, text).toBeLessThanOrEqual(84);
  });
});
