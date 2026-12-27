import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CharacterLibrary } from '../src/game/characters/CharacterLibrary';
import { FIGURES } from '../src/game/characters/figures';

/** Was gerade nicht zu laden ist. */
const missing = vi.hoisted(() => new Set<string>());
vi.mock('../src/game/three/assets', async () => {
  const { Group, Texture } = await import('three');
  const has = (path: string): boolean => ![...missing].some((part) => path.includes(part));
  return {
    loadGltf: async (path: string) => (has(path) ? { scene: new Group(), animations: [] } : null),
    loadTexture: async (path: string) => (has(path) ? new Texture() : null),
    shrink: (map: unknown) => map
  };
});
vi.mock('../src/game/characters/faceAtlas', async (original) => ({ ...(await original<object>()), paintFaceAtlas: () => ({ width: 4, height: 4 }) }));

const flush = async (): Promise<void> => { for (let i = 0; i < 30; i += 1) await Promise.resolve(); };

describe('Figuren im Speicher', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    missing.clear();
  });

  it('holt die echte Figur nach, wenn beim ersten Mal etwas fehlte', async () => {
    for (const part of ['clips', 'heinz.glb', 'heinz-farbe']) {
      missing.add(part);
      const library = new CharacterLibrary();
      const first = await library.create(FIGURES.heinz);
      expect(first.isFallback, part).toBe(true);
      missing.clear();
      const second = await library.create(FIGURES.heinz);
      expect(second.isFallback, part).toBe(false);
      expect((await library.create(FIGURES.heinz)).isFallback).toBe(false);
      first.dispose();
      await library.trim();
    }
  });

  it('wer im selben Zug geht und wiederkommt, behält sein Modell', async () => {
    const library = new CharacterLibrary();
    const first = await library.create(FIGURES.heinz, {}, 'self');
    first.dispose();
    // Das Mundbild wird nur zusammen mit dem Modell entsorgt.
    const freed = vi.spyOn(THREE.Texture.prototype, 'dispose');
    const trimmed = library.trim();
    const second = library.create(FIGURES.heinz, {}, 'self');
    await trimmed;
    await second;
    expect(freed).not.toHaveBeenCalled();
    (await second).dispose();
    await library.trim();
    expect(freed).toHaveBeenCalledTimes(3);
  });

  it('zwei Durchgänge zugleich geben ein Modell nur einmal frei', async () => {
    const library = new CharacterLibrary();
    (await library.create(FIGURES.heinz)).dispose();
    const freed = vi.spyOn(THREE.Texture.prototype, 'dispose');
    await Promise.all([library.trim(), library.trim()]);
    await flush();
    // Mund und zwei Karten
    expect(freed).toHaveBeenCalledTimes(3);
  });
});
