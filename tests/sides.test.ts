import { describe, expect, it } from 'vitest';
import { PINS, ownedDecor, withPins } from '../src/game/bar/decor';
import { SCENE_SITES } from '../src/game/bar/sites';
import { bookById, bookSide, isAvailable, matchById, nextMatch, UNLOCKS, venueOf } from '../src/game/career/career';
import { callOf, sideStep } from '../src/game/career/calls';
import { ERRANDS } from '../src/game/extras/errands';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { isAsk, sceneIn, type Say, type Who } from '../src/game/tale/script';
import { SIDE_COINS, SIDE_IDS, SIDES, isSideDone, isSideOpen, sideAt, sideMatch, sideNow, sidesDone, type SideId } from '../src/game/tale/sides';
import { sidesDe } from '../src/ui/texts/sides.de';
import { taleDe } from '../src/ui/texts/tale.de';
import { scenes } from '../src/ui/texts/tale/stammgaeste.de';

const DAY = '2026-12-28';
const known = (): SaveV2 => {
  const save = defaultSave();
  save.tutorialVersion = 2;
  save.career.tier = 'stadt';
  save.career.beaten = Object.fromEntries(SIDE_IDS.map((id) => [id, 1]));
  return save;
};
const helped = (save: SaveV2, id: SideId): SaveV2 => {
  const errands = save.errands ?? { open: [], done: {} };
  return { ...save, errands: { ...errands, done: { ...errands.done, [id]: (errands.done[id] ?? 0) + 1 } } };
};
const survives = (save: SaveV2): void => expect(parseSave(JSON.parse(JSON.stringify(save)))?.career.sides).toEqual(save.career.sides);

/** Bis zum Ende, vor dem Sieg geht das Match einmal verloren. */
const tell = (start: SaveV2, id: SideId): SaveV2 => {
  let save = start;
  for (const step of SIDES[id]) {
    expect(sideNow(save, id)).toBe(step);
    if (step.kind === 'errand') save = helped(save, id);
    else if (step.kind === 'scene') save = bookSide(save, id, step.id)?.save ?? save;
    else for (const legs of [[0, 1], [1, 0]] as const) {
      const match = sideMatch(save.career, id);
      expect(matchById(save.career, match?.id ?? '')).toEqual(match);
      expect(venueOf(match)).toBe(step.site);
      const booking = bookById(save, match?.id ?? '', [...legs], DAY);
      expect(booking?.won).toBe(legs[0] > legs[1]);
      // Dasselbe Match zahlt kein zweites Mal.
      if (booking) expect(bookById(booking.save, match?.id ?? '', [...legs], DAY)).toBeNull();
      if (booking && match) {
        const again = nextMatch(booking.save.career, match);
        if (legs[0] > legs[1]) expect(again).toBeNull();
        else expect(again?.opponent.strength).toBeLessThan(match.opponent.strength);
        save = booking.save;
      }
    }
    survives(save);
  }
  return save;
};

describe('Drehbuch der Stammgäste', () => {
  it('hat zu jedem Schritt ein Ziel und zu jeder Szene ein Drehbuch, nicht mehr', () => {
    const steps = SIDE_IDS.flatMap((id) => SIDES[id]);
    expect(Object.keys(scenes).sort()).toEqual(steps.filter(({ kind }) => kind === 'scene').map(({ id }) => id).sort());
    for (const { kind, id } of steps) if (kind !== 'errand') expect(taleDe.goals[id], id).toBeTruthy();
    for (const id of SIDE_IDS) {
      expect(SIDES[id].map(({ kind }) => kind)).toEqual(['scene', 'errand', 'scene', 'match', 'scene']);
      expect(ERRANDS.some(({ from }) => from === id), id).toBe(true);
      expect([...sidesDe.list[id], ...sidesDe.keepsakes[id]].every(Boolean)).toBe(true);
    }
  });

  it('lässt nur sprechen, wer da ist, in Sätzen, die in die Blase passen', () => {
    for (const id of Object.keys(scenes)) {
      const scene = sceneIn(scenes, id, { flags: new Set() });
      if (!scene) throw new Error(id);
      expect(SCENE_SITES[scene.site], id).toBeTruthy();
      const present = new Set<Who>(['self', ...scene.cast.map(({ who }) => who)]);
      const says = scene.beats(new Set()).flatMap((beat): readonly Say[] => (isAsk(beat) ? beat.ask.flatMap(({ then }) => then ?? []) : [beat]));
      for (const { who, to, text, react } of says) {
        for (const person of [who, to, ...(Object.keys(react ?? {}) as Who[])]) if (person) expect(present, `${id}: ${text}`).toContain(person);
        expect(text.length, text).toBeLessThanOrEqual(150);
        expect(to === undefined || to !== who, text).toBe(true);
      }
    }
  });
});

describe('Ablauf bei den Stammgästen', () => {
  it('erzählt jede Geschichte bis zum Ende und hängt das Andenken auf', () => {
    let save = known();
    for (const id of SIDE_IDS) save = tell(save, id);
    expect(sidesDone(save.career)).toEqual([...SIDE_IDS]);
    expect(save.wallet.unlocked).toEqual(expect.arrayContaining(['deko:pinnwand', ...SIDE_IDS.map((id) => `geste:${id}`)]));
    expect(new Set(save.wallet.unlocked).size).toBe(save.wallet.unlocked.length);
    const board = withPins(ownedDecor(save.wallet.unlocked), sidesDone(save.career)).find(({ id }) => id === 'pinnwand');
    expect(board?.parts).toEqual(['pinnwand', ...Object.values(PINS).map((id) => `pin-${id}`)]);
    for (const id of SIDE_IDS) expect(sideNow(save, id)).toBeNull();
  });

  it('gibt Münzen, wenn der Jubel schon gekauft ist', () => {
    const last = (unlocked: string[]) => {
      const save = known();
      save.wallet.unlocked = unlocked;
      save.career.sides = { mia: { step: 4 } };
      return bookSide(save, 'mia', 'mia3')?.end;
    };
    expect(last([])).toEqual({ coins: SIDE_COINS.done, gifts: ['deko:pinnwand', 'geste:mia'] });
    expect(last(['geste:mia', 'deko:pinnwand'])).toEqual({ coins: SIDE_COINS.done + SIDE_COINS.instead, gifts: [] });
  });

  it('beginnt erst, wenn man sich kennt, und zählt nur neue Gefallen', () => {
    const fresh = defaultSave();
    for (const id of SIDE_IDS) expect(isSideOpen(fresh.career, id), id).toBe(false);
    let save = helped(helped(known(), 'heinz'), 'heinz');
    save = bookSide(save, 'heinz', 'heinz1')?.save ?? save;
    expect(sideNow(save, 'heinz')?.kind).toBe('errand');
    expect(sideNow(helped(save, 'mia'), 'heinz')?.kind).toBe('errand');
    expect(sideAt(helped(save, 'heinz'), 'heinz')).toBe(2);
    expect(bookSide(save, 'heinz', 'heinz2')).toBeNull();
    expect(bookSide(save, 'heinz', 'heinz1')).toBeNull();
  });

  it('winkt am richtigen Ort und nur bei einem auf einmal', () => {
    const save = known();
    expect(callOf(save, 'kneipe', 'mia')?.side).toBe('mia1');
    expect(callOf(save, 'spielhalle', 'lotte')?.side).toBe('lotte1');
    expect(sideStep(save, 'kneipe', 'lotte')).toBeNull();
    const begun = helped(bookSide(save, 'bruno', 'bruno1')?.save ?? save, 'bruno');
    expect(callOf(begun, 'kneipe', 'bruno')?.side).toBe('bruno2');
    expect(callOf(begun, 'kneipe', 'mia')?.side).toBeUndefined();
    // Auf der Karte steht es trotzdem.
    expect(sideStep(begun, 'kneipe', 'mia')).toBe('mia1');
    expect(isSideDone(begun.career, 'bruno')).toBe(false);
  });

  it('die Pinnwand lässt sich nicht kaufen', () => {
    const board = UNLOCKS.find(({ id }) => id === 'deko:pinnwand');
    expect(board && isAvailable(known().career, board)).toBe(false);
    expect(board && isAvailable(tell(known(), 'mia').career, board)).toBe(true);
  });

  it('übersteht kaputte Spielstände', () => {
    const read = (sides: unknown) => parseSave({ ...JSON.parse(JSON.stringify(defaultSave())), career: { ...defaultSave().career, sides } })?.career.sides;
    expect(read('nichts')).toBeUndefined();
    expect(read({ heinz: { step: 99, lost: -3 }, fremd: { step: 2 }, mia: 4, rex: { step: 0 } })).toEqual({ heinz: { step: 5 } });
  });
});
