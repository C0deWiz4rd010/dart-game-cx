import { describe, expect, it, vi } from 'vitest';
import { GameClock, STEP_MS } from '../src/game/flow/GameClock';
import { FlightSystem, type Flight } from '../src/game/throw/FlightSystem';
import type { FlightPath } from '../src/game/throw/flightPath';
import { mulberry } from './helpers';

const run = (clock: GameClock, untilMs: number, frameMs: () => number, startMs = 0) => {
  let t = startMs;
  clock.frame(t);
  while (t < untilMs) {
    t = Math.min(t + frameMs(), untilMs);
    clock.frame(t);
  }
  return t;
};

describe('Spieluhr', () => {
  it('läuft bei jeder Bildrate gleich schnell', () => {
    const random = mulberry(3);
    for (const frame of [() => 1000 / 30, () => 1000 / 60, () => 1000 / 144, () => 4 + random() * 40]) {
      const clock = new GameClock();
      run(clock, 1000, frame);
      expect(Math.abs(clock.nowMs - 1000)).toBeLessThanOrEqual(STEP_MS + 1e-6);
    }
  });

  it('steht in der Pause still und braucht für zwei Gründe zwei Freigaben', () => {
    const clock = new GameClock();
    const fired = vi.fn();
    run(clock, 100, () => 10);
    clock.after(50, fired);
    clock.pause('panel');
    clock.pause('tab');
    const before = clock.nowMs;
    run(clock, 5000, () => 16, 100);
    clock.resume('panel');
    expect(clock.paused).toBe(true);
    run(clock, 6000, () => 16, 5000);
    expect(clock.nowMs).toBe(before);
    expect(fired).not.toHaveBeenCalled();
    clock.resume('tab');
    // Die verstrichene echte Zeit wird nicht nachgeholt.
    clock.frame(60000);
    expect(clock.nowMs).toBe(before);
    run(clock, 60100, () => 10, 60000);
    expect(fired).toHaveBeenCalledTimes(1);
  });

  it('begrenzt lange Aussetzer auf 250 ms', () => {
    const clock = new GameClock();
    clock.frame(0);
    clock.frame(9000);
    expect(clock.nowMs).toBeLessThanOrEqual(250 + STEP_MS);
  });

  it('führt Zeitgeber in richtiger Reihenfolge aus und bricht sie ab', () => {
    const clock = new GameClock();
    const log: string[] = [];
    clock.after(30, () => log.push('b'));
    clock.after(10, () => log.push('a'));
    clock.after(30, () => log.push('c'));
    clock.after(20, () => log.push('nie'))();
    run(clock, 200, () => 100);
    expect(log).toEqual(['a', 'b', 'c']);
  });

  it('friert bei einer Trefferpause ein und holt sie nicht nach', () => {
    const clock = new GameClock();
    clock.frame(0);
    clock.holdMs(60);
    run(clock, 200, () => 10);
    expect(Math.abs(clock.nowMs - 140)).toBeLessThanOrEqual(STEP_MS + 1e-6);
  });
});

describe('Flugsystem', () => {
  const path = (durationMs: number, startDelayMs = 0): FlightPath => ({
    from: { x: 0, y: 1.5, z: 1.4 },
    to: { x: 0, y: 1.7, z: 0 },
    startDelayMs,
    durationMs
  });

  it('meldet die Landung genau einmal und nie zu früh', () => {
    const land = vi.fn();
    const system = new FlightSystem<string>({ land });
    system.launch(path(300, 50), 'x', 1000);
    system.step(1349);
    expect(land).not.toHaveBeenCalled();
    system.step(1360);
    system.step(1400);
    expect(land).toHaveBeenCalledTimes(1);
    expect(land.mock.calls[0][1]).toBe(1350);
  });

  it('ordnet mehrere Landungen in einem Schritt nach ihrer Zeit', () => {
    const order: string[] = [];
    const system = new FlightSystem<string>({ land: (f) => order.push(f.payload) });
    system.launch(path(300), 'spät', 0);
    system.launch(path(200), 'früh', 0);
    system.step(1000);
    expect(order).toEqual(['früh', 'spät']);
  });

  it('wertet nach einem Abbruch nichts mehr, auch wenn er aus einer Landung kommt', () => {
    const cancel = vi.fn();
    const landed: string[] = [];
    const system: FlightSystem<string> = new FlightSystem<string>({
      land: (flight: Flight<string>) => {
        landed.push(flight.payload);
        system.cancelAll('modus');
        system.launch(path(100), 'neu', 1000);
      },
      cancel
    });
    system.launch(path(200), 'a', 0);
    system.launch(path(300), 'b', 0);
    system.step(1000);
    expect(landed).toEqual(['a']);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(system.active.map((f) => f.payload)).toEqual(['neu']);
  });
});
