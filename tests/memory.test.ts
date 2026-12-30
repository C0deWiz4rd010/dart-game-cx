import { describe, expect, it } from 'vitest';
import { albumOf, withMeeting } from '../src/game/album/rivals';
import { emptyRecord, parseAlbum } from '../src/game/album/state';
import { guestsOf, keepSeat } from '../src/game/bar/guests';
import { memoryOf } from '../src/game/bar/memory';
import { bookMatch, openMatches, startCup } from '../src/game/career/career';
import { pubGuests } from '../src/game/career/calls';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { accept } from '../src/game/extras/errands';
import { forgetTalks, memoryText, news, remark, remember, tally } from '../src/ui/texts/memory';

const after = (id: string, ...results: boolean[]) => {
  const save = defaultSave();
  for (const won of results) save.album = withMeeting(albumOf(save), id, won);
  return save;
};

describe('Gäste erinnern sich', () => {
  it('unterscheidet Sieg, Niederlage, Pechsträhne und erstes Treffen', () => {
    expect(memoryOf(defaultSave(), 'heinz')).toBe('first');
    expect(memoryOf(after('heinz', true), 'heinz')).toBe('beaten');
    expect(memoryOf(after('heinz', false), 'heinz')).toBe('won');
    expect(memoryOf(after('heinz', false, false, false), 'heinz')).toBe('slump');
    expect(memoryOf(after('heinz', true), 'mia')).toBe('first');
    const save = after('heinz', true);
    save.album = withMeeting(albumOf(save), 'mia', false);
    expect(memoryOf(save, 'heinz')).toBeNull();
  });

  it('spricht über eine starke Aufnahme mit der richtigen Zahl', () => {
    const save = after('mia', false);
    if (save.album?.last) save.album.last.big = 140;
    expect(memoryOf(save, 'mia')).toBe('big');
    for (const random of [() => 0, () => 0.99]) expect(remember(save, 'mia', random)).toContain('140');
    if (save.album?.last) save.album.last.big = 60;
    expect(memoryOf(save, 'mia')).toBe('won');
  });

  it('zählt Niederlagen in Folge richtig', () => {
    const five = after('selma', false, false, false, false, false);
    expect(remember(five, 'selma', () => 0)).toContain('fünf');
    expect(remember(after('mia', ...Array<boolean>(14).fill(false)), 'mia', () => 0)).toContain('14');
  });

  it('sagt nichts zweimal und kennt, wer schon einen Auftrag hat', () => {
    forgetTalks();
    const save = after('heinz', true);
    expect(news(save, 'heinz', () => 0)).toBe(memoryText.lines.heinz.beaten[0]);
    expect(news(save, 'heinz', () => 0)).toBeNull();
    expect(memoryText.lines.heinz.beaten).not.toContain(remark(save, 'heinz', () => 0));
    expect(news(save, 'mia', () => 0)).toBe(memoryText.lines.mia.first[0]);
    // Ein weiteres Match macht aus Mia keine Fremde.
    save.album = withMeeting(albumOf(save), 'heinz', false);
    expect(news(save, 'mia', () => 0)).toBeNull();
    expect(news(save, 'heinz', () => 0)).toBe(memoryText.lines.heinz.won[0]);
    save.errands = { open: [], done: { bruno: 1 } };
    expect(memoryOf(save, 'bruno')).toBeNull();
    save.errands = accept(save, 'rex');
    expect(memoryOf(save, 'rex')).toBeNull();
  });

  it('feiert den Pokal in der ganzen Kneipe, bis das nächste Match kommt', () => {
    let save = defaultSave();
    save.career = startCup({ ...save.career, tier: 'stadt', beaten: { heinz: 1, mia: 1, kalle: 1, bruno: 1, selma: 1 } });
    for (let i = 0; i < 3; i += 1) save = bookMatch(save, openMatches(save.career)[0], [2, 0], '2026-12-26').save;
    expect(memoryOf(save, 'heinz')).toBe('cup');
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.album?.last).toEqual(save.album?.last);
    save.album = withMeeting(albumOf(save), 'mia', true);
    expect(memoryOf(save, 'mia')).toBe('beaten');
  });

  it('hat für jeden in der Bar zu jedem Anlass etwas zu sagen', () => {
    for (const [id, set] of Object.entries(memoryText.lines)) for (const [memory, list] of Object.entries(set)) {
      expect(list.length, `${id} ${memory}`).toBeGreaterThanOrEqual(2);
      for (const text of list) {
        expect(text.length, text).toBeLessThanOrEqual(90);
        expect(text.includes('{n}'), text).toBe(memory === 'big');
        if (text.includes('{v}')) expect(memory).toBe('slump');
        expect(/drei|dritte/i.test(text), text).toBe(false);
      }
    }
    // Turniergäste nehmen ihre Sätze aus dem Match, wer sich an nichts erinnert, grüßt.
    expect(remember(after('paul', true), 'paul', () => 0)).toBeTruthy();
    expect(remark(after('mia', true, true), 'heinz', () => 0)).toBeTruthy();
  });

  it('nennt die Bilanz erst nach dem ersten Ergebnis', () => {
    expect(tally(defaultSave(), 'heinz')).toBe('');
    expect(tally(after('heinz', true, true, true, false), 'heinz')).toBe('3 zu 1 für dich');
    expect(tally(after('heinz', false), 'heinz')).toBe('0 zu 1, du liegst hinten');
    expect(tally(after('heinz', false, true), 'heinz')).toBe('1 zu 1, ausgeglichen');
  });

  it('holt den letzten Gegner in die Kneipe', () => {
    for (let day = 0; day < 10; day += 1) for (const last of ['heinz', 'mia', 'bruno', 'selma', 'rex']) expect(guestsOf(day, 'heinz', last).slice(0, 2)).toContain(last);
    const save = after('rex', true);
    expect(pubGuests(save)).toContain('rex');
  });

  it('lässt den letzten Gegner auf seinem Platz', () => {
    expect(keepSeat(['mia', 'heinz', 'bruno'], ['heinz', 'mia', 'rex'], 'heinz')).toEqual(['heinz', 'mia', 'bruno']);
    expect(keepSeat(['mia', 'heinz'], [], 'heinz')).toEqual(['mia', 'heinz']);
    expect(keepSeat(['mia', 'heinz'], ['selma', 'rex', 'bruno'], 'bruno')).toEqual(['mia', 'heinz']);
  });

  it('liest kaputte Einträge nicht', () => {
    for (const last of [null, 5, { id: 3, won: true }, { id: 'mia' }]) expect(parseAlbum({ rivals: {}, last })).toEqual({ rivals: {} });
    expect(parseAlbum({ rivals: { mia: emptyRecord() }, last: { id: 'mia', won: true, big: 999 } }).last).toEqual({ id: 'mia', won: true, big: 180 });
  });
});
