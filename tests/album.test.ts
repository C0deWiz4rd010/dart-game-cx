import { describe, expect, it } from 'vitest';
import { STAGES, CARD_IDS, albumOf, cardById, cardMatch, cardNews, cardOpponent, isStageOpen, knowledge, knownRivals, quirksOf, recordOf, rimOf, rivalShare, withMeeting, withVisit } from '../src/game/album/rivals';
import { RARITIES, isCollected, rarityOf, setShare, throwersOf } from '../src/game/album/sets';
import { emptyRecord, parseAlbum } from '../src/game/album/state';
import { COINS, UNLOCKS, bookById, matchOf } from '../src/game/career/career';
import { DART_SETS } from '../src/game/darts/catalogue';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { GUEST_RIVALS, RIVALS, TOUR_RIVALS } from '../src/game/ai/roster';
import { nerveLevel } from '../src/game/ai/nerves';
import { FIGURES, type FigureId } from '../src/game/characters/figures';
import { parseChoice } from '../src/game/save/setupChoice';
import { de } from '../src/ui/strings.de';
import { albumDe } from '../src/ui/texts/album.de';

const DAY = '2026-12-26';
const saveWith = (id: string, more: Partial<ReturnType<typeof emptyRecord>>): SaveV2 => ({ ...defaultSave(), album: { rivals: { [id]: { ...emptyRecord(), ...more } } } });

describe('Album der Gegner', () => {
  it('hat zwanzig Karten mit Geschichte, Eigenheiten und bekanntem Dart-Set', () => {
    expect(CARD_IDS).toHaveLength(20);
    for (const id of CARD_IDS) {
      expect(albumDe.stories[id]?.length, id).toBeGreaterThan(80);
      expect(quirksOf(id).length, id).toBeGreaterThan(0);
      expect(DART_SETS.some((set) => set.id === cardOpponent(id).dart), id).toBe(true);
    }
    expect(quirksOf('bruno')).toContain('doppelangst');
    expect(quirksOf('rex')).toContain('abgebrueht');
  });

  it('lässt Wissen und Rand mit den Siegen wachsen', () => {
    expect([0, 1, 2, 3].map((won) => knowledge({ ...emptyRecord(), met: won + (won === 0 ? 0 : 1), won }))).toEqual([0, 2, 2, 3]);
    expect(knowledge({ ...emptyRecord(), met: 1 })).toBe(1);
    expect(rimOf({ ...emptyRecord(), stages: [2, 1, 0] })).toBe(2);
  });

  it('übernimmt die Siege alter Spielstände', () => {
    const save = defaultSave();
    save.career.beaten = { heinz: 2 };
    save.career.met = { heinz: 3, mia: 1 };
    save.career.league = { heinz: 1 };
    expect(recordOf(save, 'heinz')).toMatchObject({ met: 4, won: 3, lost: 1, stages: [3, 0, 0] });
    expect(knowledge(recordOf(save, 'mia'))).toBe(1);
    expect(knowledge(recordOf(save, 'rex'))).toBe(0);
  });

  it('frei fordern kann man die Stammgäste und jeden Gast, den man schon getroffen hat', () => {
    expect(knownRivals(defaultSave()).map(({ id }) => id)).toEqual(RIVALS.map(({ id }) => id));
    expect(knownRivals(saveWith('uwe', { met: 1 })).map(({ id }) => id)).toEqual(['heinz', 'mia', 'kalle', 'uwe', 'bruno', 'selma', 'rex']);
    // Wer frei gewählt wurde, steht nach dem Neuladen noch da und tritt mit eigener Figur an.
    expect(parseChoice({ opponent: 'uwe' }).opponent).toBe('uwe');
    for (const { id } of [...GUEST_RIVALS, ...TOUR_RIVALS]) {
      expect(FIGURES[id as FigureId].id).toBe(id);
      expect(de.rivals[id].title.length, id).toBeLessThan(40);
      expect(nerveLevel(id)).toBeGreaterThan(0);
    }
  });

  it('merkt sich Bilanz und Bestmarken, unbekannte Kennungen nicht', () => {
    let album = withMeeting({ rivals: {} }, 'mia', false);
    album = withMeeting(album, 'mia', null);
    album = withVisit(withVisit(album, 'mia', 60, 'high'), 'mia', 45, 'high');
    expect(album.rivals.mia).toMatchObject({ met: 2, won: 0, lost: 1, high: 60 });
    expect(withVisit(album, 'mia', 60, 'high')).toBe(album);
    expect(withMeeting(album, 'niemand', true)).toBe(album);
    expect(cardNews('mia', emptyRecord(), album.rivals.mia)).toEqual({ id: 'mia', fresh: true, rim: 0 });
  });

  it('öffnet jede Stufe erst nach dem Sieg auf der davor', () => {
    expect(STAGES.map((stage) => isStageOpen(emptyRecord(), stage))).toEqual([false, false, false]);
    expect(STAGES.map((stage) => isStageOpen({ ...emptyRecord(), met: 1 }, stage))).toEqual([true, false, false]);
    expect(STAGES.map((stage) => isStageOpen({ ...emptyRecord(), met: 2, stages: [1, 0, 0] }, stage))).toEqual([true, true, false]);
    expect(cardMatch(defaultSave(), 'heinz', 1)).toBeNull();
    expect(STAGES.map((stage) => cardOpponent('heinz', stage).strength)).toEqual([28, 36, 44]);
  });

  it('zahlt einen Sieg von der Karte genau einmal und lässt die Karriere in Ruhe', () => {
    const save = saveWith('heinz', { met: 1 });
    const match = cardMatch(save, 'heinz', 1)!;
    expect(matchOf(save, match.id)).toMatchObject({ kind: 'card', stage: 1 });
    const first = bookById(save, match.id, [2, 0], DAY)!;
    expect(first.coins).toBe(2 * (COINS.winBase + 28));
    expect(first.save.career.beaten).toEqual({});
    expect(rimOf(recordOf(first.save, 'heinz'))).toBe(1);
    expect(bookById(first.save, match.id, [2, 0], DAY)).toBeNull();
    const again = cardMatch(first.save, 'heinz', 1)!;
    expect(bookById(first.save, again.id, [2, 1], DAY)!.coins).toBe(COINS.winBase + 28);
    const lost = bookById(first.save, again.id, [0, 2], DAY)!;
    expect(lost.coins).toBe(COINS.loss);
    // Nach einer Niederlage bleibt die Karte offen.
    expect(cardById(lost.save, again.id)).not.toBeNull();
  });

  it('zählt Karriere und Liga mit', () => {
    const save = defaultSave();
    const ladder = bookById(save, 'ladder:heinz:0', [1, 0], DAY)!;
    expect(recordOf(ladder.save, 'heinz')).toMatchObject({ met: 1, won: 1 });
    const league = bookById(ladder.save, 'liga:heinz:0', [1, 0], DAY)!;
    expect(recordOf(league.save, 'heinz')).toMatchObject({ met: 2, won: 2 });
  });

  it('übersteht Speichern und kaputte Einträge', () => {
    const save = saveWith('kalle', { met: 3, won: 2, high: 100, stages: [2, 0, 0] });
    expect(parseSave(JSON.parse(JSON.stringify(save)))!.album).toEqual(save.album);
    expect(parseAlbum({ rivals: { mia: { met: 'x', high: 999, stages: 4 } } }).rivals.mia).toEqual({ ...emptyRecord(), high: 180 });
    expect(albumOf({ ...defaultSave(), album: parseAlbum(null) })).toEqual({ rivals: {} });
  });

  it('erreicht erst mit allem 100 Prozent', () => {
    const full = { ...defaultSave(), album: { rivals: Object.fromEntries(CARD_IDS.map((id) => [id, { ...emptyRecord(), met: 5, won: 5, stages: [3, 1, 1] as [number, number, number] }])) } };
    expect(rivalShare(full)).toBe(1);
    expect(rivalShare(defaultSave())).toBe(0);
  });
});

describe('Album der Pfeile', () => {
  it('gibt jedem Set eine Seltenheit, die nur von der Herkunft kommt', () => {
    expect(new Set(DART_SETS.map(({ id }) => rarityOf(id)))).toEqual(new Set(RARITIES));
    expect(rarityOf('stammgast')).toBe('gewoehnlich');
    expect(rarityOf('laserlicht')).toBe('legendaer');
  });

  it('zählt freie Sets von Anfang an und kennt die Werfer', () => {
    const save = defaultSave();
    expect(isCollected(save, 'stammgast')).toBe(true);
    expect(setShare(save)).toBeLessThan(0.5);
    save.wallet.unlocked = UNLOCKS.map(({ id }) => id);
    expect(setShare(save)).toBe(1);
    expect(throwersOf('ankerwache')).toContain('heinz');
  });
});
