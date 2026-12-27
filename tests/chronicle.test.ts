import { describe, expect, it } from 'vitest';
import { chronicleOf, formOf, parseChronicle, weekCurve, withNote, withTally, type Chronicle, type MatchNote } from '../src/game/career/chronicle';
import { mondayOf } from '../src/game/systems/day';
import { emptyFields } from '../src/game/career/fieldStats';
import { stampOf } from '../src/game/career/stamp';
import type { MatchStory, StoryVisit } from '../src/game/flow/matchStory';
import { defaultSave, parseSave, type LegLog } from '../src/game/save/schema';

const leg = (day: string, darts: number, points: number): LegLog => ({ day, mode: 'x01:501:double', assist: 'normal', opponent: null, offset: 0, darts, points, won: true });
const note = (more: Partial<MatchNote> = {}): MatchNote => ({ day: '2026-12-27', mode: 'x01:501:double', vs: 'heinz', won: true, legs: [1, 0], avg: 40, ...more });
const tally = (stats: Partial<ReturnType<typeof defaultSave>['stats']>, fields = emptyFields()) => ({ stats: { ...defaultSave().stats, ...stats }, fields });
const empty = (): Chronicle => ({ matches: [], weeks: [], marks: [] });

describe('Chronik', () => {
  it('rechnet Wochen ab Montag, auch über Neujahr', () => {
    expect(['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04'].map(mondayOf)).toEqual(['2026-12-21', '2026-12-28', '2026-12-28', '2027-01-04']);
  });

  it('beginnt mit dem, was schon im Protokoll steht', () => {
    const save = { ...defaultSave(), tuningLog: [leg('2026-12-14', 30, 501), leg('2026-12-22', 45, 501), leg('2026-12-24', 45, 501), leg('kaputt', 9, 9)] };
    const chronicle = chronicleOf(save);
    expect(chronicle.weeks).toEqual([['2026-12-14', 30, 501, 0, 0, 0, 0], ['2026-12-21', 90, 1002, 0, 0, 0, 0]]);
    expect(weekCurve(chronicle, 'average', '2026-12-27').map(({ at, value }) => [at, value])).toEqual([[0, 50.1], [1, 33.4]]);
  });

  it('zählt Finish und Doppel getrennt und lässt dünne Wochen aus', () => {
    const fields = { hits: {}, aimed: { D16: 8 }, made: { D16: 2 } };
    let chronicle = withTally(empty(), '2026-12-01', tally({ darts: 40, points: 600, checkoutDarts: 10, checkouts: 3 }, fields));
    chronicle = withTally(chronicle, '2026-12-22', tally({ darts: 12, points: 200, checkoutDarts: 2, checkouts: 1 }));
    expect(weekCurve(chronicle, 'finish', '2026-12-27')).toEqual([{ week: '2026-11-30', at: 0, value: 0.3 }]);
    expect(weekCurve(chronicle, 'double', '2026-12-27')[0].value).toBe(0.25);
    expect(withTally(chronicle, '2026-12-22', tally({}))).toBe(chronicle);
    // Nach einem halben Jahr Pause ist nur noch Neues zu sehen.
    expect(weekCurve(chronicle, 'finish', '2027-07-01')).toEqual([]);
  });

  it('setzt Marken nur für Neues, je Woche und Art eine', () => {
    const save = defaultSave();
    save.chronicle = withNote(save, note());
    expect(save.chronicle.marks).toEqual([]);
    save.rpg = { ...(save.rpg ?? { xp: 0 }), xp: 500 } as typeof save.rpg;
    save.owner.dart.barrelId = 'uhrwerk';
    save.career.cupsWon = 1;
    save.chronicle = withNote(save, note());
    expect(save.chronicle.marks.map(({ kind }) => kind)).toEqual(['level', 'set', 'cup']);
    save.owner.dart.barrelId = 'stammgast';
    save.chronicle = withNote(save, note());
    expect(save.chronicle.marks.filter(({ kind }) => kind === 'set')).toEqual([{ week: '2026-12-21', kind: 'set', value: 'stammgast' }]);
    expect(save.chronicle.matches).toHaveLength(3);
  });

  it('vergleicht die Form nur im selben Format', () => {
    const chronicle = { ...empty(), matches: [...Array.from({ length: 6 }, () => note({ avg: 30 })), note({ mode: 'x01:170:double', avg: 80 }), ...Array.from({ length: 5 }, (_, i) => note({ avg: 40, won: i % 2 === 0 }))] };
    expect(formOf(chronicle)).toEqual({ last: [true, false, true, false, true], shape: { is: 'over', now: 40, usual: 30, mode: 'x01:501:double' } });
    expect(formOf({ ...empty(), matches: chronicle.matches.slice(-9) }).shape).toBeNull();
  });

  it('stempelt das Größte', () => {
    const visit = (more: Partial<StoryVisit>): StoryVisit => ({ seat: 0, no: 1, score: 60, rest: 441, bust: false, darts: [], chances: 0, ...more });
    const story = (...visits: StoryVisit[]): MatchStory => ({ start: 501, seats: 2, legs: [{ visits, winner: 0 }], open: { darts: [], chances: 0 } });
    expect(stampOf({ cupWon: 'stadt', tierUp: null }, story(visit({ score: 180 })), 0, true)).toBe('cup');
    const end = { division: 2, place: 1, up: false, coins: 0, fame: 10 } as const;
    expect(stampOf({ cupWon: null, tierUp: null, season: { day: 6, end } }, null, 0, true)).toBe('league');
    expect(stampOf({ cupWon: null, tierUp: null, season: { day: 6, end: { ...end, place: 4 } } }, null, 0, true)).toBeUndefined();
    expect(stampOf(null, story(visit({ score: 180 })), 0, false)).toBe('max');
    expect(stampOf(null, story(visit({ score: 180, seat: 1 })), 0, false)).toBeUndefined();
    expect(stampOf(null, story(visit({ score: 121, rest: 0 })), 0, true)).toBe('finish');
    expect(stampOf(null, null, 0, true)).toBeUndefined();
  });

  it('übersteht Speichern und Unsinn und bleibt klein', () => {
    let save = defaultSave();
    for (let i = 0; i < 60; i += 1) {
      const day = new Date(Date.UTC(2026, 0, 5 + i * 7)).toISOString().slice(0, 10);
      save.chronicle = withTally(chronicleOf(save), day, tally({ darts: 1200, points: 20000, checkoutDarts: 120, checkouts: 30 }));
      save.owner.dart.barrelId = i % 2 ? 'uhrwerk' : 'stammgast';
      save.chronicle = withNote(save, note({ day, stamp: 'finish', avg: 45.3 }));
    }
    expect([save.chronicle?.matches.length, save.chronicle?.weeks.length, save.chronicle?.marks.length]).toEqual([40, 26, 12]);
    expect(JSON.stringify(save.chronicle).length).toBeLessThan(6500);
    expect(parseChronicle(JSON.parse(JSON.stringify(save.chronicle)))).toEqual(save.chronicle);
    save = parseSave({ ...defaultSave(), chronicle: { matches: [{ day: 'x' }, note({ legs: [1, -1] })], weeks: [['2026-12-21', 1]], marks: 'nein', seen: 4 } })!;
    expect(save.chronicle).toEqual({ matches: [{ ...note(), legs: undefined }].map(({ legs: _, ...rest }) => rest), weeks: [], marks: [] });
  });
});
