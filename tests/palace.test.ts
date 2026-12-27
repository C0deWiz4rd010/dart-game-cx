import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { pushOut } from '../src/game/bar/floor';
import { SITES, type SiteId } from '../src/game/bar/sites';
import { Walker } from '../src/game/bar/Walker';
import { callOf } from '../src/game/career/calls';
import { isStage, siteOpen, stageGuest, stageGuests } from '../src/game/career/venues';
import { FIGURES } from '../src/game/characters/figures';
import { defaultSave, type CareerState } from '../src/game/save/schema';
import { fitCamera } from '../src/game/three/cameraFit';
import { marchZ, viewOf } from '../src/game/three/shots';

const career = (part: Partial<CareerState>): CareerState => ({ ...defaultSave().career, ...part });

describe('Kronenpalast', () => {
  it('öffnet erst mit einem gewonnenen Stadtpokal', () => {
    expect(siteOpen(career({}), 'palast')).toBe(false);
    expect(siteOpen(career({ tier: 'stadt' }), 'palast')).toBe(false);
    expect(siteOpen(career({ tier: 'stadt', cupsWon: 1 }), 'palast')).toBe(true);
    expect((['kneipe', 'spielhalle'] as const).every((id) => siteOpen(career({}), id))).toBe(true);
  });

  it('auf der Bühne stehen lauter verschiedene Leute mit eigener Figur', () => {
    const guests = stageGuests(career({ cupsWon: 1 }), 'palast');
    expect(new Set(guests.map(({ baseId }) => baseId)).size).toBe(guests.length);
    expect(guests.length).toBeLessThanOrEqual(SITES.palast.seats.length);
    for (const { baseId } of guests) {
      expect(baseId in FIGURES).toBe(true);
      expect(stageGuest(career({ cupsWon: 1 }), 'palast', baseId as keyof typeof FIGURES)?.baseId).toBe(baseId);
    }
    expect((Object.keys(SITES) as SiteId[]).filter(isStage)).toEqual(['halle', 'palast']);
  });

  it('verspricht niemandem ein Match, das es dort nicht gibt', () => {
    const save = defaultSave();
    for (const id of ['kron', 'violetta', 'buchhalter', 'scheibe'] as const) expect(callOf(save, 'palast', id)).toBeNull();
  });

  it('von der Umkleide führt ein Weg auf die Bühne und bis ans Ende des Laufstegs', () => {
    const { plan, door, places } = SITES.palast;
    const walker = new Walker(plan, door.at, door.heading);
    for (const id of ['laufsteg', 'koffer', 'scheibe'] as const) {
      const place = places.find((one) => one.id === id);
      if (!place) throw new Error(id);
      expect(pushOut(plan, place.stand), id).toEqual(place.stand);
      walker.goTo(place.stand);
      for (let i = 0; i < 2400 && walker.isBusy; i += 1) walker.step(1000 / 60);
      expect(Math.hypot(walker.at.x - place.stand.x, walker.at.z - place.stand.z), id).toBeLessThan(0.1);
    }
  });

  it('beim Einmarsch bleibt jedes Gesicht im Bild', () => {
    for (const { height, hand } of Object.values(FIGURES)) {
      for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1280, 800]]) {
        for (const drift of [0, 0.5, 1]) {
          const { eye, target, tangents } = viewOf({ kind: 'march', who: 'rival', ms: 1000 }, { heightM: height, side: hand === 'left' ? -1 : 1 }, drift);
          const free = { x: 0, y: 60, w, h: h - 60 };
          const fit = fitCamera({ canvasW: w, canvasH: h, free, marginPx: 8, tangents });
          if (!fit) throw new Error('kein Platz');
          const camera = new PerspectiveCamera(fit.fovDeg, w / h, 0.05, 20);
          camera.setViewOffset(w, h, fit.offsetX, fit.offsetY, w, h);
          camera.position.set(eye.x, eye.y, eye.z);
          camera.lookAt(target.x, target.y, target.z);
          camera.updateMatrixWorld();
          const at = new Vector3(0, height, marchZ(drift)).project(camera);
          expect(Math.abs(at.x)).toBeLessThan(1);
          expect(((1 - at.y) / 2) * h, `${w} ${height} ${drift}`).toBeGreaterThan(free.y);
        }
      }
    }
  });
});
