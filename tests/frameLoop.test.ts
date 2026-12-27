import { afterEach, describe, expect, it, vi } from 'vitest';
import { runLoop } from '../src/ui/frameLoop';

const setup = (frame: (now: number) => boolean | void) => {
  let next: ((now: number) => void) | null = null;
  const broken = vi.fn();
  const stop = runLoop(frame, broken, (run) => { next = run; return 1; }, () => void (next = null));
  return { broken, stop, isAlive: () => next !== null, play: (n: number) => { for (let i = 0; i < n; i += 1) next?.(i); } };
};

describe('Bildschleife', () => {
  afterEach(() => vi.restoreAllMocks());

  it('läuft nach einem Fehler weiter und meldet ihn nur einmal', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let n = 0;
    const { play, broken, isAlive } = setup(() => { n += 1; if (n % 2) throw new Error('kaputt'); });
    play(200);
    expect(n).toBe(200);
    expect(isAlive()).toBe(true);
    expect(error).toHaveBeenCalledTimes(1);
    expect(broken).not.toHaveBeenCalled();
  });

  it('sagt genau einmal Bescheid, wenn gar nichts mehr geht', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { play, broken } = setup(() => { throw new Error('kaputt'); });
    play(29);
    expect(broken).not.toHaveBeenCalled();
    play(100);
    expect(broken).toHaveBeenCalledTimes(1);
  });

  it('lässt sich von ausgelassenen Bildern nicht täuschen', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let n = 0;
    const { play, broken } = setup(() => { n += 1; if (n % 2) return false; throw new Error('kaputt'); });
    play(100);
    expect(broken).toHaveBeenCalledTimes(1);
  });

  it('hält an, wenn man sie anhält', () => {
    const { stop, isAlive } = setup(() => undefined);
    stop();
    expect(isAlive()).toBe(false);
  });
});
