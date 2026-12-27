import { describe, expect, it } from 'vitest';
import { spreadPins } from '../src/game/bar/planPins';
import { PLANS, TOWN_SPOTS, onPlan, onTown, type TownId } from '../src/game/bar/roomPlan';
import { SITES, type SiteId } from '../src/game/bar/sites';
import { planDe } from '../src/ui/texts/plan.de';

describe('Lageplan', () => {
  it.each(Object.keys(SITES) as SiteId[])('%s: jeder Ort und jeder Platz liegt auf dem Bild', (site) => {
    const { places, seats, host, plan } = SITES[site];
    const { minX, maxX, minZ, maxZ } = plan.area;
    const spots = [...places.map(({ at }) => at), ...[...seats, ...(host ? [host] : [])].map(({ x, z }) => ({ x, y: 1, z })), { x: minX, y: 0, z: minZ }, { x: maxX, y: 0, z: maxZ }];
    for (const spot of spots) {
      const { u, v } = onPlan(site, spot);
      expect(Math.min(u, v), JSON.stringify(spot)).toBeGreaterThan(0.02);
      expect(Math.max(u, v), JSON.stringify(spot)).toBeLessThan(0.98);
    }
    for (const { id } of places) expect(planDe.places[id].length, id).toBeGreaterThan(8);
  });

  it('weiter hinten liegt höher, weiter oben auch', () => {
    const { v } = onPlan('kneipe', { x: 0, z: 2 });
    expect(onPlan('kneipe', { x: 0, z: 1 }).v).toBeLessThan(v);
    expect(onPlan('kneipe', { x: 0, y: 1, z: 2 }).v).toBeLessThan(v);
  });

  it('jedes Haus steht im Bild und hat Namen und Satz', () => {
    for (const id of Object.keys(TOWN_SPOTS) as TownId[]) {
      const { u, v } = onTown(id);
      expect(Math.min(u, v, 1 - u, 1 - v), id).toBeGreaterThan(0.08);
      expect(planDe.town[id].every((text) => text.length > 5), id).toBe(true);
    }
  });

  it('eng stehende Nadeln rücken auseinander und bleiben im Bild', () => {
    for (const site of Object.keys(SITES) as SiteId[]) {
      // Schmalstes Handy, volles Haus, dazu man selbst mitten im Gedränge
      const size = { w: 280, h: 280 / PLANS[site].ratio };
      const { places, seats, host } = SITES[site];
      const wanted = [...places.map(({ at }) => at), ...[...seats, ...(host ? [host] : [])].slice(0, 7).map(({ x, z }) => ({ x, y: 1, z })), { x: seats[0].x, y: 1, z: seats[0].z }].map((spot) => {
        const { u, v } = onPlan(site, spot);
        return { x: u * size.w, y: v * size.h };
      });
      const pins = spreadPins(wanted, size, 44, 22);
      expect(spreadPins(wanted, size, 44, 22)).toEqual(pins);
      pins.forEach((a, i) => {
        expect(a.x >= 22 && a.x <= size.w - 22 && a.y >= 22 && a.y <= size.h - 22, `${site} ${i}`).toBe(true);
        pins.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y), site).toBeGreaterThan(40));
      });
    }
  });

  it('lässt freie Nadeln, wo sie sind', () => {
    const wanted = [{ x: 60, y: 60 }, { x: 200, y: 60 }];
    expect(spreadPins(wanted, { w: 300, h: 200 }, 44, 22)).toEqual(wanted);
  });
});
