import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import { CharacterActor } from '../src/game/characters/CharacterActor';
import { FIGURES, dressed } from '../src/game/characters/figures';
import { Momentum, POSTURES, type PostureId } from '../src/game/characters/posture';
import type { ClipId } from '../src/game/characters/types';
import { defaultSave, parseSave } from '../src/game/save/schema';

const read = (file: string): Promise<GLTF> => {
  const data = readFileSync(`public/assets/characters/${file}.glb`);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer, '');
};
const clips = (await read('clips')).animations;
const materials = { cell: { value: new THREE.Vector2() }, setColours: () => undefined, dispose: () => undefined } as never;
const actor = async (posture: PostureId | undefined): Promise<CharacterActor> =>
  new CharacterActor({ ...FIGURES.bruno, posture }, { root: (await read('bruno')).scene, clips, materials, isFallback: false, release: () => undefined });
/** Lage eines Gelenks nach `ms` in diesem Clip. */
const track = (figure: CharacterActor, clip: ClipId, bone: string, ms = 2000): THREE.Vector3[] => {
  figure.play(clip, { fadeMs: 0 });
  return Array.from({ length: ms / 25 }, () => {
    figure.update(25);
    figure.root.updateMatrixWorld(true);
    return figure.root.getObjectByName(bone)!.getWorldPosition(new THREE.Vector3());
  });
};

describe('Haltung', () => {
  it('jede Figur hat eine, auch die Turniergäste', () => {
    for (const [id, spec] of Object.entries(FIGURES)) expect(spec.posture, id).toBe(dressed({ baseId: id, palette: {} })?.posture);
    for (const id of Object.keys(FIGURES)) expect(dressed({ baseId: id, palette: {} })?.posture, id).toBeDefined();
    expect(dressed({ id: 'gerda', baseId: 'selma', palette: {} })?.posture).toBe('flink');
    expect(dressed({ id: 'uwe', baseId: 'kalle', palette: {} })?.posture).toBe('gemuetlich');
  });

  it('beim Gehen rutscht kein Fuß und keiner versinkt im Boden', async () => {
    const plain = track(await actor(undefined), 'walk', 'foot_R');
    for (const id of Object.keys(POSTURES) as PostureId[]) {
      const own = track(await actor(id), 'walk', 'foot_R');
      own.forEach((at, i) => {
        expect(Math.abs(at.z - plain[i].z), `${id} ${i}`).toBeLessThan(0.012);
        expect(Math.abs(at.y - plain[i].y), `${id} ${i}`).toBeLessThan(0.022);
      });
    }
  });

  it('beim Werfen steht jeder wie gebaut', async () => {
    const plain = track(await actor(undefined), 'throwCalm', 'hand_R', 1000);
    const own = track(await actor('schuechtern'), 'stance', 'hand_R', 1500).length && track(await actor('schuechtern'), 'throwCalm', 'hand_R', 1000);
    (own as THREE.Vector3[]).slice(12).forEach((at, i) => expect(at.distanceTo(plain[i + 12])).toBeLessThan(0.03));
  });

  it('lehnt sich beim Anlaufen vor, beim Bremsen zurück und in die Kurve', () => {
    const body = new Momentum();
    expect(body.step(0, 0, 16)).toEqual({ forward: 0, side: 0 });
    expect(body.step(0.08, 0, 16).forward).toBeGreaterThan(0.05);
    expect(body.step(0, 0, 16).forward).toBeLessThan(-0.04);
    body.step(1.2, 0, 16);
    expect(body.step(1.2, 0.1, 16).side).toBeGreaterThan(0.05);
    // Über den Sprung von π nach −π dreht sich niemand einmal ganz herum.
    body.step(1.2, Math.PI - 0.01, 16);
    expect(Math.abs(body.step(1.2, -Math.PI + 0.01, 16).side)).toBeLessThan(0.08);
  });

  it('die eigene Wahl übersteht das Speichern, Müll nicht', () => {
    const save = defaultSave();
    save.owner.posture = 'stolz';
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.owner.posture).toBe('stolz');
    expect(parseSave({ ...save, owner: { ...save.owner, posture: 'schrank' } })?.owner.posture).toBeUndefined();
  });
});
