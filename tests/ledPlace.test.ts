import { describe, expect, it } from 'vitest';
import { ledPlace } from '../src/game/three/ledPlace';

describe('Platz der Punktanzeige am Automaten', () => {
  const place = (canvasW: number, canvasH: number, top: number, w: number, h: number) => ledPlace({ x: canvasW - w, y: top, w, h }, { w: canvasW, h: canvasH }, 8);

  it('hängt am großen Handy im Raum über der Scheibe, auch zu viert', () => {
    for (const h of [684, 666]) expect(place(390, 844, 100, 390, h)).toMatchObject({ kind: 'raum', below: 0 });
  });

  it('hängt sonst flach davor, und die Scheibe behält ihren Platz', () => {
    for (const [cw, ch, w, h] of [[320, 568, 320, 390], [360, 640, 360, 462], [768, 1024, 768, 840], [1280, 800, 990, 602], [1920, 1080, 1630, 880]] as const) {
      const { kind, width, below, free } = place(cw, ch, 100, w, h);
      expect(['tafel', 'raum'], `${cw}×${ch}`).toContain(kind);
      if (kind !== 'tafel') continue;
      expect(width).toBeLessThanOrEqual(w);
      expect(free.y + free.h).toBe(100 + h);
      expect(free.y).toBe(100 + below);
      expect(Math.min(free.w, free.h) / Math.min(w, h), `${cw}×${ch}`).toBeGreaterThan(0.74);
    }
  });

  it('steht quer am Handy in der Spalte links und nimmt der Scheibe nichts weg', () => {
    expect(place(844, 390, 0, 644, 390)).toMatchObject({ kind: 'spalte', below: 0, free: { x: 200, y: 0, w: 644, h: 390 } });
  });
});
