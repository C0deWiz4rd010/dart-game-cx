import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inTime, tryAgain } from '../src/game/three/assets';

describe('Laden bei schwachem Netz', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** Eine Datei, von der jede Sekunde ein Stück ankommt. */
  const trickle = (seconds: number) => (alive: () => void): Promise<string> =>
    new Promise((resolve) => {
      for (let s = 1; s < seconds; s += 1) setTimeout(alive, s * 1000);
      setTimeout(() => resolve('da'), seconds * 1000);
    });

  it('wartet, solange noch etwas ankommt', async () => {
    const load = inTime(trickle(20), 8000, () => undefined);
    await vi.advanceTimersByTimeAsync(20000);
    expect(await load).toBe('da');
  });

  it('gibt auf, wenn nichts mehr kommt oder es ewig dauert, und räumt Verspätetes weg', async () => {
    const drop = vi.fn();
    const silent = inTime(() => new Promise<string>((resolve) => void setTimeout(() => resolve('spät'), 9000)), 8000, drop);
    const endless = inTime(trickle(60), 8000, drop);
    const lost = Promise.all([expect(silent).rejects.toThrow('Zeit'), expect(endless).rejects.toThrow('Zeit')]);
    await vi.advanceTimersByTimeAsync(32000);
    await lost;
    expect(drop).toHaveBeenCalledWith('spät');
  });

  it('versucht es viermal in wachsenden Abständen', async () => {
    const tries: number[] = [];
    const load = (attempt = 0): void => {
      tries.push(Math.round(performance.now() / 1000));
      tryAgain(attempt, () => load(attempt + 1));
    };
    vi.setSystemTime(0);
    load();
    await vi.advanceTimersByTimeAsync(600000);
    expect(tries.map((t) => t - tries[0])).toEqual([0, 5, 20, 65, 185]);
  });
});
