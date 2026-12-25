import { describe, expect, it } from 'vitest';
import { PUB, clearance, findPath, type FloorPlan } from '../src/game/bar/floor';
import { KALLE, PLACES, footprint } from '../src/game/bar/guests';
import { BAR_PLACES, inReach } from '../src/game/bar/places';
import { layoutSigns, type Sign } from '../src/game/bar/signs';
import { headingTo } from '../src/game/bar/Walker';

const full: FloorPlan = { ...PUB, pillars: [...PUB.pillars, ...PLACES.map(footprint)] };
const stands = [...BAR_PLACES.map(({ id, stand }) => ({ id: id as string, stand })), ...[KALLE, ...PLACES].map((place, i) => ({ id: `gast ${i}`, stand: place.meet }))];

describe('Orte in der Bar', () => {
  it.each(stands)('$id ist auch bei vollem Haus genau zu erreichen', ({ stand }) => {
    expect(clearance(full, stand)).toBeGreaterThanOrEqual(0);
    const end = findPath(full, { x: 0.55, z: 2.45 }, stand).slice(-1)[0];
    expect(Math.hypot(end.x - stand.x, end.z - stand.z)).toBeLessThan(0.01);
  });

  it('hat vor sich, wovor man steht, aber nichts im Rücken', () => {
    const targets = BAR_PLACES.map(({ id, at, stand }) => ({ id, at, stand }));
    for (const { id, at, stand } of BAR_PLACES) {
      const yaw = headingTo(stand, at);
      expect(inReach(targets, stand, yaw)).toBe(id);
      expect(inReach(targets, stand, yaw + Math.PI)).not.toBe(id);
    }
    expect(inReach(targets, { x: 0.55, z: 2.45 }, -0.12)).toBeNull();
  });
});

describe('Schilder', () => {
  const size = () => ({ w: 80, h: 24 });
  const view = { w: 390, h: 800, top: 60 };
  const sign = (id: Sign['id'], x: number, y: number, far: number): Sign => ({ id, x, y, far });

  it('zeigt von zwei übereinander nur das nähere, außer das andere ist gemeint', () => {
    const signs = [sign('mia', 200, 300, 4), sign('heinz', 210, 305, 2)];
    expect(layoutSigns(signs, size, view).map(({ id }) => id)).toEqual(['heinz']);
    expect(layoutSigns([{ ...signs[0], says: 'Na?' }, signs[1]], size, view).map(({ id }) => id)).toEqual(['mia']);
    expect(layoutSigns(signs, size, view, 'mia').map(({ id }) => id)).toEqual(['mia']);
  });

  it('bleibt im Bild und unter der Kopfleiste', () => {
    const [left, high] = layoutSigns([sign('tuer', 5, 400, 1), sign('scheibe', 200, 30, 2)], size, view);
    expect(left).toEqual({ id: 'tuer', left: 8, top: 376 });
    expect(high.top).toBe(60);
    expect(layoutSigns([sign('tuer', -20, 400, 1)], size, view)).toEqual([]);
  });
});
