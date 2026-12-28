import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { UNLOCKS, buy, isUnlocked } from '../src/game/career/career';
import { ARM_FILES, AVATAR_COUNTS, DEFAULT_AVATAR, GUEST_AVATAR, armSpec, avatarOf, avatarSpec, pieceFiles } from '../src/game/characters/avatar';
import { buildAvatar, type Model } from '../src/game/characters/AvatarBuilder';
import { createFigureMaterials } from '../src/game/characters/materials';
import { GESTURE_IDS, winClip } from '../src/game/characters/gestures';
import { LOGOS } from '../src/game/characters/logos';
import { PLACES, SHEET } from '../src/game/characters/mergePieces';
import { COLOUR_SLOTS } from '../src/game/characters/types';
import { defaultSave, parseSave, type AvatarConfig, type SaveV2 } from '../src/game/save/schema';
import { avatarDe } from '../src/ui/texts/avatar.de';
import { careerDe } from '../src/ui/texts/career.de';

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const { head: HEADS, hair: HAIRS, outfit: OUTFITS, accessory: ACCESSORIES } = AVATAR_COUNTS;
const COMBOS = range(HEADS).flatMap((head) =>
  range(HAIRS).flatMap((hair) => range(OUTFITS).flatMap((outfit) => [null, ...range(ACCESSORIES)].map((accessory) => ({ head, hair, outfit, accessory, logo: 'pfeil' as string | null }))))
);
const FILES = [...new Set(COMBOS.flatMap((parts) => Object.values(pieceFiles(parts))).filter((file) => file !== null))].sort();
const bytes = (name: string): number => readFileSync(`public/assets/characters/${name}`).length;

const buffers = new Map<string, ArrayBuffer>();
/** Jeder Aufruf liefert ein frisches Modell, wie beim Laden im Spiel. */
const read = async (name: string): Promise<Model | null> => {
  const buffer = buffers.get(name);
  if (!buffer) return null;
  const { scene } = await new GLTFLoader().parseAsync(buffer.slice(0), '');
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry.hasAttribute('_slot')) child.geometry.setAttribute('slot', child.geometry.getAttribute('_slot'));
  });
  return { scene, maps: { normal: null, shade: null } };
};
const bodyOf = (model: Model | null): THREE.SkinnedMesh => model?.scene.getObjectByName('geo_body') as THREE.SkinnedMesh;

beforeAll(() => {
  for (const file of FILES) {
    const data = readFileSync(`public/assets/characters/${file}.glb`);
    buffers.set(file, data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  }
  // Ohne Zeichenfläche entstehen keine Karten, hier geht es nur um die Netze.
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});

describe('Avatar-Bausteine', () => {
  it('jede Datei liegt mit ihren Karten bereit und bleibt klein', () => {
    expect(FILES).toHaveLength(HEADS + HAIRS * 2 + OUTFITS + ACCESSORIES);
    for (const file of [...FILES, ...ARM_FILES]) {
      const size = bytes(`${file}.glb`) + bytes(`${file}-normal.webp`) + bytes(`${file}-farbe.webp`);
      expect(size, file).toBeLessThan(500 * 1024);
    }
  });

  it('alle teilen dasselbe Skelett, sonst griffen die Gewichte ins Leere', async () => {
    const bones = async (file: string): Promise<string[]> => bodyOf(await read(file)).skeleton.bones.map(({ name }) => name);
    const first = await bones(FILES[0]);
    for (const file of FILES) expect(await bones(file), file).toEqual(first);
  });

  it('Köpfe sind bis auf den Halsrand im Kragen geschlossen', async () => {
    for (const file of FILES.filter((name) => name.startsWith('avatar-kopf'))) {
      const { geometry } = bodyOf(await read(file));
      const at = geometry.getAttribute('position');
      const index = [...(geometry.index?.array ?? [])];
      // An Kartenkanten sind Punkte doppelt, deshalb zählt der Ort und nicht die Nummer.
      const spot = (i: number): string => [at.getX(i), at.getY(i), at.getZ(i)].map((value) => value.toFixed(5)).join();
      const edges = new Map<string, number[]>();
      for (let i = 0; i < index.length; i += 1) {
        const ends = [index[i], index[i % 3 === 2 ? i - 2 : i + 1]];
        const key = ends.map(spot).sort().join('|');
        edges.set(key, edges.has(key) ? [] : ends);
      }
      const rim = [...edges.values()].flat();
      expect(rim.length, file).toBeGreaterThan(0);
      for (const i of rim) expect(Math.abs(at.getX(i)), file).toBeLessThan(0.06);
    }
  });

  it('die Plätze auf der gemeinsamen Karte überschneiden sich nicht', () => {
    const spots = Object.values(PLACES);
    spots.forEach((a, i) => {
      expect(a.x + a.size).toBeLessThanOrEqual(SHEET.w);
      expect(a.y + a.size).toBeLessThanOrEqual(SHEET.h);
      for (const b of spots.slice(i + 1)) expect(a.x + a.size <= b.x || b.x + b.size <= a.x || a.y + a.size <= b.y || b.y + b.size <= a.y).toBe(true);
    });
  });

  it('jede Mischung wird ein Körper und ein Gesicht im Budget', async () => {
    // Alle 1.890 zu bauen dauert Minuten. Ein Teil wächst nicht durch ein anderes, deshalb genügt jedes Paar aus Frisur und Extra mit wechselndem Kopf und Outfit.
    const mixed = COMBOS.filter(({ head, hair, outfit, accessory }) => head === (hair + (accessory ?? 5)) % HEADS && outfit === (hair + 2 * (accessory ?? 5)) % OUTFITS);
    expect(mixed.length).toBe(HAIRS * (ACCESSORIES + 1));
    for (const parts of mixed) {
      const model = await buildAvatar(parts, read);
      const name = JSON.stringify(parts);
      const meshes: string[] = [];
      let triangles = 0;
      model?.scene.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        meshes.push(child.name);
        triangles += child.geometry.index.count / 3;
      });
      expect(meshes.sort(), name).toEqual(['geo_body', 'geo_face']);
      expect(triangles, name).toBeGreaterThan(5000);
      expect(triangles, name).toBeLessThan(11500);
      const { geometry } = bodyOf(model);
      const count = geometry.getAttribute('position').count;
      expect(Math.max(...(geometry.index as THREE.BufferAttribute).array), name).toBeLessThan(count);
      expect(Math.max(...geometry.getAttribute('slot').array), name).toBeLessThan(COLOUR_SLOTS.length);
    }
  }, 60000);

  it('unter der Kappe ragt keine Frisur oben heraus', async () => {
    const top = async (file: string): Promise<number> => {
      const mesh = bodyOf(await read(file));
      const p = new THREE.Vector3();
      mesh.updateWorldMatrix(true, true);
      return Math.max(...range(mesh.geometry.getAttribute('position').count).map((i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).y));
    };
    const cap = await top('avatar-zubehoer-1');
    for (const hair of range(HAIRS)) expect(await top(`avatar-haar-${hair}-kappe`), avatarDe.hairs[hair]).toBeLessThan(cap - 0.01);
  });

  it('fehlende Dateien: ohne Haare oder Extra geht es weiter, ohne Kopf oder Outfit kommt die Ersatzfigur', async () => {
    const parts = { head: 0, hair: 1, outfit: 2, accessory: 0, logo: null };
    const without = (missing: string) => (name: string) => (name === missing ? Promise.resolve(null) : read(name));
    expect(await buildAvatar(parts, without('avatar-haar-1'))).not.toBeNull();
    expect(await buildAvatar(parts, without('avatar-zubehoer-0'))).not.toBeNull();
    expect(await buildAvatar(parts, without('avatar-kopf-0'))).toBeNull();
    expect(await buildAvatar(parts, without('avatar-outfit-2'))).toBeNull();
  });

  it('das Logo kostet nur dann Dreiecke, wenn eines gewählt ist', async () => {
    const count = async (logo: string | null): Promise<number> => bodyOf(await buildAvatar({ head: 0, hair: 0, outfit: 0, accessory: null, logo }, read)).geometry.index?.count ?? 0;
    expect(await count(null)).toBeLessThan(await count('stern'));
    // Ein Name aus einer späteren Fassung darf nichts kaputt machen.
    expect(await count('gibt-es-nicht')).toBe(await count(null));
  });
});

describe('Avatar und Farben', () => {
  const other: AvatarConfig = { ...DEFAULT_AVATAR, colors: { skin: '#111111', hair: '#222222', top: '#333333', bottom: '#444444', accent: '#555555' } };

  it('andere Farben sind dieselbe Figur und derselbe Ärmel, also kein neues Modell', () => {
    expect(avatarSpec(other, 'right').id).toBe(avatarSpec(DEFAULT_AVATAR, 'right').id);
    expect(armSpec(other).id).toBe(armSpec(DEFAULT_AVATAR).id);
    expect(avatarSpec(other, 'right').palette).toMatchObject({ skin: '#111111', hair: '#222222', shirt: '#333333', trousers: '#444444', trim: '#555555', accent: '#555555' });
    expect(armSpec(other).palette.skin).toBe('#111111');
  });

  it('Umfärben ändert nur Werte im Shader', () => {
    const materials = createFigureMaterials(avatarSpec(DEFAULT_AVATAR, 'right').palette, { normal: null, shade: null }, null, false);
    const { version } = materials.body;
    materials.setColours(avatarSpec(other, 'right').palette);
    expect(materials.body.version).toBe(version);
  });

  it('jede andere Zusammenstellung hat eine eigene Kennung', () => {
    const ids = COMBOS.map((parts) => avatarSpec({ ...DEFAULT_AVATAR, ...parts }, 'right').id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('Avatar im Spielstand', () => {
  it('ohne Wahl gelten zwei verschiedene Voreinstellungen aus freien Teilen', () => {
    const { owner, guest, wallet } = parseSave(defaultSave()) as SaveV2;
    expect(owner.avatar).toBeNull();
    expect(avatarOf('owner', owner.avatar)).toEqual(DEFAULT_AVATAR);
    expect(avatarOf('guest', guest.avatar)).toEqual(GUEST_AVATAR);
    for (const { outfit, logo } of [DEFAULT_AVATAR, GUEST_AVATAR]) {
      expect(isUnlocked(wallet, `outfit:${outfit}`)).toBe(true);
      expect(LOGOS.map(({ id }) => id)).toContain(logo);
    }
  });

  it('jede Auswahl übersteht Speichern und Laden, Unsinn landet im erlaubten Bereich', () => {
    const save = defaultSave();
    save.owner.avatar = { ...GUEST_AVATAR, head: HEADS - 1, hair: HAIRS - 1, outfit: OUTFITS - 1, accessory: ACCESSORIES - 1, logo: 'flamme' };
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.owner.avatar).toEqual(save.owner.avatar);
    const wild = JSON.parse(JSON.stringify(save));
    Object.assign(wild.owner.avatar, { head: 99, hair: -4, outfit: 'x', accessory: 77 });
    const { head, hair, outfit, accessory } = parseSave(wild)?.owner.avatar as AvatarConfig;
    expect([head, hair, outfit, accessory]).toEqual([HEADS - 1, 0, 0, ACCESSORIES - 1]);
  });

  it('jeder Baustein hat einen Namen und jedes Outfit einen Ärmel', () => {
    expect([avatarDe.heads, avatarDe.hairs, avatarDe.outfits, avatarDe.accessories].map(({ length }) => length)).toEqual([HEADS, HAIRS, OUTFITS, ACCESSORIES]);
    expect(ARM_FILES).toHaveLength(OUTFITS);
  });

  it('jedes gesperrte Outfit lässt sich kaufen', () => {
    const save = defaultSave();
    save.career.tier = 'stadt';
    save.wallet.coins = 1000;
    const outfits = UNLOCKS.filter(({ id }) => id.startsWith('outfit:'));
    expect(outfits.map(({ id }) => id)).toEqual(range(OUTFITS).slice(1).map((n) => `outfit:${n}`));
    for (const { id, price } of outfits) {
      expect(isUnlocked(save.wallet, id)).toBe(false);
      const wallet = buy(save, id);
      expect(wallet).toEqual({ coins: 1000 - price, unlocked: [...save.wallet.unlocked, id] });
      expect(careerDe.unlockName(id)).toBe(avatarDe.outfits[Number(id.split(':')[1])]);
    }
  });
});

describe('Bilder im Editor', () => {
  it('gibt es zu jedem Teil', () => {
    const names = [
      ...Array.from({ length: AVATAR_COUNTS.head }, (_, i) => `kopf-${i}`),
      ...Array.from({ length: AVATAR_COUNTS.hair }, (_, i) => `haar-${i}`),
      ...Array.from({ length: AVATAR_COUNTS.outfit }, (_, i) => `outfit-${i}`),
      ...Array.from({ length: AVATAR_COUNTS.accessory }, (_, i) => `zubehoer-${i}`),
      'zubehoer-ohne'
    ];
    expect(names.filter((name) => !existsSync(`public/assets/portraits/teile/${name}.webp`))).toEqual([]);
  });
});

describe('Jubel', () => {
  it('hat für jeden Gegner eine Bewegung, die im Laden zu haben ist', () => {
    expect(UNLOCKS.filter(({ id }) => id.startsWith('geste:')).map(({ id }) => id.slice(6)).sort()).toEqual([...GESTURE_IDS].sort());
    expect(new Set(GESTURE_IDS.map(winClip)).size).toBe(7);
  });

  it('fällt bei unbekannter Kennung auf die Siegerfaust zurück', () => {
    for (const id of [null, undefined, 'toString', 'niemand']) expect(winClip(id)).toBe('win');
  });
});
