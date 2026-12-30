import { describe, expect, it } from 'vitest';
import { FramePacer, type Pace } from '../src/game/systems/FramePacer';

/** Gezeichnete Bilder je Sekunde bei dieser Bildwiederholrate, mit etwas Zittern in den Zeitstempeln. */
const drawn = (hz: number, pace: Pace): number => {
  const pacer = new FramePacer();
  let count = 0;
  for (let i = 0; i < hz * 4; i += 1) if (pacer.due((i * 1000) / hz + (i % 3) * 0.1, pace)) count += 1;
  return count / 4;
};

describe('Bildrate', () => {
  it('schöpft beim Zielen den Bildschirm aus', () => {
    for (const hz of [60, 90, 120, 144]) expect(drawn(hz, 'full')).toBe(hz);
  });

  it('halbiert schnelle Bildschirme sonst und lässt 60 und 90 Hz gleichmäßig', () => {
    expect([60, 90, 100, 120, 144].map((hz) => Math.round(drawn(hz, 'smooth')))).toEqual([60, 90, 100, 60, 72]);
  });

  it('zeichnet beim Gehen jedes Bild und fällt auf den ruhigen Takt zurück, wenn das Gerät nicht mitkommt', () => {
    for (const hz of [60, 90, 120, 144]) expect(drawn(hz, 'lively')).toBe(hz);
    const pacer = new FramePacer();
    let now = 0;
    // Jedes sechste Bild kommt zu spät.
    for (let i = 0; i < 200; i += 1) pacer.due((now += i % 6 === 0 ? 16.7 : 8.3), 'lively');
    expect(pacer.isTired).toBe(true);
    let count = 0;
    for (let i = 0; i < 120; i += 1) if (pacer.due((now += 8.33), 'lively')) count += 1;
    expect(count).toBe(60);
    // Ein langsamer Bildschirm ist kein Grund.
    const slow = new FramePacer();
    for (let i = 0; i < 200; i += 1) slow.due(i * 16.7 + (i % 9 === 0 ? 9 : 0), 'lively');
    expect(slow.isTired).toBe(false);
  });

  it('zeigt hinter Menüs etwa 30 Bilder und im Stillstand fünf', () => {
    for (const hz of [60, 90, 120]) expect(drawn(hz, 'menu')).toBeCloseTo(30, 0);
    expect(drawn(60, 'still')).toBeLessThan(6);
  });

  it('zeichnet beim Wechsel sofort und verdeckt gar nicht', () => {
    const pacer = new FramePacer();
    pacer.due(1000, 'still');
    expect(pacer.due(1016, 'still')).toBe(false);
    expect(pacer.due(1032, 'smooth')).toBe(true);
    expect(pacer.due(9000, 'none')).toBe(false);
    expect(pacer.due(9016, 'smooth')).toBe(true);
  });
});
