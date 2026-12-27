import { describe, expect, it } from 'vitest';
import { clearance, findPath, pushOut } from '../src/game/bar/floor';
import { footprint } from '../src/game/bar/guests';
import { SITES } from '../src/game/bar/sites';
import { callOf, harbourGuests, pubGuests } from '../src/game/career/calls';
import { venueOf } from '../src/game/career/career';
import { DAYS, awayAt, seasonMatch, startSeason, twistAt } from '../src/game/career/season';
import { siteOpen } from '../src/game/career/venues';
import { isSwell, onSwell, swellBegins, swellSpread } from '../src/game/flow/swell';
import { x01Format } from '../src/game/flow/matchSetup';
import { defaultSave, type SaveV2 } from '../src/game/save/schema';

const withSeason = (days = 0): SaveV2 => {
  const save = defaultSave();
  save.career = startSeason({ ...save.career, tier: 'stadt' });
  const { season } = save.career;
  if (season) season.results = Array.from({ length: days }, () => [2, 0] as [number, number]);
  return save;
};

describe('Hafenkneipe', () => {
  it('öffnet mit dem Verein oder für alle, die schon in der Liga spielen', () => {
    const { career } = defaultSave();
    expect(siteOpen(career, 'hafen')).toBe(false);
    expect(siteOpen({ ...career, tier: 'verein' }, 'hafen')).toBe(true);
    expect(siteOpen(startSeason(career), 'hafen')).toBe(true);
  });

  it('jeder Ort und jeder Gast ist zu Fuß von der Tür aus erreichbar', () => {
    const { plan, seats, places, door, host } = SITES.hafen;
    const full = { ...plan, pillars: [...plan.pillars, ...seats.map(footprint)] };
    expect(clearance(full, door.at)).toBeGreaterThanOrEqual(0);
    for (const goal of [...places.map(({ stand }) => stand), ...seats.map(({ meet }) => meet), ...(host ? [host.meet] : [])]) {
      expect(clearance(full, goal), JSON.stringify(goal)).toBeGreaterThanOrEqual(0);
      const way = findPath(full, door.at, goal);
      const end = way[way.length - 1] ?? pushOut(full, goal);
      expect(Math.hypot(end.x - goal.x, end.z - goal.z), JSON.stringify(goal)).toBeLessThan(0.05);
    }
  });

  it('die Liga führt an manchen Spieltagen hinaus, und dort wartet der Gegner dann auch', () => {
    const seen = { home: 0, away: 0, tent: 0 };
    for (let day = 0; day < DAYS; day += 1) {
      const save = withSeason(day);
      expect(twistAt(save.career.season?.no ?? -1)).toBe('finale');
      const match = seasonMatch(save.career);
      if (!match) throw new Error('kein Spieltag');
      const { id, baseId } = match.opponent;
      if (awayAt(match) === 'zelt') seen.tent += 1;
      if (baseId === 'rex') continue;
      const away = venueOf(match) === 'hafen';
      expect(venueOf(match)).toBe(awayAt(match) ?? 'kneipe');
      const tent = awayAt(match) === 'zelt';
      if (!tent) seen[away ? 'away' : 'home'] += 1;
      expect(tent || (baseId !== 'willi' && baseId !== 'violetta')).toBe(true);
      if (baseId === 'enno' || baseId === 'pia') expect(away).toBe(true);
      const [there, here] = away ? (['hafen', 'kneipe'] as const) : (['kneipe', 'hafen'] as const);
      if (id === 'enno') continue;
      expect(away ? harbourGuests(save) : ['kalle', ...pubGuests(save)]).toContain(id);
      expect(callOf(save, there, id as 'mia')?.match?.id).toBe(match.id);
      // Ins Festzelt läuft man nicht, darum bricht man in der Kneipe gemeinsam auf.
      if (away) expect(pubGuests(save)).not.toContain(id);
      else expect(callOf(save, here, id as 'mia')?.match ?? null).toBeNull();
    }
    expect(seen.home).toBeGreaterThan(0);
    expect(seen.away).toBeGreaterThan(1);
    expect(seen.tent).toBeGreaterThan(0);
  });

  it('am Automaten bleibt die Liga in der Spielhalle', () => {
    const match = seasonMatch(withSeason(1).career);
    if (!match) throw new Error('kein Spieltag');
    expect(awayAt({ ...match, format: { ...match.format, board: 'soft' } })).toBeNull();
  });
});

describe('Seegang', () => {
  const seats = [0, 1].map((n) => ({ name: String(n) })) as never;
  const at = (visitNo: number, swell = true) => ({ format: { ...x01Format(301, 'double', 2), ...(swell && { swell }) }, seats, visitNo, playoff: null }) as never;

  it('kommt jede vierte Runde und trifft beide Plätze gleich', () => {
    const waves = Array.from({ length: 24 }, (_, i) => isSwell(at(i)));
    expect(waves.flatMap((on, i) => (on ? [i] : []))).toEqual([6, 7, 14, 15, 22, 23]);
    expect(waves.map((_, i) => swellBegins(at(i))).flatMap((on, i) => (on ? [i] : []))).toEqual([6, 14, 22]);
  });

  it('lässt Hand und Figur mehr schwanken, anderswo ändert sich nichts', () => {
    const tweak = { sway: 1, window: 1 };
    expect(onSwell(tweak, at(6), 'normal').sway).toBeCloseTo(1.2, 6);
    expect(onSwell(tweak, at(6), 'locker').sway).toBeCloseTo(1.1, 6);
    expect(swellSpread(at(6))).toBeGreaterThan(1);
    for (const calm of [at(5), at(6, false)]) {
      expect(onSwell(tweak, calm, 'normal')).toBe(tweak);
      expect(swellSpread(calm)).toBe(1);
    }
  });
});
