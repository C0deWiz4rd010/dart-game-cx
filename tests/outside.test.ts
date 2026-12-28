import { describe, expect, it } from 'vitest';
import { PASSERS, duskAt, isFullMoon, moonAt, noseAtDoor, outsideAt, passerAt, sunsetAt, weatherAt } from '../src/game/bar/outside';
import { outsideDe } from '../src/ui/texts/outside.de';

const days = Array.from({ length: 365 }, (_, i) => new Date(2027, 0, 1 + i, 20, 0));

describe('Vor dem Fenster', () => {
  it('die Sonne sinkt im Winter früher als im Sommer', () => {
    expect(sunsetAt(new Date(2026, 11, 21))).toBeCloseTo(16.3, 0);
    expect(sunsetAt(new Date(2026, 5, 21))).toBeCloseTo(21.5, 0);
    expect(duskAt(new Date(2026, 11, 21, 12))).toBe(0);
    expect(duskAt(new Date(2026, 11, 21, 19))).toBe(2);
    expect(duskAt(new Date(2026, 5, 21, 19))).toBe(0);
    expect(duskAt(new Date(2026, 5, 21, 2))).toBe(2);
  });

  it('der Mond richtet sich nach dem Kalender', () => {
    // Vollmond am 24.12.2026, Neumond am 9.12.2026
    expect(isFullMoon(moonAt(new Date(Date.UTC(2026, 11, 24, 1))))).toBe(true);
    expect(isFullMoon(moonAt(new Date(Date.UTC(2026, 11, 9, 1))))).toBe(false);
    const full = days.filter((day) => isFullMoon(moonAt(day))).length;
    expect(full).toBeGreaterThan(20);
    expect(full).toBeLessThan(32);
  });

  it('jeder Tag hat ein Wetter, Schnee gibt es nur im Winter und bei Vollmond ist der Himmel frei', () => {
    const seen = new Set(days.map(weatherAt));
    expect([...seen].sort()).toEqual(['klar', 'nebel', 'regen', 'schnee']);
    for (const day of days) {
      const weather = weatherAt(day);
      expect(weatherAt(new Date(day.getTime() - 5 * 3600_000))).toBe(weather);
      if (weather === 'schnee') expect([0, 1, 11]).toContain(day.getMonth());
      if (isFullMoon(moonAt(day))) expect(weather).toBe('klar');
    }
  });

  it('nach einem Turniersieg und an Silvester steigen Raketen in einen dunklen Himmel', () => {
    const noon = new Date(2027, 6, 5, 12);
    expect(outsideAt(noon, { poster: 0, won: false }).fireworks).toBe(false);
    expect(outsideAt(noon, { poster: 0, won: true })).toMatchObject({ fireworks: true, dusk: 2, weather: 'klar' });
    expect(outsideAt(new Date(2026, 11, 31, 14), { poster: 0, won: false }).fireworks).toBe(true);
  });

  it('jeder Passant kommt, geht und kommt wieder', () => {
    for (const passer of PASSERS) {
      const long = Math.abs(passer.to - passer.from) / passer.speed;
      expect(long, passer.id).toBeLessThan(passer.every);
      expect(passerAt(passer, passer.first - 0.1)).toBeNull();
      expect(passerAt(passer, passer.first)).toBeCloseTo(passer.from);
      expect(passerAt(passer, passer.first + long - 0.01)).toBeCloseTo(passer.to, 0);
      expect(passerAt(passer, passer.first + long + 0.1)).toBeNull();
      expect(passerAt(passer, passer.first + passer.every)).toBeCloseTo(passer.from);
    }
    expect([1, 2, 3, 4, 5].filter(noseAtDoor)).toEqual([1, 5]);
  });

  it('zu jedem Wetter gibt es einen Satz', () => {
    for (const day of days) expect(outsideDe.view(outsideAt(day, { poster: 2, won: false }), false).length).toBeLessThan(170);
  });
});
