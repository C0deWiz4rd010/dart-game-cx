import { describe, expect, it, vi } from 'vitest';
import { Router, type HistoryPort, type Screen, type ScreenId } from '../src/ui/router';

const fakeHistory = (): HistoryPort & { stack: unknown[] } => {
  const stack: unknown[] = [null];
  let at = 0;
  let pop: (state: unknown) => void = () => undefined;
  return {
    stack,
    push: (state) => {
      at += 1;
      stack.length = at;
      stack.push(state);
    },
    replace: (state) => void (stack[at] = state),
    go: (steps) => {
      at += steps;
      pop(stack[at]);
    },
    onPop: (run) => void (pop = run)
  };
};

const fakeScreen = (log: string[], id: string): Screen => ({
  el: { hidden: false, inert: false, querySelector: () => null } as unknown as HTMLElement,
  enter: () => void log.push(`+${id}`),
  leave: () => void log.push(`-${id}`)
});

const setup = (allow?: (id: ScreenId) => ScreenId) => {
  const log: string[] = [];
  const history = fakeHistory();
  const router = new Router(history, allow);
  const screens = Object.fromEntries((['home', 'opponents', 'match', 'settings', 'bar'] as const).map((id) => [id, fakeScreen(log, id)]));
  Object.entries(screens).forEach(([id, screen]) => router.register(id as ScreenId, screen));
  router.start();
  return { router, history, log, screens };
};

describe('Router', () => {
  it('zeigt immer genau einen Bildschirm', () => {
    const { router, screens } = setup();
    router.go('opponents');
    router.go('match');
    expect(Object.entries(screens).filter(([, s]) => !s.el.hidden && !s.el.inert).map(([id]) => id)).toEqual(['match']);
  });

  it('geht mit der Zurück-Taste einen Schritt und mit home ganz zurück', () => {
    const { router } = setup();
    router.go('opponents');
    router.go('match');
    router.go('settings');
    router.back();
    expect(router.current).toBe('match');
    router.home();
    expect(router.current).toBe('home');
  });

  it('ein Doppeltipp geht nur einen Schritt, ob auf Zurück oder ins Menü', () => {
    const { router, history } = setup();
    const { go } = history;
    const late: (() => void)[] = [];
    history.go = (steps) => void late.push(() => go(steps));
    for (const id of ['opponents', 'match', 'settings'] as const) router.go(id);
    router.back();
    router.back();
    expect(late).toHaveLength(1);
    late.shift()?.();
    expect(router.current).toBe('match');
    router.home();
    router.home();
    router.back();
    expect(late).toHaveLength(1);
    late.shift()?.();
    expect(router.current).toBe('home');
    expect(late).toHaveLength(0);
  });

  it('meldet sich der Browser nicht, geht es nach kurzer Zeit trotzdem weiter', () => {
    vi.useFakeTimers();
    const { router, history } = setup();
    router.go('opponents');
    const { go } = history;
    history.go = () => undefined;
    router.back();
    history.go = go;
    vi.advanceTimersByTime(1000);
    router.back();
    expect(router.current).toBe('home');
    vi.useRealTimers();
  });

  it('die Zurück-Geste schließt zuerst den offenen Dialog', () => {
    let isOpen = true;
    const history = fakeHistory();
    const router = new Router(history, undefined, undefined, () => { const was = isOpen; isOpen = false; return was; });
    for (const id of ['home', 'opponents', 'match'] as const) router.register(id, fakeScreen([], id));
    router.start();
    router.go('opponents');
    router.go('match');
    history.go(-1);
    expect([router.current, isOpen]).toEqual(['match', false]);
    history.go(-1);
    expect(router.current).toBe('opponents');
  });

  it('lenkt auf ein erlaubtes Ziel um, wenn das Match weg ist', () => {
    let running = true;
    const { router } = setup((id) => (id === 'match' && !running ? 'home' : id));
    router.go('match');
    router.go('settings');
    running = false;
    router.back();
    expect(router.current).toBe('home');
  });

  it('backTo geht zurück, woher man kam, und ersetzt sonst den sichtbaren Bildschirm', () => {
    const { router, history } = setup();
    router.go('opponents');
    router.go('match');
    router.backTo('opponents');
    expect(router.current).toBe('opponents');
    router.back();
    router.go('match');
    router.backTo('opponents');
    expect(router.current).toBe('opponents');
    expect(history.stack).toHaveLength(2);
    router.back();
    expect(router.current).toBe('home');
  });

  it('backTo und leave überspringen, was dazwischen lag', () => {
    const { router, log } = setup();
    router.go('bar');
    router.go('opponents');
    router.go('match');
    router.leave();
    expect(router.current).toBe('bar');
    router.back();
    expect(router.current).toBe('home');
    router.go('match');
    router.leave();
    expect(router.current).toBe('home');
    expect(log.filter((entry) => entry === '+bar')).toHaveLength(2);
  });

  it('schließt mit Zurück zuerst die Karte, ohne den Bildschirm neu aufzubauen', () => {
    const { router, history, log } = setup();
    const closed: string[] = [];
    router.go('bar');
    router.cover(() => closed.push('liste'));
    router.cover(() => closed.push('karte'));
    expect(history.stack).toHaveLength(3);
    router.back();
    expect([router.current, router.isCovered, closed.join()]).toEqual(['bar', false, 'karte']);
    expect(log).toEqual(['+home', '-home', '+bar']);
    router.back();
    expect(router.current).toBe('home');
  });

  it('verliert keine Karte, die aufgeht, bevor der Browser zurückgegangen ist', () => {
    const slow = fakeHistory();
    const late: (() => void)[] = [];
    const go = slow.go;
    slow.go = (steps) => void late.push(() => go(steps));
    const router = new Router(slow);
    for (const id of ['home', 'bar', 'match'] as const) router.register(id, fakeScreen([], id));
    router.start();
    router.go('bar');
    const closed: string[] = [];
    router.cover(() => closed.push('alt'));
    router.uncover();
    router.cover(() => closed.push('neu'));
    late.splice(0).forEach((run) => run());
    expect([router.isCovered, closed, slow.stack.length]).toEqual([true, [], 3]);
    router.uncover();
    router.go('match');
    late.splice(0).forEach((run) => run());
    expect([router.current, slow.stack.length]).toEqual(['match', 3]);
  });

  it('kommt mit der Vorwärts-Taste nicht auf eine geschlossene Karte', () => {
    const { router, history } = setup();
    router.go('bar');
    router.cover(() => undefined);
    router.uncover();
    history.go(1);
    expect(router.current).toBe('bar');
    router.back();
    expect(router.current).toBe('home');
  });

  it('öffnet den Bildschirm auch, wenn man zwei Schritte vor auf seine geschlossene Karte springt', () => {
    const { router, history } = setup();
    router.go('bar');
    router.cover(() => undefined);
    router.uncover();
    router.back();
    expect(router.current).toBe('home');
    const opened: string[] = [];
    router.register('bar', fakeScreen(opened, 'bar'));
    history.go(2);
    expect(router.current).toBe('bar');
    expect(opened.length).toBeGreaterThan(0);
    router.back();
    expect(router.current).toBe('home');
  });

  it('macht aus einer Karte keinen eigenen Schritt, wenn sie woanders hinführt', () => {
    const { router, history } = setup();
    let open = true;
    router.go('bar');
    router.cover(() => void (open = false));
    router.go('opponents');
    expect(open).toBe(false);
    expect(history.stack).toHaveLength(3);
    router.back();
    expect(router.current).toBe('bar');
    router.back();
    expect(router.current).toBe('home');
  });

  it('landet bei unbekanntem Verlauf auf der Startseite', () => {
    const { router, history } = setup();
    router.go('settings');
    history.stack[0] = { fremd: true };
    router.back();
    expect(router.current).toBe('home');
  });

  it('öffnet denselben Bildschirm nicht doppelt', () => {
    const { router, history } = setup();
    router.go('settings');
    router.go('settings');
    expect(history.stack).toHaveLength(2);
  });
});
