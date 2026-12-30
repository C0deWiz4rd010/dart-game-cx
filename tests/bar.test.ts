import { describe, expect, it } from 'vitest';
import { FollowCamera, fovOf, turnOf } from '../src/game/bar/camera';
import { BODY_R, PUB, clearance, findPath, isStraight, pushOut, untilWall, type FloorPlan, type Spot } from '../src/game/bar/floor';
import { DECOR, withDecor } from '../src/game/bar/decor';
import { footprint } from '../src/game/bar/guests';
import { SITES } from '../src/game/bar/sites';
import { TapGesture, pickTarget } from '../src/game/bar/TapGesture';
import { Stroll } from '../src/game/bar/Stroll';
import { WALK_SPEED, Walker, angleTo, headingTo } from '../src/game/bar/Walker';
import { readFileSync } from 'node:fs';
import { mulberry } from './helpers';

const randomSpot = (random: () => number, plan: FloorPlan): Spot => {
  for (;;) {
    const at = { x: -4.3 + random() * 8.6, z: random() * 4.7 };
    if (clearance(plan, at) >= 0.001) return at;
  }
};

describe('Grundriss der Kneipe', () => {
  it('schiebt eine Figur aus jedem Hindernis und jeder Wand heraus', () => {
    const random = mulberry(5);
    for (let i = 0; i < 400; i += 1) {
      const at = pushOut(PUB, { x: -6 + random() * 12, z: -2 + random() * 9 });
      expect(clearance(PUB, at)).toBeGreaterThan(-1e-5);
    }
  });

  it('findet von überall nach überall einen Weg, der nirgends anstößt', () => {
    const random = mulberry(11);
    for (let i = 0; i < 60; i += 1) {
      const [from, to] = [randomSpot(random, PUB), randomSpot(random, PUB)];
      const path = findPath(PUB, from, to);
      expect(path[path.length - 1]).toEqual(to);
      [from, ...path].slice(0, -1).forEach((at, k) => expect(isStraight(PUB, at, path[k])).toBe(true));
    }
  });

  it('geht bei verstelltem Ziel so nah heran, wie es geht', () => {
    // Hinter der Theke, mitten im Tisch und hinter der Wand
    for (const to of [{ x: 0, z: 5.7 }, { x: 2.75, z: 3.55 }, { x: -9, z: 2 }, { x: -3.2, z: 0.2 }, { x: 2.15, z: 0.2 }]) {
      const path = findPath(PUB, { x: 0, z: 2 }, to);
      const end = path[path.length - 1];
      expect(clearance(PUB, end)).toBeGreaterThanOrEqual(0);
      expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(to.x < -4.3 ? 5.4 : to.z > 5 ? 1.7 : 0.9);
    }
  });
});

describe('Gehen', () => {
  const run = (walker: Walker, ms: number, each: () => void = () => undefined): void => {
    for (let t = 0; t < ms; t += 16) {
      walker.step(16);
      each();
    }
  };

  it('kommt an, ohne je anzustoßen, und schaut dann in die gewünschte Richtung', () => {
    const random = mulberry(3);
    for (let i = 0; i < 25; i += 1) {
      const walker = new Walker(PUB, randomSpot(random, PUB), random() * 6);
      const to = randomSpot(random, PUB);
      walker.goTo(to, 1);
      run(walker, 14000, () => expect(walker.clearance).toBeGreaterThan(-0.005));
      expect(Math.hypot(walker.at.x - to.x, walker.at.z - to.z)).toBeLessThan(0.05);
      expect(Math.abs(angleTo(walker.heading, 1))).toBeLessThan(0.05);
      expect(walker.gait).toBe('stand');
      expect(walker.isBusy).toBe(false);
    }
  });

  it('kommt mit gehaltener Taste nirgends durch, auch nicht bei Rucklern', () => {
    const random = mulberry(8);
    const walker = new Walker(PUB, { x: 0, z: 2 }, 0);
    for (let i = 0; i < 400; i += 1) {
      if (i % 12 === 0) walker.steer(random() * 6.28);
      walker.step(i % 7 === 0 ? 240 : 16 + random() * 60);
      expect(walker.clearance).toBeGreaterThan(-0.03);
    }
  });

  it('läuft nicht auf der Stelle gegen eine Wand', () => {
    const walker = new Walker(PUB, { x: 0, z: 1 }, Math.PI);
    walker.steer(Math.PI);
    run(walker, 3000);
    expect(walker.gait).toBe('stand');
  });

  it('gleitet an einer Wand entlang, statt daran festzukleben', () => {
    for (const degrees of [30, 45, 60]) {
      const heading = (degrees * Math.PI) / 180;
      const walker = new Walker(PUB, { x: -3, z: 0.6 }, Math.PI - heading);
      walker.steer(Math.PI - heading);
      run(walker, 1200);
      const from = walker.at.x;
      run(walker, 1000);
      expect(walker.at.x - from).toBeGreaterThan(WALK_SPEED * Math.sin(heading) * 0.85);
      expect(walker.gait).toBe('walk');
    }
  });

  it('schaut den Gast auch an, wenn der Platz vor ihm verstellt ist', () => {
    const mia = { x: 2.1, z: 3.28 };
    const plan = { ...PUB, pillars: [...PUB.pillars, { ...mia, r: 0.27 }] };
    const walker = new Walker(plan, { x: 3.92, z: 3.76 }, 0);
    walker.goTo({ x: 3.02, z: 3.52 }, mia);
    run(walker, 9000);
    expect(walker.isBusy).toBe(false);
    expect(Math.abs(angleTo(walker.heading, headingTo(walker.at, mia)))).toBeLessThan(0.03);
  });

  it('nimmt bei einem Tipp hinter die Wand den Punkt davor', () => {
    // Von der Wurflinie schräg zur Theke, der Strahl endet sonst weit hinter dem Regal.
    const spot = untilWall(PUB, { x: 0.8, z: 0.4 }, -0.35, Infinity);
    expect(spot.z).toBeCloseTo(PUB.area.maxZ - BODY_R, 5);
    expect(spot.x).toBeCloseTo(0.8 - Math.tan(0.35) * (spot.z - 0.4), 5);
    expect(untilWall(PUB, { x: 0, z: 1 }, 0, 1.5).z).toBeCloseTo(2.5, 5);
    // Kamera vor der Theke, Blick zur Theke: nicht weiter hinaus.
    expect(untilWall(PUB, { x: 0, z: 4.6 }, 0, Infinity).z).toBeCloseTo(PUB.area.maxZ - BODY_R, 5);
    // Kamera dicht an der Seitenwand, Blick leicht zu ihr hin: voraus, nicht zurück unter die Kamera.
    for (const side of [-1, 1]) {
      const along = untilWall(PUB, { x: 4 * side, z: 4.1 }, Math.PI - 0.05 * side, 3.2);
      expect(along.z).toBeCloseTo(4.1 - 3.2 * Math.cos(0.05), 5);
      expect(Math.abs(along.x)).toBeCloseTo(PUB.area.maxX - BODY_R, 5);
    }
  });

  it('dreht sich erst um und erreicht dann das volle Tempo', () => {
    const walker = new Walker(PUB, { x: 0, z: 0.5 }, Math.PI);
    walker.goTo({ x: 0, z: 3.8 });
    walker.step(16);
    expect(walker.gait).toBe('turn');
    let top = 0;
    run(walker, 6000, () => (top = Math.max(top, walker.speed)));
    expect(top).toBeCloseTo(WALK_SPEED, 1);
  });

  it('weicht einem neuen Gast aus, der im Weg steht', () => {
    const walker = new Walker(PUB, { x: 0, z: 0.5 }, 0);
    walker.goTo({ x: 0, z: 3.8 });
    run(walker, 600);
    const plan = { ...PUB, pillars: [...PUB.pillars, { x: 0, z: 2.4, r: 0.28 }] };
    walker.setPlan(plan);
    run(walker, 9000, () => expect(clearance(plan, walker.at)).toBeGreaterThan(-0.005));
    expect(walker.at.z).toBeCloseTo(3.8, 1);
  });

  it('springt bei weniger Bewegung gleich ans Ziel', () => {
    const walker = new Walker(PUB, { x: 0, z: 0.5 }, 0);
    walker.jumpTo({ x: 1.5, z: 3 }, 2);
    expect(walker.at).toEqual({ x: 1.5, z: 3 });
    expect(walker.heading).toBe(2);
    expect(walker.isBusy).toBe(false);
  });
});

describe('Reisen in einen anderen Raum', () => {
  it('stellt einen an die Tür, egal wo man im alten Raum stand, und von dort kommt man überallhin', () => {
    for (const [id, site] of Object.entries(SITES)) {
      const base = withDecor(site.plan, DECOR.filter((entry) => entry.site === id));
      const plan = { ...base, pillars: [...base.pillars, ...site.seats.map(footprint)] };
      const { at, heading } = site.door;
      expect(clearance(plan, at), id).toBeGreaterThan(0.1);
      // Diese Stelle aus der Kneipe liegt in der Spielhalle in einer Nische hinter dem Tisch.
      for (const from of [{ x: -1.8, z: 4.1 }, { x: 2.7, z: 3.2 }, { x: -9, z: 0.9 }]) {
        const walker = new Walker(plan, from, 0);
        walker.place(at, heading);
        expect(walker.at, id).toEqual(at);
        expect(walker.heading).toBe(heading);
      }
      const walker = new Walker(plan, at, heading);
      for (const { id: place, stand } of site.places) expect(walker.reaches(stand), `${id} ${place}`).toBe(true);
      for (const { meet } of site.seats) expect(walker.reaches(meet), id).toBe(true);
    }
  });

  it('merkt, wenn man eingeschlossen ist', () => {
    const plan = { ...SITES.spielhalle.plan, pillars: [...SITES.spielhalle.plan.pillars, ...SITES.spielhalle.seats.map(footprint)] };
    const nook = { x: -1.7, z: 3.82 };
    expect(new Walker(plan, nook, 0).reaches(SITES.spielhalle.door.at)).toBe(true);
    // Setzt sich noch jemand an den runden Tisch, ist der Winkel dahinter zu.
    plan.pillars.push(footprint({ x: -1.42, z: 3.45, heading: -2.76, pose: 'sit', meet: nook }));
    expect(new Walker(plan, { x: -1.7, z: 3.82 }, 0).reaches(SITES.spielhalle.door.at)).toBe(false);
  });
});

describe('Kamera in der Bar', () => {
  it('behält an der Musikbox und an Wänden Abstand, solange hinter der Figur Platz ist', () => {
    const DEG = Math.PI / 180;
    for (const [x, z, from, to] of [[2.15, 0.8, 262, 282], [1.45, 0.6, 172, 188], [3.7, 2, 172, 192], [-3.7, 2, 168, 188]]) {
      let last: number | null = null;
      for (let yaw = from; yaw <= to; yaw += 0.5) {
        const camera = new FollowCamera(yaw * DEG);
        const { eye, showsSelf } = camera.place({ x, z }, 1.4, 1.78, 16);
        const far = Math.hypot(eye.x - x, eye.z - z);
        expect(showsSelf, `${x} ${z} ${yaw}`).toBe(true);
        if (last !== null) expect(Math.abs(far - last)).toBeLessThan(0.35);
        last = far;
      }
    }
  });

  it('steckt nie in einer Tischplatte, auch nicht beim Blick nach oben', () => {
    const random = mulberry(8);
    const camera = new FollowCamera(0);
    for (let i = 0; i < 6000; i += 1) {
      camera.turn((random() - 0.5) * 3, (random() - 0.4) * 0.8);
      const { eye } = camera.place(pushOut(PUB, { x: -4 + random() * 8, z: 0.4 + random() * 4 }), 1.4, 1.78, 16);
      for (const [x, z, r, low, high] of [[-3.2, 0.98, 0.31, 0.69, 0.92], [-2.75, 3.55, 0.345, 1.04, 1.28], [2.75, 3.55, 0.345, 1.04, 1.38]]) {
        expect(Math.hypot(eye.x - x, eye.z - z) < r && eye.y > low && eye.y < high).toBe(false);
      }
    }
  });

  it('steckt auch nicht in der Musikbox oder der Lampe über dem Stammtisch', () => {
    const random = mulberry(33);
    const camera = new FollowCamera(0);
    for (let i = 0; i < 4000; i += 1) {
      camera.turn((random() - 0.5) * 2, (random() - 0.5) * 0.8);
      const near = i % 2 ? { x: 1.2 + random() * 1.8, z: 0.8 + random() * 0.6 } : { x: -4 + random() * 1.8, z: 0.8 + random() * 1.2 };
      const { eye } = camera.place(pushOut(PUB, near), 1.4, 1.78, 16);
      expect(eye.x > 1.72 && eye.x < 2.58 && eye.y < 1.45 && eye.z < 0.52).toBe(false);
      expect(Math.hypot(eye.x + 3.2, eye.z - 0.98) < 0.18 && eye.y > 2.1).toBe(false);
    }
  });

  it('steckt nie in einer Wand, der Theke oder einer Lampe', () => {
    const random = mulberry(21);
    for (const aspect of [0.46, 1.78]) {
      const camera = new FollowCamera(0);
      for (let i = 0; i < 3000; i += 1) {
        camera.turn((random() - 0.5) * 2, (random() - 0.5) * 0.8);
        const { eye } = camera.place(randomSpot(random, PUB), 1.4, aspect, 16);
        expect(Math.abs(eye.x)).toBeLessThan(4.2);
        expect(eye.y).toBeGreaterThan(0.3);
        expect(eye.y).toBeLessThan(2.65);
        expect(eye.z).toBeGreaterThan(0.1);
        expect(eye.z).toBeLessThan(4.7);
      }
    }
  });

  it('blendet die Figur aus, wenn sie der Kamera zu nah kommt', () => {
    const camera = new FollowCamera(0);
    expect(camera.place({ x: 0, z: 3 }, 1.4, 1.78, 16).showsSelf).toBe(true);
    // Mit dem Rücken zur Theke ist hinter der Figur kein Platz.
    camera.yaw = Math.PI;
    expect(camera.place({ x: 0, z: 4.3 }, 1.4, 1.78, 16).showsSelf).toBe(false);
  });

  it('dreht sich hinter die gehende Figur, aber nicht gegen den Finger', () => {
    const camera = new FollowCamera(0);
    camera.turn(0.5, 0);
    camera.follow(500, 2, true);
    expect(camera.yaw).toBeCloseTo(0.5, 5);
    for (let i = 0; i < 300; i += 1) camera.follow(16, 2, true);
    expect(camera.yaw).toBeCloseTo(2, 1);
  });

  it('steht im Gespräch weiter seitlich', () => {
    const camera = new FollowCamera(0);
    camera.talking = true;
    camera.snap(1);
    expect(camera.yaw).toBeGreaterThan(1.2);
  });

  it('zeigt im Hochformat mehr', () => {
    expect(fovOf(0.46)).toBeGreaterThan(fovOf(1.78));
  });
});

describe('Laufruhe', () => {
  const DT = 1000 / 60;
  /** Geht mit wechselnder Richtung durch einen Raum und liefert je Bild, wie stark sich das Tempo ändert, in Millimetern. */
  const jolts = (id: keyof typeof SITES, seed: number): { eye: number[]; body: number[] } => {
    const site = SITES[id];
    const stroll = new Stroll({ ...site.plan, pillars: [...site.plan.pillars, ...site.seats.slice(0, 5).map(footprint)] }, site.door.at, site.door.heading);
    stroll.look.furnish(site.view, []);
    stroll.place(site.door.at, site.door.heading);
    const random = mulberry(seed);
    const [eyes, bodies]: { x: number; y: number; z: number }[][] = [[], []];
    for (let i = 0; i < 1500; i += 1) {
      if (i % 40 === 0) stroll.keys = { ahead: random() * 2 - 0.7, side: random() * 2 - 1, turn: Math.round(random() * 2 - 1) * 0.6, run: random() > 0.5 };
      stroll.step(DT, false);
      eyes.push(stroll.look.place(stroll.walker.at, 1.5, 0.55, DT).eye);
      bodies.push({ ...stroll.walker.at, y: 0 });
    }
    const jerk = (list: typeof eyes): number[] => list.slice(2).map((p, i) => Math.hypot(p.x - 2 * list[i + 1].x + list[i].x, p.y - 2 * list[i + 1].y + list[i].y, p.z - 2 * list[i + 1].z + list[i].z) * 1000);
    return { eye: jerk(eyes), body: jerk(bodies) };
  };

  it('weder Kamera noch Figur springen, egal wie man durch die Räume läuft', () => {
    for (const id of Object.keys(SITES) as (keyof typeof SITES)[]) {
      const [eye, body] = [1, 2, 3].map((seed) => jolts(id, seed)).reduce<[number[], number[]]>(([a, b], next) => [[...a, ...next.eye], [...b, ...next.body]], [[], []]);
      // Vorher sprang die Kamera um bis zu zwei Meter.
      expect(Math.max(...eye), id).toBeLessThan(60);
      expect(eye.filter((mm) => mm > 12).length / eye.length, id).toBeLessThan(0.02);
      expect(Math.max(...body), id).toBeLessThan(12);
    }
  });

  it('dreht sich mit Anlauf und läuft weich aus', () => {
    const walker = new Walker(PUB, { x: 0, z: 2 }, 0);
    walker.steer(2.4);
    let [last, spin, most] = [0, 0, 0];
    for (let i = 0; i < 60; i += 1) {
      walker.step(DT);
      const now = angleTo(last, walker.heading);
      most = Math.max(most, Math.abs(now - spin));
      [last, spin] = [walker.heading, now];
    }
    expect(walker.heading).toBeCloseTo(2.4, 1);
    // Früher ging sie von null auf 7 Grad je Bild.
    expect((most * 180) / Math.PI).toBeLessThan(2.5);
  });

  it('sucht nur dann einen neuen Weg, wenn der alte verstellt ist', () => {
    const walker = new Walker(PUB, { x: 0, z: 0.5 }, 0);
    walker.goTo({ x: 0, z: 3.8 });
    const way = (): unknown => (walker as unknown as { path: unknown }).path;
    const first = way();
    walker.setPlan({ ...PUB, pillars: [...PUB.pillars, { x: -3, z: 2.2, r: 0.28 }] });
    expect(way()).toBe(first);
    walker.setPlan({ ...PUB, pillars: [...PUB.pillars, { x: 0, z: 2.4, r: 0.28 }] });
    expect(way()).not.toBe(first);
  });
});

describe('Gehen mit Tasten', () => {
  const hold = (stroll: Stroll, ahead: number, side: number, ms: number): void => {
    stroll.keys = { ahead, side, turn: 0 };
    for (let t = 0; t < ms; t += 16) stroll.step(16, false);
  };

  it('seitwärts geht seitwärts und nicht im Kreis', () => {
    const stroll = new Stroll(PUB, { x: 1.5, z: 2 }, 0);
    hold(stroll, 0, 1, 2000);
    expect(stroll.look.yaw).toBeCloseTo(0, 5);
    expect(stroll.walker.at.x).toBeLessThan(-0.3);
    expect(stroll.walker.at.z).toBeCloseTo(2, 1);
  });

  it('rückwärts und loslassen dreht den Blick nicht um', () => {
    const stroll = new Stroll(PUB, { x: 0, z: 3.4 }, 0);
    hold(stroll, -1, 0, 800);
    hold(stroll, 0, 0, 3000);
    expect(stroll.look.yaw).toBeCloseTo(0, 5);
    expect(stroll.walker.at.z).toBeLessThan(3);
  });

  it('mit Umschalttaste geht es schneller, mit halbem Daumenknopf langsamer', () => {
    const far = (ahead: number, run: boolean): number => {
      const stroll = new Stroll(PUB, { x: 0, z: 0.8 }, 0);
      stroll.keys = { ahead, side: 0, turn: 0, run };
      for (let t = 0; t < 900; t += 16) stroll.step(16, false);
      return stroll.walker.at.z - 0.8;
    };
    expect(far(1, true)).toBeGreaterThan(far(1, false) * 1.3);
    expect(far(0.5, false)).toBeLessThan(far(1, false) * 0.7);
  });

  it('das Mausrad reicht bis zur eigenen Sicht und wieder zurück', () => {
    const look = new FollowCamera(0);
    const eye = (): ReturnType<FollowCamera['place']> => {
      for (let i = 0; i < 200; i += 1) look.place({ x: 0, z: 2.4 }, 1.4, 1.6, 16);
      return look.place({ x: 0, z: 2.4 }, 1.4, 1.6, 16);
    };
    expect(eye().showsSelf).toBe(true);
    for (let i = 0; i < 12; i += 1) look.zoom(0.88);
    expect(eye().showsSelf).toBe(false);
    for (let i = 0; i < 12; i += 1) look.zoom(1.14);
    expect(eye().showsSelf).toBe(true);
  });

  it('herauszoomen holt die Kamera nie näher heran', () => {
    for (const pitch of [0.42, 0.3, 0, -0.5]) {
      const look = new FollowCamera(0);
      look.pitch = pitch;
      const at = { x: 0, z: 3.2 };
      const far = (): number => {
        const { eye } = look.place(at, 1.38, 1.7, 16);
        return Math.hypot(eye.x - at.x, eye.y - 1.44, eye.z - at.z);
      };
      for (let i = 0; i < 100; i += 1) far();
      let last = far();
      for (let step = 0; step < 6; step += 1) {
        look.zoom(1.08);
        expect(far()).toBeGreaterThan(last - 0.03);
        for (let i = 0; i < 60; i += 1) last = far();
      }
    }
  });

  it('der Blick geht dorthin, wohin man zieht, und lässt sich umkehren', () => {
    const look = new FollowCamera(0);
    const ahead = (): { x: number; y: number } => {
      const { eye, target } = look.place({ x: 0, z: 2.4 }, 1.4, 1.6, 16);
      return { x: target.x - eye.x, y: target.y - eye.y };
    };
    const before = ahead();
    const { yaw, pitch } = turnOf({ x: 60, y: 40 }, 1200, {});
    look.drag(yaw, pitch);
    for (let i = 0; i < 60; i += 1) look.glide(16, false);
    // Beim Blick zur Theke liegt rechts die negative Seite.
    expect(ahead().x).toBeLessThan(before.x - 0.1);
    expect(ahead().y).toBeLessThan(before.y - 0.05);
    expect(look.yaw).toBeCloseTo(yaw, 3);
    const flipped = turnOf({ x: 60, y: 40 }, 1200, { flipX: true, flipY: true, lookSpeed: 2 });
    expect([flipped.yaw, flipped.pitch]).toEqual([-2 * yaw, -2 * pitch]);
  });

  it('am Anschlag klebt der Blick nicht fest', () => {
    const look = new FollowCamera(0);
    look.drag(0, -5);
    for (let i = 0; i < 60; i += 1) look.glide(16, false);
    const low = look.pitch;
    look.drag(0, 0.1);
    for (let i = 0; i < 60; i += 1) look.glide(16, false);
    expect(look.pitch).toBeCloseTo(low + 0.1, 3);
  });

  it('dreht sich auf der Stelle zu dem hin, was sie anspricht', () => {
    const stroll = new Stroll(PUB, { x: 0, z: 2 }, 0);
    stroll.keys = { ahead: 1, side: 0, turn: 0 };
    for (let t = 0; t < 400; t += 16) stroll.step(16, false);
    const { z } = stroll.walker.at;
    stroll.face({ x: 2, z });
    let arrived = 0;
    for (let t = 0; t < 1000; t += 16) if (stroll.step(16, false)) arrived += 1;
    expect(arrived).toBe(1);
    // Sie rollt noch ein Stück aus und schaut von dort hin.
    expect(Math.abs(angleTo(stroll.walker.heading, headingTo(stroll.walker.at, { x: 2, z })))).toBeLessThan(0.05);
    expect(Math.hypot(stroll.walker.at.x, stroll.walker.at.z - z)).toBeLessThan(0.25);
  });

  it('die Kamera lässt sich hinter die Figur zurückstellen', () => {
    const stroll = new Stroll(PUB, { x: 0, z: 2 }, 1);
    stroll.look.turn(2, 0.3);
    stroll.look.center(stroll.walker.heading);
    for (let t = 0; t < 1500; t += 16) stroll.step(16, false);
    expect(stroll.look.yaw).toBeCloseTo(1, 2);
    expect(stroll.look.pitch).toBeCloseTo(-0.2, 2);
  });

  it('nach einem Tipp folgt die Kamera wieder', () => {
    const stroll = new Stroll(PUB, { x: 0, z: 1 }, 0);
    hold(stroll, 0, 1, 500);
    stroll.keys = { ahead: 0, side: 0, turn: 0 };
    stroll.goTo({ x: 3, z: 1 }, null);
    for (let t = 0; t < 5000; t += 16) stroll.step(16, false);
    expect(stroll.look.yaw).toBeCloseTo(Math.PI / 2, 1);
  });
});

describe('Knöpfe vor dem Raum', () => {
  it('fangen Klicks selbst ab, statt sie in den Raum durchzulassen', () => {
    const css = readFileSync('src/styles/screens.css').toString();
    const rule = /\.screen :is\(([^)]*)\) \{\s*pointer-events: auto;/.exec(css)?.[1] ?? '';
    for (const part of ['button', 'a[href]', 'input', 'label', '.card']) expect(rule).toContain(part);
  });
});

describe('Tippen und Ziehen', () => {
  it('erkennt einen Tipp auch mit etwas Zittern', () => {
    const g = new TapGesture();
    g.press(1, { x: 100, y: 100 }, 0);
    expect(g.move(1, { x: 105, y: 103 })).toBeNull();
    expect(g.lift(1, { x: 105, y: 103 }, 180)).toEqual({ x: 100, y: 100 });
  });

  it('dreht beim Ziehen ohne Sprung und tippt danach nicht', () => {
    const g = new TapGesture();
    g.press(1, { x: 0, y: 0 }, 0);
    expect(g.move(1, { x: 12, y: 0 })).toBeNull();
    expect(g.move(1, { x: 20, y: 5 })).toEqual({ x: 8, y: 5 });
    // Auch wer zum Anfang zurückzieht, hat nicht getippt.
    g.move(1, { x: 0, y: 0 });
    expect(g.lift(1, { x: 0, y: 0 }, 200)).toBeNull();
  });

  it('langes Drücken und ein zweiter Finger sind kein Tipp', () => {
    const g = new TapGesture();
    g.press(1, { x: 0, y: 0 }, 0);
    expect(g.lift(1, { x: 0, y: 0 }, 900)).toBeNull();
    g.press(1, { x: 0, y: 0 }, 0);
    g.press(2, { x: 50, y: 0 }, 20);
    expect(g.lift(2, { x: 50, y: 0 }, 60)).toBeNull();
    expect(g.lift(1, { x: 0, y: 0 }, 80)).toBeNull();
    g.press(3, { x: 5, y: 5 }, 100);
    expect(g.lift(3, { x: 5, y: 5 }, 150)).toEqual({ x: 5, y: 5 });
  });

  it('kleine Ziele sind für den Finger groß genug, das passendste gewinnt', () => {
    const targets = [{ id: 'klein', x: 100, y: 100, r: 5, far: 6 }, { id: 'groß', x: 140, y: 100, r: 60, far: 2 }];
    expect(pickTarget(targets, { x: 82, y: 100 })).toBe('klein');
    expect(pickTarget(targets, { x: 150, y: 100 })).toBe('groß');
    expect(pickTarget(targets, { x: 300, y: 300 })).toBeNull();
  });
});

it('eine Figur passt zwischen Tisch und Theke hindurch', () => {
  expect(BODY_R).toBeLessThan(0.3);
  expect(findPath(PUB, { x: 0, z: 2 }, { x: 3.9, z: 4.3 }).pop()).toEqual({ x: 3.9, z: 4.3 });
});

describe('Tempo', () => {
  const far = { from: { x: -3.6, z: 3.6 }, to: { x: 3.4, z: 1.2 } };
  const walk = (start: (stroll: Stroll) => void, from: Spot, until: (stroll: Stroll) => boolean): { ms: number; top: number } => {
    const stroll = new Stroll(PUB, from, 0);
    start(stroll);
    let [ms, top] = [0, 0];
    for (; ms < 30000 && !until(stroll); ms += 20) {
      stroll.step(20, true);
      top = Math.max(top, stroll.walker.speed);
      expect(stroll.walker.clearance).toBeGreaterThan(-0.01);
    }
    return { ms, top };
  };

  it('weite angetippte Wege geht sie zügiger, kurze wie immer', () => {
    const long = walk((s) => void s.goTo(far.to, null), far.from, (s) => !s.walker.isBusy);
    expect(long.top).toBeGreaterThan(WALK_SPEED * 1.3);
    expect(long.top).toBeLessThan(WALK_SPEED * 1.45);
    const short = walk((s) => void s.goTo({ x: far.from.x + 1.5, z: far.from.z - 1 }, null), far.from, (s) => !s.walker.isBusy);
    expect(short.top).toBeLessThan(WALK_SPEED * 1.01);
  });
});

it('schwenkt auf kurzem Weg zu dem, was man anspricht', () => {
  for (const [from, to] of [[3, -3], [0, 1.5], [-2, 2.9]]) {
    const camera = new FollowCamera(from);
    camera.aim(to);
    let way = 0;
    for (let i = 0; i < 120; i += 1) {
      const before = camera.yaw;
      camera.glide(16, false);
      way += Math.abs(Math.atan2(Math.sin(camera.yaw - before), Math.cos(camera.yaw - before)));
    }
    expect(Math.cos(camera.yaw - to)).toBeCloseTo(1, 3);
    expect(way).toBeLessThan(Math.PI + 0.01);
  }
});
