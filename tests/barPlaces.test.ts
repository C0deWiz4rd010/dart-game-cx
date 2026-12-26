import { describe, expect, it } from 'vitest';
import { BODY_R, clearance, findPath, type FloorPlan } from '../src/game/bar/floor';
import { footprint } from '../src/game/bar/guests';
import { DUEL } from '../src/game/bar/oche';
import { hiddenAt } from '../src/game/album/coasters';
import { DECOR, withDecor } from '../src/game/bar/decor';
import { FINDS, PICK_M } from '../src/game/bar/finds';
import { inReach } from '../src/game/bar/places';
import { SITES, type SiteId } from '../src/game/bar/sites';
import { layoutSigns, type Sign } from '../src/game/bar/signs';
import { headingTo } from '../src/game/bar/Walker';

const START = { x: 0.55, z: 2.45 };

describe.each(Object.entries(SITES))('Orte: %s', (_, { plan, places, seats, host, door }) => {
  const full: FloorPlan = { ...plan, pillars: [...plan.pillars, ...seats.map(footprint)] };
  const people = [...(host ? [host] : []), ...seats];
  const stands = [
    ...places.map(({ id, stand }) => ({ id: id as string, stand })),
    ...people.map(({ meet }, i) => ({ id: `gast ${i}`, stand: meet })),
    { id: 'tür', stand: door.at }, { id: 'linie', stand: DUEL.self }, { id: 'gegner', stand: DUEL.rival }
  ];

  it.each(stands)('$id ist auch bei vollem Haus genau zu erreichen', ({ stand }) => {
    expect(clearance(full, stand)).toBeGreaterThanOrEqual(0);
    const end = findPath(full, START, stand).slice(-1)[0];
    expect(Math.hypot(end.x - stand.x, end.z - stand.z)).toBeLessThan(0.01);
  });

  it('hat vor sich, wovor man steht, aber nichts im Rücken', () => {
    const targets = places.map(({ id, at, stand }) => ({ id, at, stand }));
    for (const { id, at, stand } of places) {
      const yaw = headingTo(stand, at);
      expect(inReach(targets, stand, yaw)).toBe(id);
      expect(inReach(targets, stand, yaw + Math.PI)).not.toBe(id);
    }
    expect(inReach(targets, START, -0.12)).not.toBe('scheibe');
  });

  it('spricht an jedem Standpunkt den Richtigen an, auch wenn Gäste daneben sitzen', () => {
    const crowd = people.map((one, i) => ({ id: `gast ${i}`, at: one, stand: one.meet, person: true, along: 'along' in one ? (one.along as number) : 0 }));
    const all = [...places.map(({ id, at, stand }) => ({ id: id as string, at, stand })), ...crowd];
    for (const { id, at, stand } of all) expect(inReach(all, stand, headingTo(stand, at)), id).toBe(id);
    // Von der anderen Seite geht es auch, sofern man nah genug ist.
    const [guest] = crowd.slice(-1);
    const beside = { x: guest.stand.x + 0.1, z: guest.stand.z };
    expect(inReach(crowd, beside, headingTo(beside, guest.at))).toBe(guest.id);
  });

  it('lässt nicht gleich los, was man eben noch vor sich hatte', () => {
    const [{ id, at, stand }] = places;
    const away = { x: stand.x + 0.9, z: stand.z };
    const targets = [{ id, at, stand }];
    expect(inReach(targets, away, headingTo(away, at))).toBeNull();
    expect(inReach(targets, away, headingTo(away, at), id)).toBe(id);
  });

  it('niemand steht im anderen oder an der Wurflinie, und zu jedem steht man nah genug', () => {
    const spots = seats.map(footprint);
    spots.forEach((a, i) => {
      spots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r + BODY_R * 2));
      expect(Math.hypot(a.x - DUEL.self.x, a.z - DUEL.self.z)).toBeGreaterThan(a.r + BODY_R + 0.3);
    });
    for (const { x, z, meet } of people) expect(Math.hypot(meet.x - x, meet.z - z)).toBeLessThan(1.45);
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

describe('Versteckte Bierdeckel', () => {
  it('liegen dort, wo das Album sie verspricht, und man kommt nah genug heran', () => {
    expect(FINDS.map(({ id, site }) => [id, site]).sort()).toEqual((Object.keys(SITES) as SiteId[]).flatMap((site) => hiddenAt({}, site).map((id) => [id, site])).sort());
    for (const { id, site, at } of FINDS) {
      const { plan, door } = SITES[site];
      const decor = withDecor(plan, DECOR.filter((entry) => (entry.site ?? 'kneipe') === site));
      const spots = Array.from({ length: 625 }, (_, i) => ({ x: at.x + ((i % 25) - 12) * 0.05, z: at.z + (Math.floor(i / 25) - 12) * 0.05 }));
      const free = spots.filter((spot) => Math.hypot(spot.x - at.x, spot.z - at.z) <= PICK_M - 0.04 && clearance(decor, spot) >= 0);
      expect(free.length, id).toBeGreaterThan(0);
      expect(free.some((spot) => {
        const end = findPath(decor, door.at, spot).pop();
        return end !== undefined && Math.hypot(end.x - at.x, end.z - at.z) <= PICK_M;
      }), id).toBe(true);
    }
  });
});
