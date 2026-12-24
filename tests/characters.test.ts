import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FaceController } from '../src/game/characters/FaceController';
import { LOOKS } from '../src/game/characters/faceAtlas';
import { FIGURES } from '../src/game/characters/figures';
import { createFallbackBody, createFallbackClips } from '../src/game/characters/fallback';
import { joints } from '../src/game/characters/rig';
import { clipMs, CLIPS, releaseMs } from '../src/game/characters/timing';
import { CLIP_IDS, COLOUR_SLOTS, EXPRESSIONS } from '../src/game/characters/types';
import { scaleHips } from '../src/game/characters/CharacterLibrary';
import { mulberry } from './helpers';

const deg = (rad: number): number => THREE.MathUtils.radToDeg(rad);
const headRig = (): THREE.Object3D => {
  const root = new THREE.Object3D();
  for (const name of ['eye', 'lidUp', 'lidLow', 'brow']) {
    for (const side of ['R', 'L']) {
      const bone = new THREE.Object3D();
      bone.name = `${name}_${side}`;
      root.add(bone);
    }
  }
  return root;
};
const lid = (root: THREE.Object3D, side = 'R'): number => deg((root.getObjectByName(`lidUp_${side}`) as THREE.Object3D).rotation.x);

describe('Figuren', () => {
  it('haben vollständige Beschreibungen mit gültigen Farben', () => {
    for (const [id, spec] of Object.entries(FIGURES)) {
      expect(spec.id).toBe(id);
      expect(CLIP_IDS).toContain(spec.throwClip);
      for (const slot of ['skin', 'hair', 'iris', 'shirt', 'trousers', 'shoes'] as const) {
        expect(COLOUR_SLOTS).toContain(slot);
        expect(spec.palette[slot], `${id}.${slot}`).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('Farbfelder passen in die Tabelle des Shaders', () => {
    expect(COLOUR_SLOTS.length).toBeLessThanOrEqual(16);
    expect(EXPRESSIONS.length).toBe(16);
    expect(Object.keys(LOOKS).sort()).toEqual([...EXPRESSIONS].sort());
  });

  it('jedes Gelenk hat ein vorhandenes Elternteil, rechts und links sind gespiegelt', () => {
    for (const spec of Object.values(FIGURES)) {
      const list = joints(spec);
      const names = new Set<string>();
      for (const j of list) {
        if (j.parent !== null) expect(names.has(j.parent), `${j.name} → ${j.parent}`).toBe(true);
        names.add(j.name);
      }
      for (const j of list.filter((x) => x.name.endsWith('_R') && !x.name.startsWith('socket'))) {
        const twin = list.find((x) => x.name === j.name.replace(/_R$/, '_L'));
        expect(twin?.at[0], j.name).toBeCloseTo(-j.at[0], 6);
      }
    }
  });
});

describe('Bewegungen', () => {
  it('Loslassen liegt innerhalb des Wurfs und folgt dem Zeitfaktor', () => {
    for (const id of ['throwCalm', 'throwHard', 'throwLob'] as const) {
      expect(releaseMs(id)).toBeGreaterThan(200);
      expect(releaseMs(id)).toBeLessThan(clipMs(id));
      expect(releaseMs(id, 2)).toBeCloseTo(releaseMs(id) / 2, 6);
    }
    expect(Object.keys(CLIPS).sort()).toEqual([...CLIP_IDS].sort());
  });

  it('die Hüfte wandert bei langen Beinen mit, Drehungen bleiben', () => {
    const clip = new THREE.AnimationClip('x', 1, [
      new THREE.VectorKeyframeTrack('hips.position', [0], [0.1, 0.8, 0]),
      new THREE.QuaternionKeyframeTrack('hips.quaternion', [0], [0, 0, 0, 1])
    ]);
    const long = scaleHips(clip, 1.5);
    expect(long.tracks[0].values[1]).toBeCloseTo(1.2, 5);
    expect([...long.tracks[1].values]).toEqual([0, 0, 0, 1]);
    expect(clip.tracks[0].values[1]).toBeCloseTo(0.8, 5);
  });
});

describe('Ersatzfigur', () => {
  it('trägt Dart, Farbfelder und alle Bewegungen', () => {
    const body = createFallbackBody(FIGURES.kalle);
    expect(body.getObjectByName('socket_dart_R')).toBeDefined();
    const mesh = body.getObjectByName('geo_body') as THREE.SkinnedMesh;
    const slots = mesh.geometry.getAttribute('slot');
    expect(slots.count).toBe(mesh.geometry.getAttribute('position').count);
    for (let i = 0; i < slots.count; i += 1) expect(slots.getX(i)).toBeLessThan(COLOUR_SLOTS.length);
    const clips = createFallbackClips();
    expect(clips.map((c) => c.name).sort()).toEqual([...CLIP_IDS].sort());
    for (const clip of clips) {
      for (const track of clip.tracks) expect(body.getObjectByName(track.name.split('.')[0]), track.name).toBeDefined();
    }
  });
});

describe('Mimik', () => {
  it('schließt beim Blinzeln beide Lider und öffnet sie wieder', () => {
    const root = headRig();
    const face = new FaceController(root, { value: new THREE.Vector2() }, mulberry(4));
    const open = lid(root);
    let closed = open;
    for (let t = 0; t < 6500; t += 16) {
      face.update(16);
      closed = Math.max(closed, lid(root));
    }
    expect(closed).toBeGreaterThan(open + 25);
    face.update(400);
    expect(lid(root)).toBeLessThan(closed - 20);
  });

  it('Zwinkern schließt nur ein Auge', () => {
    const root = headRig();
    const face = new FaceController(root, { value: new THREE.Vector2() }, () => 0.5);
    face.set('wink');
    for (let i = 0; i < 40; i += 1) face.update(16);
    expect(Math.abs(lid(root, 'R') - lid(root, 'L'))).toBeGreaterThan(25);
  });

  it('ein gehaltener Ausdruck kehrt zum vorigen zurück', () => {
    const face = new FaceController(headRig(), { value: new THREE.Vector2() });
    face.set('focus');
    face.set('shocked', 300);
    expect(face.current).toBe('shocked');
    face.update(301);
    expect(face.current).toBe('focus');
  });

  it('die Augen drehen sich nie aus der Höhle', () => {
    const root = headRig();
    const face = new FaceController(root, { value: new THREE.Vector2() }, mulberry(9));
    for (const expression of EXPRESSIONS) {
      face.set(expression);
      for (const yaw of [-3, 0, 3]) {
        face.look(yaw, yaw);
        for (let i = 0; i < 30; i += 1) face.update(50);
        const eye = root.getObjectByName('eye_R') as THREE.Object3D;
        expect(Math.abs(deg(eye.rotation.y)), expression).toBeLessThan(44);
        expect(Math.abs(deg(eye.rotation.x)), expression).toBeLessThan(32);
      }
    }
  });
});
