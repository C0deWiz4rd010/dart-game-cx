import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { SCENE_SITES } from '../src/game/bar/sites';
import { PINS, ownedDecor, taleProps, withKeepsake } from '../src/game/bar/decor';
import { bookById, bookScene, careerConfig, matchById, venueOf } from '../src/game/career/career';
import { callOf } from '../src/game/career/calls';
import { FIGURES, type FigureId } from '../src/game/characters/figures';
import { dartSetById } from '../src/game/darts/catalogue';
import { createMatch, reduce, type FlowDeps, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig } from '../src/game/flow/matchSetup';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { closeOn, twoShot, wideView, type Head, type View } from '../src/game/tale/cameraWork';
import { SIDES } from '../src/game/tale/sides';
import { CHAPTERS, RANSOM, type ChapterId, type Step } from '../src/game/tale/chapters';
import { isAsk, sceneIn, type Scene, type SceneBook, type Say, type Who } from '../src/game/tale/script';
import { isBackAfterBreak, jarOf, onDay, taleMatch, taleNow, taleOf, withGift } from '../src/game/tale/tale';
import { pubTalks, talesNow, taleTalks } from '../src/ui/texts/taleTalks';
import { taleExtraDe } from '../src/ui/texts/taleExtra.de';
import { scenes as heim } from '../src/ui/texts/tale/heim.de';
import { scenes as krone } from '../src/ui/texts/tale/krone.de';
import { scenes as palast } from '../src/ui/texts/tale/palast.de';
import { scenes as wasser } from '../src/ui/texts/tale/wasser.de';
import { scenes as zelt } from '../src/ui/texts/tale/zelt.de';
import { scenes as stammgaeste } from '../src/ui/texts/tale/stammgaeste.de';
import { scenes as runde } from '../src/ui/texts/tale/runde.de';
import { taleDe } from '../src/ui/texts/tale.de';

const BOOKS: Partial<Record<ChapterId, SceneBook>> = { runde, wasser, zelt, heim, palast, krone };
/** Jede Szene, einmal mit jedem, der schon einmal in der Ecke stehen kann. */
const CORNERS: (FigureId | undefined)[] = [undefined, 'heinz', 'mia', 'kalle', 'enno', 'violetta', 'rex', 'selma'];
const scenesOf = (book: SceneBook, flags: ReadonlySet<string> = new Set()): [string, Scene][] => Object.keys(book).flatMap((id) => CORNERS.map((corner): [string, Scene] => [`${id} mit ${corner}`, sceneIn(book, id, { flags, corner }) as Scene]));
const LONGEST = 150;
/** Hier erzählt auch eine Niederlage weiter, darum gibt es keinen Trost. */
const OPEN_ENDS = Object.values(CHAPTERS).flatMap(({ steps }) => steps).flatMap((turn) => (typeof turn !== 'function' && turn.kind === 'match' && turn.outcome === 'both' ? [turn.id] : []));

/** Alle Kombinationen von Entscheidungen, die in den Drehbüchern vorkommen, je eine auf einmal. */
const flagSets = (): ReadonlySet<string>[] => {
  const flags = Object.values(BOOKS).flatMap((book) => scenesOf(book).flatMap(([, scene]) => scene.beats(new Set()).flatMap((beat) => (isAsk(beat) ? beat.ask.flatMap(({ flag }) => flag ?? []) : []))));
  return [new Set<string>(), ...[...new Set(flags)].map((flag) => new Set([flag]))];
};
const stepsOf = (id: ChapterId): Step[] => {
  const chapter = CHAPTERS.find((entry) => entry.id === id);
  const all = flagSets().flatMap((flags) => (chapter?.steps ?? []).map((turn) => (typeof turn === 'function' ? turn(flags) : turn)));
  return [...new Map(all.map((step) => [step.id, step])).values()];
};
const saysOf = (scene: Scene, flags: ReadonlySet<string>): Say[] => scene.beats(flags).flatMap((beat) => (isAsk(beat) ? beat.ask.flatMap(({ then }) => then ?? []) : [beat]));

describe('Drehbuch', () => {
  for (const { id } of CHAPTERS) {
    it(`${id}: Zu jedem Schritt gibt es ein Ziel, zu jeder Szene ein Drehbuch und umgekehrt`, () => {
      const steps = stepsOf(id);
      for (const { id: step } of steps) expect(taleDe.goals[step], step).toBeTruthy();
      expect(Object.keys(BOOKS[id] ?? {}).sort()).toEqual(steps.filter(({ kind }) => kind === 'scene').map(({ id: step }) => step).sort());
    });

    it(`${id}: Nur wer da ist, spricht, und kein Satz ist zu lang für die Blase`, () => {
      for (const flags of flagSets()) for (const [name, scene] of scenesOf(BOOKS[id] ?? {}, flags)) {
        const present = new Set<Who>(['self', ...scene.cast.map(({ who }) => who)]);
        expect(present.size, name).toBe(scene.cast.length + 1);
        {
          for (const { who, to, text, react } of saysOf(scene, flags)) {
            for (const person of [who, to, ...(Object.keys(react ?? {}) as Who[])]) if (person) expect(present, `${name}: ${text}`).toContain(person);
            expect(text.length, text).toBeLessThanOrEqual(LONGEST);
            expect(to === undefined || to !== who, text).toBe(true);
          }
          for (const beat of scene.beats(flags)) if (isAsk(beat)) expect(beat.ask.length).toBeGreaterThan(1);
        }
      }
    });
  }

  it('wer an einem anderen Tag wiederkommt, erfährt in höchstens zwei Sätzen, was war', () => {
    const scenes = CHAPTERS.flatMap(({ id }) => stepsOf(id)).filter(({ kind, id }) => kind === 'scene' && id !== 'brief').map(({ id }) => id);
    expect(Object.keys(taleExtraDe.recaps).sort()).toEqual([...scenes].sort());
    for (const [id, text] of Object.entries(taleExtraDe.recaps)) expect(text.length, id).toBeLessThanOrEqual(200);
  });

  it('nach einer Niederlage hat jeder Gegner etwas zu sagen', () => {
    const matches = [...CHAPTERS.flatMap(({ id }) => stepsOf(id)), ...Object.values(SIDES).flat()].filter(({ kind }) => kind === 'match').map(({ id }) => id);
    expect(Object.keys(taleExtraDe.lost.rival).sort()).toEqual([...matches].filter((id) => !OPEN_ENDS.includes(id)).sort());
  });

  it('zu jeder Spur gibt es einen Hinweis, und danach kommt eine Szene', () => {
    const lists = [...CHAPTERS.map(({ id }) => stepsOf(id)), ...Object.values(SIDES)];
    const ids = lists.flatMap((steps) => steps.flatMap((step, i) => {
      if (step.kind !== 'clue') return [];
      expect(steps[i + 1]?.kind, step.id).toBe('scene');
      return [step.id];
    }));
    expect(Object.keys(taleExtraDe.clue.hints).sort()).toEqual([...ids].sort());
  });

  it('jede Antwort hallt später nach', () => {
    // Was eine Antwort ändert, sieht man an einer Szene danach oder an einem Schritt.
    const order = CHAPTERS.flatMap(({ id }) => Object.entries(BOOKS[id] ?? {}));
    const given = new Map<string, number>();
    order.forEach(([, entry], at) => {
      for (const corner of CORNERS) {
        const scene = typeof entry === 'function' ? entry({ flags: new Set(), corner }) : entry;
        for (const beat of scene.beats(new Set())) if (isAsk(beat)) for (const { flag } of beat.ask) if (flag && !given.has(flag)) given.set(flag, at);
      }
    });
    const spoken = (at: number, flags: ReadonlySet<string>): string => {
      const entry = order[at][1];
      const scene = typeof entry === 'function' ? entry({ flags, corner: undefined }) : entry;
      return JSON.stringify([scene.cast, scene.beats(flags)]);
    };
    const silent = [...given].filter(([flag, at]) => !order.some((_, later) => later > at && spoken(later, new Set([flag])) !== spoken(later, new Set()))).map(([flag]) => flag);
    // Diese drei fallen im letzten Kapitel, ihr Nachhall kommt erst mit „Die Nacht von 1994“.
    expect(silent).toEqual(['abschied', 'rede', 'toast']);
  });

  it('geliehene Darts gibt es wirklich', () => {
    for (const { id } of CHAPTERS) for (const step of stepsOf(id)) if (step.kind === 'match' && step.rules.borrowed) expect(dartSetById(step.rules.borrowed).id).toBe(step.rules.borrowed);
  });
});

/** Winkel zwischen Bildmitte und Gesicht, in Grad. */
/** Seitlicher Abstand zur Bildmitte, als Anteil der halben Bildbreite. */
const sideways = ({ eye, target, fov }: View, { x, z }: Head, aspect: number): number => {
  const turn = Math.atan2(x - eye.x, z - eye.z) - Math.atan2(target.x - eye.x, target.z - eye.z);
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / Math.atan(Math.tan((fov * Math.PI) / 360) * aspect);
};

const offAxis = ({ eye, target }: View, { x, y, z }: Head): number => {
  const [a, b] = [[target.x - eye.x, target.y - eye.y, target.z - eye.z], [x - eye.x, y - eye.y, z - eye.z]];
  return (Math.acos(a.reduce((sum, n, i) => sum + n * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI;
};

const BOOKS_AND_GUESTS: SceneBook[] = [...Object.values(BOOKS), stammgaeste];
describe('Kamera', () => {
  const inside = ({ eye }: View, scene: Scene): boolean => {
    const { box, solids } = SCENE_SITES[scene.site].view;
    const isIn = (b: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }, by: number): boolean => eye.x > b.minX - by && eye.x < b.maxX + by && eye.y > b.minY - by && eye.y < b.maxY + by && eye.z > b.minZ - by && eye.z < b.maxZ + by;
    return isIn(box, 0.01) && !solids.some((solid) => isIn(solid, -0.02));
  };
  it('lässt niemanden am Bildrand verschwinden, der spricht', () => {
    const lost: string[] = [];
    for (const scenes of BOOKS_AND_GUESTS) {
      for (const [name, scene] of scenesOf(scenes)) {
        const { view } = SCENE_SITES[scene.site];
        const heads: Head[] = [{ ...scene.self, y: 1.5 }, ...scene.cast.map(({ x, z, up = 0, pose }) => ({ x, z, y: (pose === 'sit' ? 1.35 : 1.55) + up }))];
        for (const aspect of [0.46, 1.6, 2.2]) for (const a of heads) for (const b of heads) {
          if (a === b) continue;
          const off = sideways(twoShot(a, b, heads.filter((head) => head !== a && head !== b), aspect, view), a, aspect);
          if (off > 0.9) lost.push(`${name} ${aspect} ${heads.indexOf(a)}>${heads.indexOf(b)} ${off.toFixed(2)}`);
        }
      }
    }
    expect([...new Set(lost)]).toEqual([]);
  });

  it('steht bei jedem Blick frei im Raum, in jedem Bildformat', () => {
    for (const scenes of BOOKS_AND_GUESTS) {
      for (const [name, scene] of scenesOf(scenes)) {
        const { view } = SCENE_SITES[scene.site];
        const heads: Head[] = [{ ...scene.self, y: 1.5 }, ...scene.cast.map(({ x, z, up = 0, pose }) => ({ x, z, y: (pose === 'sit' ? 1.35 : 1.55) + up }))];
        for (const aspect of [0.46, 0.56, 1.6, 2.2]) {
          expect(inside(wideView(scene.wide, aspect), scene), `${name} Totale`).toBe(true);
          for (const a of heads) for (const b of heads) {
            if (a === b) continue;
            const others = heads.filter((head) => head !== a && head !== b);
            for (const shot of [closeOn(a, b, others, aspect, view), twoShot(a, b, others, aspect, view)]) {
              expect(inside(shot, scene), `${name} ${JSON.stringify([a, b, aspect, shot.eye])}`).toBe(true);
              expect(shot.fov).toBeLessThanOrEqual(74);
              expect(offAxis(shot, a), `${name}: Gesicht im Bild`).toBeLessThan(38);
              expect(Math.hypot(shot.eye.x - a.x, shot.eye.z - a.z), `${name}: zu nah`).toBeGreaterThan(0.5);
            }
          }
        }
      }
    }
  });
});

describe('Ablauf', () => {
  /** Spielt alles durch. `pick` wählt die Antwort, vor jedem Match wird einmal verloren. */
  const playThrough = (pick: (n: number) => number): SaveV2 => {
    let save = defaultSave();
    save.career.tier = 'stadt';
    save.wallet.coins = 5000;
    for (let guard = 0; guard < 200; guard += 1) {
      const now = taleNow(save.career);
      if (!now) return save;
      expect(now.needs).toBeNull();
      const { step, chapter } = now;
      if (step.kind === 'scene') {
        const { flags, corner } = taleOf(save.career);
        const scene = sceneIn(BOOKS[chapter.id] ?? {}, step.id, { flags: new Set(flags), corner });
        const answers = (scene?.beats(new Set(taleOf(save.career).flags)) ?? []).flatMap((beat) => (isAsk(beat) ? [beat.ask[pick(beat.ask.length)]] : []));
        save = bookScene(save, step.id, { flags: answers.flatMap(({ flag }) => flag ?? []), corner: answers.map(({ corner }) => corner).find(Boolean) })?.save ?? save;
      } else if (step.kind === 'jar') {
        const next = withGift(save.career, save.wallet.coins);
        expect(next).not.toBeNull();
        if (next) save = { ...save, career: next.career, wallet: { ...save.wallet, coins: next.coins } };
      } else {
        for (const legs of [[0, 1], [1, 0]] as const) {
          const id = taleMatch(save.career)?.id ?? '';
          expect(venueOf(matchById(save.career, id))).toBe(step.site);
          const booking = bookById(save, id, [...legs], '2026-12-28');
          expect(booking?.won).toBe(legs[0] > legs[1]);
          if (booking) save = booking.save;
        }
      }
      // Nach jedem Schritt überlebt der Stand das Speichern.
      expect(parseSave(JSON.parse(JSON.stringify(save)))?.career.tale).toEqual(save.career.tale);
    }
    throw new Error('Die Geschichte hört nicht auf');
  };

  it('lässt sich mit jeder Wahl bis zum Ende spielen', () => {
    const endings = new Set<string>();
    for (const pick of [() => 0, (n: number) => n - 1, (n: number) => Math.min(1, n - 1)]) {
      const { career, wallet } = playThrough(pick);
      expect(taleOf(career).done).toEqual(CHAPTERS.map(({ id }) => id));
      expect(taleOf(career).corner).toBeTruthy();
      expect(jarOf(career)).toBe(RANSOM);
      expect(wallet.unlocked).toEqual(expect.arrayContaining(['set:letzterunde', 'deko:gurkenglas', 'deko:urkunde']));
      endings.add(withKeepsake(ownedDecor(wallet.unlocked), new Set(taleOf(career).flags)).find(({ id }) => id === 'urkunde')?.parts.join() ?? '');
    }
    // Beide Enden kommen vor und hinterlassen etwas anderes an der Wand.
    expect([...endings].sort()).toEqual(['urkunde,kroenchen', 'urkunde,siegel']);
  });

  it('das Andenken gibt es erst, wenn alles erzählt ist', () => {
    const save = defaultSave();
    const booking = bookScene(save, 'brief', { flags: ['kampf'] });
    expect(booking?.unlocked).toEqual([]);
    save.career.tier = 'stadt';
    save.career.tale = { chapter: 'krone', step: 3, flags: ['versoehnt'], done: ['runde', 'wasser', 'zelt', 'heim', 'palast'], given: 50 };
    const end = bookScene(save, 'zuhause', { flags: [] });
    expect(end?.done?.id).toBe('krone');
    expect([...(end?.unlocked ?? [])].sort()).toEqual(['deko:gurkenglas', 'deko:urkunde', 'set:letzterunde']);
    expect(end?.save.wallet.coins).toBe(save.wallet.coins + 250);
  });

  it('beginnt ohne Eintrag im Spielstand vorn, auch für alte Stände', () => {
    const save = defaultSave();
    expect(save.career.tale).toBeUndefined();
    expect(taleNow(save.career)?.step.id).toBe('brief');
    expect(callOf({ ...save, tutorialVersion: 2 }, 'kneipe', 'kalle')?.tale).toBe('brief');
  });

  it('eine Szene zählt nur, wenn sie dran ist', () => {
    const save = defaultSave();
    expect(bookScene(save, 'glas', { flags: [] })).toBeNull();
    const next = bookScene(save, 'brief', { flags: ['kampf'] });
    expect(next?.save.career.tale?.flags).toEqual(['kampf']);
    expect(save.career.tale).toBeUndefined();
    expect(next && bookScene(next.save, 'brief', { flags: ['rechnen'] })).toBeNull();
  });

  it('Verlieren kostet nichts, und der Gegner kommt einem entgegen', () => {
    let save = defaultSave();
    save.career.tale = { chapter: 'runde', step: 1, flags: [], done: [] };
    const first = taleMatch(save.career);
    for (let i = 0; i < 6; i += 1) save = bookById(save, taleMatch(save.career)?.id ?? '', [0, 1], '2026-12-28')?.save ?? save;
    const later = taleMatch(save.career);
    expect(taleOf(save.career).step).toBe(1);
    expect(later?.opponent.strength).toBeLessThan(first?.opponent.strength ?? 0);
    expect(later?.opponent.strength).toBeGreaterThanOrEqual(8);
  });

  it('merkt sich den Tag und weiß, wann ein Rückblick hilft', () => {
    const save = defaultSave();
    expect(isBackAfterBreak(save.career, '2027-01-02')).toBe(false);
    const next = bookScene(save, 'brief', { flags: [] }, '2027-01-02');
    expect(next?.save.career.tale?.day).toBe('2027-01-02');
    expect(next && isBackAfterBreak(next.save.career, '2027-01-02')).toBe(false);
    expect(next && isBackAfterBreak(next.save.career, '2027-01-03')).toBe(true);
    // Alte Stände kennen noch keinen Tag.
    expect(isBackAfterBreak({ tale: { chapter: 'zelt', step: 2, flags: [], done: ['runde', 'wasser'] } }, '2027-01-03')).toBe(true);
    expect(onDay(save.career, '2027-01-03')).toBe(save.career);
  });

  it('der Pfeil zeigt, wie weit die Geschichte ist', () => {
    const seen = (career: Parameters<typeof taleProps>[0]): string => taleProps(career).flatMap(({ parts }) => parts).join(' ');
    const at = (chapter: ChapterId | null, step: number, flags: string[] = []) => ({ tale: { chapter, step, flags, done: CHAPTERS.slice(0, chapter ? CHAPTERS.findIndex(({ id }) => id === chapter) : CHAPTERS.length).map(({ id }) => id) } });
    expect(seen({})).toBe('');
    expect(seen(at('runde', 1))).toBe('brief');
    expect(seen(at('runde', 3))).toBe('brief glas-1');
    expect(seen(at('zelt', 0))).toBe('brief glas-2');
    expect(seen(at('heim', 0, ['slogan']))).toBe('brief glas-2 tasse');
    expect(seen(at('palast', 0))).toBe('brief glas-3 scheck');
    expect(seen(at('krone', 2))).toContain('glas-3');
    // Danach übernehmen Urkunde und volles Glas.
    expect(seen({ tale: { chapter: null, step: 0, flags: [], done: ['runde', 'wasser', 'zelt', 'heim', 'palast', 'krone'] } })).toContain('scheck');
    expect(seen({ tale: { chapter: null, step: 0, flags: [], done: ['runde', 'wasser', 'zelt', 'heim', 'palast', 'krone'] } })).not.toMatch(/brief|glas/);
  });

  it('jedes Stück der Geschichte gibt es auch als Modell', () => {
    const glb = readFileSync('public/assets/room/einrichtung.glb');
    const names = new Set((JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: { name: string }[] }).nodes.map(({ name }) => name));
    for (const part of ['brief', 'glas-1', 'glas-2', 'glas-3', 'tasse', 'scheck', 'ehrentafel', 'plakat94', ...Object.values(PINS).map((id) => `pin-${id}`)]) expect(names, part).toContain(part);
  });

  it('die Gäste reden über das, was gerade passiert', () => {
    const flags = new Set(CHAPTERS.flatMap(({ id }) => Object.values(BOOKS[id] ?? {})).flatMap((entry) => CORNERS.flatMap((corner) => (typeof entry === 'function' ? entry({ flags: new Set(), corner }) : entry).beats(new Set()).flatMap((beat) => (isAsk(beat) ? beat.ask.flatMap(({ flag }) => flag ?? []) : [])))));
    for (const { who, lines, flag } of taleTalks) {
      expect(who.every((id) => id in FIGURES)).toBe(true);
      if (flag) expect(flags, flag).toContain(flag);
      for (const [, text] of lines) expect(text.length, text).toBeLessThanOrEqual(48);
    }
    for (const { id } of CHAPTERS) expect(talesNow({ ...defaultSave().career, tale: { chapter: id, step: 3, flags: [], done: [] } }).length, id).toBeGreaterThanOrEqual(2);
    expect(talesNow(defaultSave().career)).toEqual([]);
    expect(pubTalks(defaultSave().career).length).toBeGreaterThan(20);
  });

  it('Unsinn im Spielstand schadet nicht', () => {
    for (const tale of [7, null, 'x', [], { chapter: 'nirgends', step: -3, flags: 9, done: ['runde', 4], corner: '__proto__' }, { chapter: 'runde', step: 999 }]) {
      const save = parseSave({ ...defaultSave(), career: { ...defaultSave().career, tale } });
      expect(save).not.toBeNull();
      if (save) expect(() => taleNow(save.career)).not.toThrow();
    }
  });
});

describe('Sondermatches', () => {
  const deps: FlowDeps = { engine: engineFor('x01'), planBotDart };
  const finish = (start: MatchState): MatchState => {
    let state = start;
    for (let i = 0; i < 200000 && state.phase !== 'result'; i += 1) ({ state } = reduce(state, { t: 'tick', dtMs: 500 }, deps));
    return state;
  };

  it('zählen nur Doppel, kommen auch die Gegner ans Ziel', () => {
    const cfg = matchConfig({ mode: 'x01', start: 170, out: 'double', legsToWin: 1, only: 'double' }, [botSeat('Mia', 'mia', 0), botSeat('Enno', 'enno', 0)], 11);
    const end = finish(createMatch(cfg, deps));
    expect(end.phase).toBe('result');
    expect(end.stats.every(({ darts }) => darts < 400)).toBe(true);
  });

  it('ein Vorsprung gilt von Anfang an und in jedem Leg', () => {
    const cfg = matchConfig({ mode: 'x01', start: 301, out: 'single', legsToWin: 1, rests: [301, 201] }, [humanSeat('Mara', 'owner'), botSeat('Mia', 'mia', 0)], 3);
    expect((createMatch(cfg, deps).mode as X01State).rests).toEqual([301, 201]);
  });

  it('das Match kennt seine Regeln', () => {
    const save = defaultSave();
    save.career.tale = { chapter: 'runde', step: 5, flags: [], done: [] };
    const match = taleMatch(save.career);
    expect(match && careerConfig(match, humanSeat('Mara', 'owner'), 1).format.dim).toBe(true);
  });
});

describe('Weitertippen', () => {
  it('Die Szene nimmt Tippen selbst an, sonst landet es im Raum dahinter und der Erzähltext bleibt stehen', () => {
    const css = readFileSync('src/styles/tale.css').toString();
    const rule = /^\.tale \{([^}]*)\}/m.exec(css)?.[1] ?? '';
    expect(rule).toContain('inset: 0;');
    expect(rule).toContain('pointer-events: auto;');
  });
});
