import { describe, expect, it, vi } from 'vitest';
import { AppInstall, ScreenAwake, startScreen, type InstallHost } from '../src/appInstall';

const android: InstallHost = { userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/140', touchPoints: 5, standalone: false };
const offer = (outcome: 'accepted' | 'dismissed') => ({ preventDefault: vi.fn(), prompt: vi.fn(async () => undefined), userChoice: Promise.resolve({ outcome }) }) as unknown as Event;

describe('Als App ablegen', () => {
  it('bietet den Knopf erst an, wenn der Browser es erlaubt, und nur einmal je Angebot', async () => {
    const app = new AppInstall(android);
    expect(app.way).toBeNull();
    const event = offer('dismissed');
    app.offered(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(app.way).toBe('prompt');
    expect(await app.install()).toBe(false);
    expect([app.way, app.installed]).toEqual([null, false]);
    app.offered(offer('accepted'));
    expect(await app.install()).toBe(true);
    expect([app.way, app.installed]).toEqual([null, true]);
  });

  it('erkennt iPhone und iPad, aber keinen Mac, und schweigt in der App', () => {
    const way = (userAgent: string, touchPoints: number, standalone = false) => new AppInstall({ userAgent, touchPoints, standalone }).way;
    expect(way('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)', 5)).toBe('ios');
    expect(way('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios');
    expect(way('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBeNull();
    expect(way('Mozilla/5.0 (iPhone)', 5, true)).toBeNull();
  });

  it('merkt sich „Nicht jetzt“ und kommt ohne Speicher zurecht', () => {
    const saved = new Map<string, string>();
    const memory = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) };
    const app = new AppInstall(android, memory);
    const heard = vi.fn();
    app.onChange(heard);
    app.postpone();
    expect(heard).toHaveBeenCalledOnce();
    expect(new AppInstall(android, memory).postponed).toBe(true);
    const locked = { getItem: () => { throw new Error('gesperrt'); }, setItem: () => { throw new Error('gesperrt'); } };
    const blocked = new AppInstall(android, locked);
    expect(() => blocked.postpone()).not.toThrow();
    expect(blocked.postponed).toBe(false);
  });

  it('kennt die Einstiege aus dem Kurzmenü', () => {
    expect([startScreen('?start=karriere'), startScreen('?start=modi'), startScreen('?start=gegner'), startScreen('?start=x'), startScreen('')]).toEqual(['career', 'modes', 'opponents', null, null]);
  });
});

describe('Bildschirm anlassen', () => {
  it('sperrt nur im Match und holt sich die Sperre nach einer Unterbrechung wieder', async () => {
    let freed: () => void = () => undefined;
    const release = vi.fn(async () => undefined);
    const request = vi.fn(async () => ({ release, addEventListener: (_: 'release', run: () => void) => void (freed = run) }));
    const awake = new ScreenAwake(request);
    await awake.renew();
    expect(request).not.toHaveBeenCalled();
    awake.set(true);
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    freed();
    await awake.renew();
    expect(request).toHaveBeenCalledTimes(2);
    awake.set(false);
    expect(release).toHaveBeenCalledOnce();
  });
});
