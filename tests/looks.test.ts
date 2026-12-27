import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AVATAR_COUNTS } from '../src/game/characters/avatar';
import { LOGOS } from '../src/game/characters/logos';
import { LOOKS, rollLook } from '../src/game/characters/looks';
import { SKILL_LEVELS } from '../src/game/rpg/player';
import { emptyRpg } from '../src/game/rpg/state';
import { WEAR_IDS } from '../src/game/rpg/road';
import { practised } from '../src/ui/skillWeb';
import { avatarDe } from '../src/ui/texts/avatar.de';
import { mulberry } from './helpers';

const light = (hex: string): number => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).reduce((sum, v, i) => sum + v * [0.3, 0.59, 0.11][i], 0);

describe('Gewürfelte Figuren', () => {
  it('jeder Typ besteht aus vorhandenen Teilen und hat einen Namen', () => {
    const logos = LOGOS.map(({ id }) => id);
    for (const look of LOOKS) {
      expect(avatarDe.looks[look.id], look.id).toBeTruthy();
      for (const [key, count] of Object.entries(AVATAR_COUNTS)) {
        for (const part of look[key as keyof typeof AVATAR_COUNTS]) expect(part === null || (part >= 0 && part < count), `${look.id} ${key}`).toBe(true);
      }
      for (const logo of look.logo) expect(logo === null || logos.includes(logo), look.id).toBe(true);
    }
  });

  it('Oberteil, Hose und Akzent heben sich voneinander ab', () => {
    for (const { id, paint } of LOOKS) {
      for (const [top, bottom, accent] of paint) {
        expect(Math.abs(light(top) - light(accent)), `${id} ${top} ${accent}`).toBeGreaterThan(18);
        expect(top, id).not.toBe(bottom);
      }
    }
  });

  it('nur eigene Outfits, und fünfmal hintereinander kommt immer ein anderer Typ', () => {
    const random = mulberry(7);
    const seen: string[] = [];
    for (let i = 0; i < 200; i += 1) {
      const { avatar, look } = rollLook((outfit) => outfit === 0 || outfit === 3, random);
      expect([0, 3]).toContain(avatar.outfit);
      expect(seen.slice(-5)).not.toContain(look.id);
      seen.push(look.id);
    }
    expect(new Set(seen).size).toBe(LOOKS.length);
  });
});

describe('Spielerbogen', () => {
  it('jedes Handzeichen und jeder Auftritt hat ein Bild', () => {
    for (const kind of ['sign', 'entrance'] as const) {
      for (const id of ['ohne', ...WEAR_IDS[kind]]) expect(existsSync(`public/assets/zeichen/${kind}-${id}.webp`), id).toBe(true);
    }
  });

  it('die gestrichelte Linie wächst mit jeder Übung und bleibt im Diagramm', () => {
    let last = -1;
    for (let points = 0; points <= SKILL_LEVELS[6] + 5; points += 1) {
      const rpg = { ...emptyRpg(), skills: { ...emptyRpg().skills, ruhe: points } };
      const now = practised(rpg, 'ruhe');
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now).toBeLessThanOrEqual(6);
      last = now;
    }
    expect(last).toBe(6);
  });
});
