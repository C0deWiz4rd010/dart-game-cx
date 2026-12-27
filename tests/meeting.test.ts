import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PLACES } from '../src/game/bar/guests';
import { SITES } from '../src/game/bar/sites';
import { CharacterActor } from '../src/game/characters/CharacterActor';
import { FIGURES, type FigureId } from '../src/game/characters/figures';
import { GESTURE_IDS, winClip } from '../src/game/characters/gestures';
import { glassHold } from '../src/game/characters/reach';
import { clipMs } from '../src/game/characters/timing';
import { GameClock } from '../src/game/flow/GameClock';
import { WINNER_HOLD_MS } from '../src/game/flow/turnShow';
import { BarToast } from '../src/game/three/BarToast';
import { Guest } from '../src/game/three/BarGuest';
import { Rival } from '../src/game/three/Rival';
import { RivalShow } from '../src/game/three/RivalShow';
import { MEET_MS } from '../src/game/three/meeting';

const read = (file: string): Promise<GLTF> => {
  const data = readFileSync(`public/assets/characters/${file}.glb`);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer, '');
};
let clips: THREE.AnimationClip[];
beforeAll(async () => {
  ({ animations: clips } = await read('clips'));
});
const materials = { cell: { value: new THREE.Vector2() }, setColours: () => undefined, dispose: () => undefined } as never;
const actor = async (id: FigureId): Promise<CharacterActor> => new CharacterActor(FIGURES[id], { root: (await read(id)).scene, clips, materials, isFallback: false, release: () => undefined });

/** Mitte des Glases in der Hand. */
const glassAt = (view: CharacterActor): THREE.Vector3 => {
  view.root.updateMatrixWorld(true);
  const hold = glassHold('R', view.spec.handScale).add(new THREE.Vector3(0, 0, 0.045));
  return (view.root.getObjectByName('hand_R') as THREE.Object3D).localToWorld(hold);
};

describe('Nach etwas greifen', () => {
  it.each(['bruno', 'selma', 'mia', 'kalle'] as const)('%s trifft den Punkt, auch gespiegelt, und kehrt danach genau in den Clip zurück', async (id) => {
    const [figure, plain] = [await actor(id), await actor(id)];
    figure.root.position.set(1, 0, 2);
    figure.root.rotation.y = 0.8;
    plain.root.position.copy(figure.root.position);
    plain.root.rotation.copy(figure.root.rotation);
    const at = figure.root.localToWorld(new THREE.Vector3(id === 'selma' ? 0.1 : -0.1, 1.15, 0.42));
    figure.reach({ side: 'R', touch: 'glass', of: 'world', at, along: new THREE.Vector3(Math.sin(0.8), 0, Math.cos(0.8)), thumb: new THREE.Vector3(0, 1, 0), curl: 0.6 });
    for (let ms = 0; ms < 800; ms += 20) [figure, plain].forEach((view) => view.update(20));
    expect(glassAt(figure).distanceTo(at)).toBeLessThan(0.012);
    figure.reach(null);
    for (let ms = 0; ms < 1600; ms += 20) [figure, plain].forEach((view) => view.update(20));
    expect(glassAt(figure).distanceTo(glassAt(plain))).toBeLessThan(0.002);
  });
});

describe('Fauststoß nach dem Match', () => {
  const show = async (rivalId: FigureId) => {
    const clock = new GameClock();
    const made = new Map([[FIGURES.heinz, await actor('heinz')], [FIGURES[rivalId], await actor(rivalId)]]);
    const library = { create: async (spec: never) => made.get(spec), trim: async () => undefined } as never;
    const [self, rival] = [new Rival(library, async () => undefined, 'self'), new Rival(library, async () => undefined)];
    await Promise.all([self.load(FIGURES.heinz), rival.load(FIGURES[rivalId])]);
    const shots: string[] = [];
    const setShot = (shot: { kind: string } | null): void => {
      shots.push(shot?.kind ?? 'ziel');
      const x = shot?.kind === 'meet' || shot?.kind === 'duel' ? 0.36 : 0;
      self.placeAt(x);
      rival.placeAt(-x);
    };
    const party = new RivalShow({ self, rival, setShot, rivalDart: vi.fn() } as never, clock);
    let now = 0;
    const run = (ms: number): void => {
      for (const end = now + ms; now < end; ) {
        clock.frame((now += 1000 / 60));
        [self, rival].forEach((who) => who.update(1000 / 60));
      }
    };
    clock.frame(0);
    return { party, run, shots, self, rival };
  };
  const knuckles = ({ view }: Rival): THREE.Vector3 => {
    view!.root.updateMatrixWorld(true);
    return (view!.root.getObjectByName('hand_R') as THREE.Object3D).localToWorld(new THREE.Vector3(-1, -1, 0).normalize().multiplyScalar(0.105 * view!.spec.handScale));
  };

  it.each(['bruno', 'selma', 'mia'] as const)('die Fäuste treffen sich bei %s, danach feiert der Sieger allein', async (id) => {
    const { party, run, shots, self, rival } = await show(id);
    const touched = vi.fn();
    party.onTouch = touched;
    expect(party.finale('self', 'win', false, true)).toBe(MEET_MS + clipMs('win') + WINNER_HOLD_MS);
    let closest = Infinity;
    for (let ms = 0; ms < 700; ms += 1000 / 60) {
      run(1);
      for (const who of [self, rival]) who.group.updateMatrixWorld(true);
      closest = Math.min(closest, knuckles(self).distanceTo(knuckles(rival)));
    }
    expect(touched).toHaveBeenCalledOnce();
    expect(closest).toBeLessThan(0.05);
    run(MEET_MS);
    expect(shots).toEqual(['meet', 'winner']);
    expect(party.isGreeting).toBe(false);
  });

  it('jede Siegergeste läuft ganz durch, bevor die Karte kommt', async () => {
    for (const clip of ['win', ...GESTURE_IDS.map((id) => winClip(id))] as const) {
      const { party, run, shots } = await show('bruno');
      const ms = party.finale('rival', clip, false, true);
      expect(ms - MEET_MS).toBeGreaterThan(clipMs(clip));
      run(ms);
      expect(shots).toEqual(['meet', 'winner']);
    }
  });

  it('wer vorspult, sieht keine Kamerafahrt mehr hinter der Karte', async () => {
    const { party, run, shots, self } = await show('bruno');
    party.finale('self', 'win', false, true);
    run(300);
    expect(party.isGreeting).toBe(true);
    party.finale('self', 'win', true);
    run(3000);
    expect(shots).toEqual(['meet', 'duel']);
    expect(self.view?.root.rotation.y).toBe(0);
  });

  it('nur wer auf Doppel nervös wird, wischt sich die Stirn, und das kostet genau diese Zeit', async () => {
    const { party } = await show('bruno');
    const input = { visit: 3, canFinish: true, calm: false, tempo: 'fast' } as const;
    const plain = party.aim(0, input, {} as never);
    expect(party.aim(0, { ...input, nervous: true }, {} as never) - plain).toBeGreaterThan(500);
    expect(party.aim(1, { ...input, nervous: true }, {} as never)).toBe(party.aim(1, input, {} as never));
    expect(party.aim(0, { ...input, nervous: true, calm: true }, {} as never)).toBe(party.aim(0, { ...input, calm: true }, {} as never));
  });
});

describe('Anstoßen in der Bar', () => {
  const guest = async (id: FigureId, seat: number, stage: THREE.Group): Promise<Guest> => {
    const view = await actor(id);
    stage.add(view.root);
    return new Guest(id, PLACES[seat], view, new THREE.Group(), () => 0.5);
  };
  const { plan } = SITES.kneipe;

  it('wer steht, geht mit dem Glas hinüber, die Gläser berühren sich, dann geht er zurück', async () => {
    const stage = new THREE.Group();
    const [sitter, walker] = [await guest('heinz', 0, stage), await guest('bruno', 1, stage)];
    const toast = new BarToast();
    const clink = vi.fn();
    toast.onClink = clink;
    let closest = Infinity;
    const run = (until: () => boolean, most = 20000): void => {
      for (let ms = 0; ms < most && !until(); ms += 16) {
        toast.update(16, { x: -3.5, z: 2 });
        for (const g of [sitter, walker]) {
          g.tick(16, true);
          g.view.update(16);
        }
        if (clink.mock.calls.length > 0) closest = Math.min(closest, glassAt(sitter.view as CharacterActor).distanceTo(glassAt(walker.view as CharacterActor)));
      }
      expect(until()).toBe(true);
    };
    toast.begin([walker, sitter], plan);
    expect(toast.has(walker)).toBe(true);
    toast.raise([walker, sitter]);
    run(() => clink.mock.calls.length > 0);
    expect(Math.hypot(walker.at.x - sitter.at.x, walker.at.z - sitter.at.z)).toBeLessThan(1.1);
    run(() => closest < 0.13, 200);
    toast.end();
    run(() => !toast.isOn);
    expect(walker.at).toEqual({ x: PLACES[1].x, z: PLACES[1].z });
    expect(clink).toHaveBeenCalledOnce();
  });

  it('das Glas steht auf dem Tisch, solange er weg ist, und kommt danach zurück in die Hand', async () => {
    const stage = new THREE.Group();
    const walker = await guest('mia', 1, stage);
    const table = PLACES[1].table!;
    expect(walker.leave(false)).toBe(false);
    expect(walker.isHandling).toBe(true);
    for (let ms = 0; ms < 500; ms += 16) {
      walker.view.update(16);
      walker.tick(16, true);
    }
    const glass = stage.children.find((child) => child instanceof THREE.Mesh) as THREE.Mesh;
    expect(glass.position.toArray()).toEqual([table.x, table.y, table.z]);
    walker.moveTo({ x: 0, z: 2 }, 0);
    walker.settle();
    for (let ms = 0; ms < 500; ms += 16) walker.tick(16, true);
    expect(glass.parent?.name).toBe('hand_R');
  });
});
