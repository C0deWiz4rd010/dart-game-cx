import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CharacterLibrary } from '../src/game/characters/CharacterLibrary';
import { FIGURES } from '../src/game/characters/figures';

vi.mock('../src/game/three/assets', () => ({ loadGltf: async () => null, loadTexture: async () => null }));
vi.mock('../src/game/characters/faceAtlas', async (original) => ({ ...(await original<object>()), paintFaceAtlas: () => ({ width: 4, height: 4 }) }));

const flush = async (): Promise<void> => { for (let i = 0; i < 30; i += 1) await Promise.resolve(); };

describe('Figuren im Speicher', () => {
  afterEach(() => vi.restoreAllMocks());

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
    expect(freed).toHaveBeenCalledTimes(1);
  });

  it('zwei Durchgänge zugleich geben ein Modell nur einmal frei', async () => {
    const library = new CharacterLibrary();
    (await library.create(FIGURES.heinz)).dispose();
    const freed = vi.spyOn(THREE.Texture.prototype, 'dispose');
    await Promise.all([library.trim(), library.trim()]);
    await flush();
    expect(freed).toHaveBeenCalledTimes(1);
  });
});
