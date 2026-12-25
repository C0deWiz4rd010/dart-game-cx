import { describe, expect, it } from 'vitest';
import { cupPairs, resolveRound } from '../src/game/career/cup';
import { startCup } from '../src/game/career/career';
import { cupPlan, hallGuests } from '../src/game/career/hall';
import { opponentOf } from '../src/game/career/ladder';
import { defaultSave, type CareerState } from '../src/game/save/schema';
import { hallTalks } from '../src/ui/texts/talks.de';

const fresh = (seedCounter = 3): CareerState => startCup({ ...defaultSave().career, tier: 'stadt', seedCounter });
const play = (career: CareerState, own: 0 | 2): CareerState => ({
  ...career,
  cup: career.cup && resolveRound(career.cup, own === 2 ? [2, 0] : [0, 2], (id) => opponentOf(career, id).strength)
});

describe('Stadthalle', () => {
  it('vorn steht der nächste Gegner, und keine Figur gibt es doppelt', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      let career = fresh(seed);
      for (const most of [4, 3, 1]) {
        const guests = hallGuests(career);
        const { cup } = career;
        if (!cup) throw new Error('kein Turnier');
        expect(guests[0].id).toBe(cupPairs(cup, cup.round)[0][1]);
        expect(guests.length).toBeLessThanOrEqual(most);
        expect(new Set(guests.map(({ baseId }) => baseId)).size).toBe(guests.length);
        career = play(career, 2);
      }
    }
  });

  it('ohne Turnier ist trotzdem jemand da', () => {
    expect(hallGuests(defaultSave().career).map(({ id }) => id)).toEqual(['rex', 'selma', 'bruno', 'mia']);
    expect(hallGuests(play(fresh(), 0))[0].id).toBe('rex');
  });

  it('die Tafel zeigt Paarungen, Sieger und den eigenen Platz', () => {
    expect(cupPlan(defaultSave().career, 'Du')).toBeNull();
    const start = cupPlan(fresh(), 'Du');
    expect(start?.map((pairs) => pairs.length)).toEqual([4, 2, 1]);
    expect(start?.[0][0]).toMatchObject({ names: ['Du', expect.any(String)], winner: null, own: 0 });
    expect(start?.[1][0]).toEqual({ names: [null, null], winner: null, own: null });
    const next = cupPlan(play(fresh(), 2), 'Du');
    expect(next?.[0][0].winner).toBe(0);
    expect(next?.[0].every(({ winner }) => winner !== null)).toBe(true);
    expect(next?.[1][0].names[0]).toBe('Du');
    const lost = cupPlan(play(fresh(), 0), 'Du');
    expect(lost?.[0][0].winner).toBe(1);
    expect(lost?.[2][0].winner).not.toBeNull();
  });

  it('auch zu zweit haben sich die Gäste etwas zu sagen, allein nicht', () => {
    for (const { who } of hallTalks(['rex', 'mia'])) expect(who[0]).not.toBe(who[1]);
    expect(hallTalks(['rex'])).toEqual([]);
  });
});
