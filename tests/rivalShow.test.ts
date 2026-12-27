import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { FIGURES } from '../src/game/characters/figures';
import { Rival } from '../src/game/three/Rival';
import { RivalShow, guestSpec } from '../src/game/three/RivalShow';

/** Eine Bibliothek, deren Figuren erst auf Zuruf fertig sind. */
const slowLibrary = () => {
  const open: (() => void)[] = [];
  const made: string[] = [];
  const create = (spec: { id: string; hand: string }) =>
    new Promise((resolve) => {
      open.push(() => {
        made.push(spec.id);
        resolve({ spec, root: new THREE.Group(), isFallback: false, dartSocket: new THREE.Group(), dispose: vi.fn(), update: vi.fn(), lookAt: vi.fn(), setExpression: vi.fn(), play: vi.fn(), dress: vi.fn() });
      });
    });
  return { open, made, library: { create, trim: async () => undefined } as never };
};
const settle = async (): Promise<void> => { for (let i = 0; i < 20; i += 1) await Promise.resolve(); };

describe('Gegner an der Linie', () => {
  it('die eigene Figur bekommt ein neues Armband, ohne von der Bühne zu gehen', async () => {
    const { open, library, made } = slowLibrary();
    const self = new Rival(library, async () => undefined, 'self');
    const spec = { ...FIGURES.heinz, parts: {} as never };
    void self.load(spec);
    open.forEach((run) => run());
    await settle();
    await self.load({ ...spec, band: 'leder' });
    expect(made).toHaveLength(1);
    expect(self.view?.dress).toHaveBeenLastCalledWith(expect.objectContaining({ band: 'leder' }));
  });

  it('wer dieselbe Figur noch einmal verlangt, wartet auf sie', async () => {
    const { open, library, made } = slowLibrary();
    const rival = new Rival(library, async () => undefined);
    let done = false;
    void rival.load(FIGURES.heinz);
    void rival.load(FIGURES.heinz).then(() => (done = true));
    await settle();
    expect(done).toBe(false);
    open.forEach((run) => run());
    await settle();
    expect([done, made.length, rival.view !== null]).toEqual([true, 1, true]);
  });

  it('die Vorschau aus dem Menü tritt nicht mehr auf, wenn das Match schon begonnen hat', async () => {
    const { open, library } = slowLibrary();
    const rival = new Rival(library, async () => undefined);
    const self = new Rival(library, async () => undefined, 'self');
    const shots: unknown[] = [];
    const scene = { rival, self, rivalDart: () => undefined, setShot: (shot: unknown) => void shots.push(shot), holdFigure: () => () => undefined } as never;
    const show = new RivalShow(scene, { after: () => () => undefined } as never);
    const menu = show.present('mia' as never);
    const match = show.load(guestSpec('mia' as never), FIGURES.heinz);
    open.forEach((run) => run());
    await Promise.all([menu, match]);
    expect(show.isThere).toBe(true);
    expect((rival.view as unknown as { play: ReturnType<typeof vi.fn> }).play).not.toHaveBeenCalled();
  });
});
