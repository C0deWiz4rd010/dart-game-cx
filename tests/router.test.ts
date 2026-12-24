import { describe, expect, it } from 'vitest';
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
  const screens = Object.fromEntries((['home', 'opponents', 'match', 'settings'] as const).map((id) => [id, fakeScreen(log, id)]));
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
