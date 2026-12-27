import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LEATHER_COINS, cardCoins } from '../src/game/career/career';
import { PLAYER_LEVELS, playerLevel, rpgOf } from '../src/game/rpg/player';
import { BET_BAND } from '../src/game/rpg/wear';
import { GIFTS, ROAD, WEAR_IDS, WEAR_KINDS, parseWear } from '../src/game/rpg/road';
import { FAME_RANKS } from '../src/game/rpg/fame';
import { emptyRpg, parseRpg } from '../src/game/rpg/state';
import { isOwned, riseOf, withHanded, withWear, wornOf } from '../src/game/rpg/wear';
import { LEVELS_PER_TALENT, talentPoints } from '../src/game/rpg/talents';
import { STYLE_LEVEL } from '../src/game/rpg/style';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import type { WearKind } from '../src/game/rpg/road';
import { roadDe } from '../src/ui/texts/road.de';

const at = (level: number): SaveV2 => ({ ...defaultSave(), rpg: emptyRpg(PLAYER_LEVELS[level - 1]) });

describe('Weg durch die Stufen', () => {
  it('jede Stufe von 2 bis 30 bringt etwas', () => {
    for (let level = 2; level <= 30; level += 1) {
      const reward = ROAD.get(level);
      expect(reward, `${level}`).toBeDefined();
      expect(roadDe.rewardOf(reward!)[0].length).toBeGreaterThan(2);
      expect(reward!.kind === 'talent').toBe(level % LEVELS_PER_TALENT === 0);
      expect(talentPoints(at(level).rpg!)).toBe([...ROAD].filter(([n, { kind }]) => kind === 'talent' && n <= level).length);
    }
    expect(ROAD.get(STYLE_LEVEL)).toEqual({ kind: 'style' });
  });

  it('alles zum Tragen ist genau auf einem Weg zu haben', () => {
    const paths = [...[...ROAD.values()].flatMap((reward) => ('id' in reward ? [`${reward.kind}:${reward.id}`] : [])), ...Object.keys(GIFTS).map((id) => `band:${id}`), `band:${BET_BAND}`, ...FAME_RANKS.flatMap(({ glow }) => (glow ? [`glow:${glow}`] : []))];
    expect(paths.sort()).toEqual(WEAR_KINDS.flatMap((kind) => WEAR_IDS[kind].map((id) => `${kind}:${id}`)).sort());
  });

  it('getragen wird nur, was einem gehört', () => {
    expect(wornOf(withWear(at(1), 'band', 'leder'))).toEqual({});
    const two = withWear(at(2), 'band', 'leder');
    expect(wornOf(two)).toEqual({ band: 'leder' });
    expect(wornOf(withWear(two, 'band', null))).toEqual({});
    expect(isOwned(at(30), 'band', 'mia')).toBe(false);
    expect(WEAR_IDS.band.filter((id) => isOwned(at(30), 'band', id))).toEqual(['leder', 'schweiss', 'uhr']);
    const friend = { ...at(1), album: { rivals: { mia: { met: 4, won: 3, lost: 1, high: 0, own: 0, stages: [3, 0, 0], rematches: 0 } } } } as unknown as SaveV2;
    expect(isOwned(friend, 'band', 'mia')).toBe(true);
  });

  it('feiert jeden Aufstieg einmal, auch mehrere auf einmal, und legt Neues in leere Plätze', () => {
    expect(riseOf(at(1))).toBeNull();
    const save = at(8);
    const rise = riseOf(save)!;
    expect([rise.from, rise.to, rise.rewards.map(([level]) => level), rise.before]).toEqual([1, 8, [2, 3, 4, 5, 6, 7, 8], null]);
    const done = withHanded(save, rise);
    expect(wornOf(done)).toEqual({ band: 'schweiss', entrance: 'gruss', sign: 'daumen' });
    expect(riseOf(done)).toBeNull();
    const later = { ...done, rpg: { ...done.rpg!, xp: PLAYER_LEVELS[8], skills: { ...done.rpg!.skills, auge: 5 } } };
    const next = riseOf(later)!;
    expect(next.before?.skills[0]).toBe(0);
    expect(next.after.skills[0]).toBe(2);
    expect(playerLevel(rpgOf(later)).level).toBe(9);
  });

  it('übersteht Speichern und Müll', () => {
    const done = withHanded(at(8), riseOf(at(8))!);
    expect(parseSave(JSON.parse(JSON.stringify(done)))?.rpg).toEqual(done.rpg);
    expect(parseWear({ band: 'gold', sign: 'rock', glow: 7 })).toEqual({ sign: 'rock' });
    expect(parseRpg({ handed: { level: 99, skills: 'x', average: 'y' } }).handed).toEqual({ level: 30, skills: [0, 0, 0, 0, 0, 0], average: null });
  });
});

describe('Armbänder', () => {
  const kit = async (): Promise<THREE.Group> => {
    const file = readFileSync('public/assets/baender/baender.glb');
    return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, '')).scene;
  };

  it('jedes ist da, hat ein Bild und bleibt klein', async () => {
    const scene = await kit();
    for (const id of WEAR_IDS.band) {
      const band = scene.getObjectByName(id!)!;
      let triangles = 0;
      band.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        triangles += node.geometry.index!.count / 3;
        expect(node.geometry.getAttribute('color')).toBeDefined();
        node.geometry.computeBoundingBox();
      });
      expect(triangles, id).toBeGreaterThan(200);
      expect(triangles, id).toBeLessThan(500);
      const size = new THREE.Box3().setFromObject(band).getSize(new THREE.Vector3());
      expect(size.x, id).toBeGreaterThan(0.08);
      expect(Math.max(size.x, size.z), id).toBeLessThan(0.11);
      expect(readFileSync(`public/assets/baender/${id}.webp`).length).toBeLessThan(6000);
    }
  });

  it('das Lederband bringt drei Münzen je Sieg und ändert keinen Wurf', () => {
    const save = at(2);
    const worn = withWear(save, 'band', 'leder');
    expect(cardCoins(worn, 'bruno', 1) - cardCoins(save, 'bruno', 1)).toBe(LEATHER_COINS);
  });
});

describe('Prüfung Phase 3', () => {
  it('ein zweiter Tab, der weiter ist, wird nicht zurückgesetzt', () => {
    const rise = riseOf(at(3))!;
    const ahead = withHanded(at(5), riseOf(at(5))!);
    expect(withHanded(ahead, rise)).toBe(ahead);
  });
});

describe('Man weiß immer, was man anlegt', () => {
  it('jedes Stück sagt, was es tut und woran man es merkt', () => {
    for (const [kind, items] of Object.entries(roadDe.names)) {
      for (const [id, [name, text]] of Object.entries(items)) {
        expect(text.length, name).toBeGreaterThan(8);
        expect(roadDe.noticed(kind as WearKind, id), name).toBeTruthy();
      }
    }
    // Was klingt oder etwas bringt, muss es auch sagen.
    expect(['leder', 'uhr', 'bruno', 'mia', 'rex'].map((id) => roadDe.noticed('band', id))).toEqual(['Bringt Münzen', 'Kann man hören', 'Kann man hören', 'Nur fürs Auge', 'Nur fürs Auge']);
    // Bei diesen beiden Auftritten jubelt der Raum.
    expect(['spot', 'neon'].map((id) => roadDe.noticed('entrance', id))).toEqual(['Kann man hören', 'Kann man hören']);
  });
});
