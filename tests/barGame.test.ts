import * as THREE from 'three';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PUB } from '../src/game/bar/floor';
import { PLACES } from '../src/game/bar/guests';
import { GAME } from '../src/game/bar/oche';
import type { CharacterView } from '../src/game/characters/types';
import { BarGame } from '../src/game/three/BarGame';
import { Guest } from '../src/game/three/BarGuest';
import type { DartModelCache } from '../src/game/three/dartFactory';
import { FIGURES, type FigureId } from '../src/game/characters/figures';

const FRAME_MS = 40;

const createGuest = (id: FigureId, seat: number): { guest: Guest; clip: () => string } => {
  let clip = '';
  const view = {
    root: new THREE.Group(),
    dartSocket: new THREE.Group(),
    spec: FIGURES[id],
    play: (next: string) => void (clip = next),
    pace: () => undefined, lean: () => undefined, reach: () => undefined,
    talk: () => undefined,
    setExpression: () => undefined,
    update: () => undefined,
    dispose: () => undefined
  } as unknown as CharacterView;
  view.root.add(view.dartSocket);
  return { guest: new Guest(id, PLACES[seat], view, new THREE.Group(), () => 0.5), clip: () => clip };
};

describe('Partie der Gäste an der Scheibe', () => {
  beforeAll(() => vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) }));
  afterAll(() => vi.unstubAllGlobals());

  let bruno: ReturnType<typeof createGuest>;
  let rex: ReturnType<typeof createGuest>;
  let game: BarGame;
  let out: number;
  const book = { player: { x: -2.2, z: 3.9 }, wanted: null as string | null, isFree: true };

  const run = (until: () => boolean, most = 120000): void => {
    for (let ms = 0; ms < most && !until(); ms += FRAME_MS) {
      game.update(FRAME_MS, [bruno.guest, rex.guest], PUB, book);
      [bruno, rex].forEach(({ guest }) => guest.tick(FRAME_MS, true));
    }
    expect(until()).toBe(true);
  };
  /** Was gerade geschieht, steht nur innen. */
  const inside = (): { phase: string; thrower: number; walks: { isBusy: boolean }[]; layer: { stuckCount: number } } => game as never;
  const atHome = (): boolean => [bruno, rex].every(({ guest: { at, place } }) => Math.hypot(at.x - place.x, at.z - place.z) < 0.001);

  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    book.wanted = null;
    out = 0;
    bruno = createGuest('bruno', 1);
    rex = createGuest('rex', 3);
    const darts = { acquire: () => {
      out += 1;
      return { root: new THREE.Group(), release: () => void (out -= 1) };
    } } as unknown as DartModelCache;
    game = new BarGame(new THREE.Group(), darts, () => ({ ask: ['?'], lane: ['!'], room: ['.'], win: ['ja'] }));
  });

  it.each([0, 1])('nimmt der Spieler einen mit, während Werfer %i wirft, geht der andere einfach nach Hause', (thrower) => {
    const hits = vi.fn();
    run(() => inside().phase === 'fly' && inside().thrower === thrower);
    game.onHit = hits;
    game.take(rex.guest);
    run(() => inside().phase === 'off');
    expect(hits).not.toHaveBeenCalled();
    expect(out).toBe(0);
    expect(bruno.guest.at).toEqual({ x: bruno.guest.place.x, z: bruno.guest.place.z });
  });

  it('wer beim Dartsholen Platz machen soll, geht weiter statt zu gleiten', () => {
    run(() => inside().phase === 'fetch' && bruno.clip() === 'walk');
    book.wanted = 'scheibe';
    const before = bruno.guest.at.z;
    for (let i = 0; i < 8; i += 1) {
      game.update(FRAME_MS, [bruno.guest, rex.guest], PUB, book);
      [bruno, rex].forEach(({ guest }) => guest.tick(FRAME_MS, true));
    }
    expect(inside().phase).toBe('home');
    expect(bruno.guest.at.z).toBeLessThan(before - 0.05);
    expect(bruno.clip()).toBe('walk');
    run(() => inside().phase === 'off');
    expect(atHome()).toBe(true);
    expect(out).toBe(0);
  });

  it('wer auf dem Rückweg angesprochen wird, steht gleich an seinem Platz, der andere geht weiter', () => {
    run(() => inside().phase === 'look');
    book.wanted = 'scheibe';
    run(() => inside().phase === 'home' && rex.clip() === 'walk');
    game.hurryHome(rex.guest);
    expect(rex.guest.at).toEqual({ x: rex.guest.place.x, z: rex.guest.place.z });
    expect(rex.clip()).toBe('lean');
    run(() => inside().phase === 'off');
    expect(atHome()).toBe(true);
  });

  it('spielt bis zum Ende, ohne Darts zu verlieren', () => {
    run(() => inside().phase === 'over', 600000);
    expect(Math.hypot(bruno.guest.at.x - GAME.oche.x, bruno.guest.at.z - GAME.oche.z)).toBeLessThan(1.3);
    run(() => inside().phase === 'off');
    expect(atHome()).toBe(true);
    expect(out).toBe(0);
  });
});
