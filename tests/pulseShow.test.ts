import { describe, expect, it } from 'vitest';
import { createMatch, reduce, type FlowDeps, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { feltBy, type Why } from '../src/game/flow/pressure';
import { PulseShow, type PulsePort } from '../src/game/pulseShow';
import { bpmOf } from '../src/ui/hud/pulseRing';
import { pressureDe } from '../src/ui/texts/pressure.de';
import { thrown } from './thrown';

const deps: FlowDeps = { engine: engineFor('x01'), planBotDart: () => thrown('S1') };
const matchAt = (stage: number, round?: 'final'): MatchState => {
  const format = { ...x01Format(501, 'double', 2), pressure: { stage, ...(round && { round }) } };
  return reduce(createMatch(matchConfig(format, [humanSeat('Du', 'owner'), botSeat('Rex', 'rex')], 1), deps), { t: 'start' }, deps).state;
};

const setup = (calm = false) => {
  const log = { pulses: [] as (number | null)[], strain: 0, nerves: 0, sounds: [] as string[] };
  const show = new PulseShow({
    hud: { setPulses: (felt: (number | null)[]) => void (log.pulses = [...felt]), setStrain: (n: number) => void (log.strain = n) },
    scene: { setNerves: (n: number) => void (log.nerves = n), exhale: () => undefined },
    audio: { play: (id: string) => void log.sounds.push(id) },
    felt: (match: MatchState, seat: number) => (match.seats[seat].kind === 'human' ? feltBy(match, seat, 'normal') : null),
    calm: () => calm,
    vibration: () => false,
    knows: () => false
  } as unknown as PulsePort);
  const run = (match: MatchState | null, ms: number): void => {
    for (let t = 0; t < ms; t += 20) show.step(20, match);
  };
  return { show, log, run };
};

describe('Druck zum Anfassen', () => {
  it('steigt sanft, klopft im Takt und zeigt den Gegner nicht', () => {
    const { log, run } = setup();
    const match = matchAt(30, 'final');
    run(match, 100);
    expect(log.pulses[0]).toBeLessThan(0.1);
    run(match, 3000);
    expect(log.pulses).toEqual([feltBy(match, 0, 'normal'), null]);
    log.sounds.length = 0;
    run(match, 6000);
    expect(log.sounds.length).toBeGreaterThanOrEqual(Math.floor(bpmOf(log.pulses[0]!) / 10) - 1);
    expect(new Set(log.sounds)).toEqual(new Set(['heart']));
    expect(log.nerves).toBeGreaterThan(0.3);
  });

  it('bleibt in der Kneipe unsichtbar und räumt nach dem Match auf', () => {
    const { log, run } = setup();
    run(matchAt(0), 1000);
    expect(log.pulses).toEqual([null, null]);
    run(matchAt(30), 3000);
    expect(log.strain).toBeGreaterThan(0);
    run(null, 40);
    expect(log).toMatchObject({ pulses: [], strain: 0, nerves: 0 });
  });

  it('weniger Bewegung: kein Zittern, kein dunkler Rand, die Anzeige bleibt', () => {
    const { log, run } = setup(true);
    run(matchAt(30, 'final'), 3000);
    expect(log).toMatchObject({ strain: 0, nerves: 0 });
    expect(log.pulses[0]).toBeGreaterThan(0.3);
  });

  it('nennt jeden Grund nur einmal, und jeder hat einen Text', () => {
    const { show } = setup();
    const match = matchAt(15, 'final');
    expect(show.reason(match)).toBe('Finale');
    expect(show.reason(match)).toBeNull();
    expect(show.reason({ ...match, pulse: { swing: [20, 0], why: ['max', null], breathed: false } })).toBe('180 von Rex · Finale');
    expect(show.reason(matchAt(0))).toBeNull();
    for (const why of Object.keys(pressureDe.why) as Why[]) for (const name of ['Rex', null]) expect(pressureDe.why[why](name).length, why).toBeGreaterThan(2);
  });
});
