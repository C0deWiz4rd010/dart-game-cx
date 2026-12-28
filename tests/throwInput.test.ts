import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { KeyRouter } from '../src/ui/a11y/keys';
import { ThrowInput } from '../src/ui/input/ThrowInput';

/** Genug Bühne und Fenster für die Eingabe, ohne Browser. */
class Stage extends EventTarget {
  setPointerCapture(): void {
    // Hier gibt es nichts festzuhalten.
  }
}
const pointer = (type: string, t: number, kind = 'mouse', x = 100): Event =>
  Object.defineProperties(new Event(type), Object.fromEntries(Object.entries({ button: 0, pointerId: 1, pointerType: kind, clientX: x, clientY: 100, timeStamp: t }).map(([key, value]) => [key, { value }])));
const key = (type: string, t: number, repeat = false): Event =>
  Object.defineProperties(new Event(type), Object.fromEntries(Object.entries({ key: ' ', repeat, ctrlKey: false, altKey: false, metaKey: false, timeStamp: t }).map(([name, value]) => [name, { value }])));

const setUp = () => {
  const stage = new Stage();
  const window = new EventTarget();
  const can = { aim: true, hold: true, skip: false, press: false };
  const thrown: number[] = [];
  const skipped = vi.fn();
  const input = new ThrowInput(stage as unknown as HTMLElement, new KeyRouter(window), {
    canAim: () => can.aim, canHold: () => can.hold, canSkip: () => can.skip, boardAt: () => ({ x: 0, y: 0 }), pressToThrow: () => can.press,
    onThrow: (_aim, holdMs) => thrown.push(holdMs), onSkip: skipped, onBank: () => undefined, onSpark: () => undefined, onBreath: () => undefined, onHelper: () => undefined, onAbort: () => undefined
  });
  return { stage, window, can, thrown, skipped, input };
};

beforeAll(() => {
  vi.stubGlobal('Element', class {});
  vi.stubGlobal('window', Object.assign(new EventTarget(), { matchMedia: () => ({ matches: true }) }));
});
afterAll(() => vi.unstubAllGlobals());

describe('Zu früh gedrückt', () => {
  it.each(['Maus', 'Leertaste'])('%s: ausgeholt wird, sobald der Dart bereitliegt', (which) => {
    const { stage, window, can, thrown, input } = setUp();
    const press = (down: boolean, t: number): boolean => (which === 'Maus' ? stage.dispatchEvent(pointer(down ? 'pointerdown' : 'pointerup', t)) : window.dispatchEvent(key(down ? 'keydown' : 'keyup', t)));
    can.hold = false;
    press(true, 1000);
    input.frame(1100, 16);
    expect(input.machine.state).toBe('idle');
    can.hold = true;
    input.frame(1400, 16);
    expect(input.machine.state).toBe('holding');
    press(false, 2200);
    // Die Haltezeit zählt ab dem Ausholen, nicht ab dem Druck.
    expect(thrown).toEqual([800]);
  });

  it.each(['Maus', 'Leertaste'])('%s: wer vorher loslässt, wirft nicht', (which) => {
    const { stage, window, can, thrown, input } = setUp();
    can.hold = false;
    if (which === 'Maus') [pointer('pointerdown', 1000), pointer('pointerup', 1200)].forEach((event) => stage.dispatchEvent(event));
    else [key('keydown', 1000), key('keydown', 1100, true), key('keyup', 1200)].forEach((event) => window.dispatchEvent(event));
    can.hold = true;
    input.frame(1400, 16);
    expect(input.machine.state).toBe('idle');
    expect(thrown).toEqual([]);
  });
});

describe('Im Zug des Gegners aufgelegt', () => {
  it.each(['Finger', 'Maus', 'Leertaste'])('%s: liegt es länger als ein Tipp, wird ausgeholt, sobald man dran ist', (which) => {
    const { stage, window, can, thrown, skipped, input } = setUp();
    const kind = which === 'Maus' ? 'mouse' : 'touch';
    const press = (down: boolean, t: number): boolean => (which === 'Leertaste' ? window.dispatchEvent(key(down ? 'keydown' : 'keyup', t)) : stage.dispatchEvent(pointer(down ? 'pointerdown' : 'pointerup', t, kind)));
    Object.assign(can, { aim: false, hold: false });
    press(true, 1000);
    input.frame(1100, 16);
    // Der Ablauf räumt bei jeder Phase die Eingabe auf, das darf den Griff nicht kosten.
    input.cancel(true);
    if (which === 'Leertaste') window.dispatchEvent(key('keydown', 1900, true));
    Object.assign(can, { aim: true, hold: true });
    input.frame(2000, 16);
    input.frame(2130, 16);
    expect(input.machine.state).toBe('holding');
    press(false, 3130);
    expect(thrown).toHaveLength(1);
    expect(thrown[0]).toBeGreaterThan(980);
    expect(skipped).not.toHaveBeenCalled();
  });

  it.each(['Finger', 'Maus', 'Leertaste'])('%s: gedrückt noch im Flug des letzten Darts gilt auch für den nächsten Zug', (which) => {
    const { stage, window, can, input } = setUp();
    Object.assign(can, { hold: false });
    if (which === 'Leertaste') window.dispatchEvent(key('keydown', 1000));
    else stage.dispatchEvent(pointer('pointerdown', 1000, which === 'Maus' ? 'mouse' : 'touch'));
    input.frame(1100, 16);
    // visitEnd, dann der Zug des Gegners
    input.cancel(true);
    input.frame(1500, 16);
    input.cancel(true);
    Object.assign(can, { aim: false });
    input.frame(1900, 16);
    Object.assign(can, { aim: true, hold: true });
    input.frame(2000, 16);
    input.frame(2130, 16);
    expect(input.machine.state).toBe('holding');
  });

  it('Tippen statt Halten: Ein langer Druck zum Werfen holt nicht gleich wieder aus', () => {
    const { window, can, thrown, input } = setUp();
    can.press = true;
    [key('keydown', 1000), key('keyup', 1100)].forEach((event) => window.dispatchEvent(event));
    window.dispatchEvent(key('keydown', 2000));
    expect(thrown).toHaveLength(1);
    input.frame(2600, 16);
    input.frame(2900, 16);
    expect(input.machine.state).toBe('idle');
  });

  it('ein kurzer Tipp, ein zweiter Finger, Abbrechen oder eine verlorene Taste holen nicht aus', () => {
    const { stage, window, can, thrown, input } = setUp();
    const later = (t: number): void => {
      Object.assign(can, { aim: true, hold: true });
      input.frame(t, 16);
      input.frame(t + 200, 16);
      expect(input.machine.state).toBe('idle');
      Object.assign(can, { aim: false, hold: false });
    };
    Object.assign(can, { aim: false, hold: false });
    [pointer('pointerdown', 1000, 'touch'), pointer('pointerup', 1200, 'touch')].forEach((event) => stage.dispatchEvent(event));
    later(2000);
    [pointer('pointerdown', 3000, 'touch'), pointer('pointerdown', 3100, 'touch', 200)].forEach((event) => stage.dispatchEvent(event));
    later(4000);
    [pointer('pointerup', 4500, 'touch')].forEach((event) => stage.dispatchEvent(event));
    stage.dispatchEvent(pointer('pointerdown', 5000, 'touch'));
    input.cancel();
    later(6000);
    window.dispatchEvent(key('keydown', 7000));
    later(9000);
    expect(thrown).toEqual([]);
  });
});

describe('Vorspulen', () => {
  it('geht mit einem Tipp auf die Scheibe und mit der Leertaste, auch im Zug des Gegners', () => {
    const { stage, window, can, skipped, thrown } = setUp();
    Object.assign(can, { aim: false, hold: false, skip: true });
    for (const kind of ['mouse', 'touch']) [pointer('pointerdown', 1000, kind), pointer('pointerup', 1100, kind)].forEach((event) => stage.dispatchEvent(event));
    expect(skipped).toHaveBeenCalledTimes(2);
    window.dispatchEvent(key('keydown', 2000));
    window.dispatchEvent(key('keydown', 2100, true));
    window.dispatchEvent(key('keyup', 2200));
    expect(skipped).toHaveBeenCalledTimes(3);
    expect(thrown).toEqual([]);
  });

  it('nicht beim Ziehen, nicht beim langen Halten und nicht, wenn es nichts vorzuspulen gibt', () => {
    const { stage, can, skipped } = setUp();
    Object.assign(can, { aim: false, hold: false, skip: true });
    [pointer('pointerdown', 1000), pointer('pointerup', 1100, 'mouse', 160)].forEach((event) => stage.dispatchEvent(event));
    [pointer('pointerdown', 2000), pointer('pointerup', 2900)].forEach((event) => stage.dispatchEvent(event));
    can.skip = false;
    [pointer('pointerdown', 4000), pointer('pointerup', 4100)].forEach((event) => stage.dispatchEvent(event));
    expect(skipped).not.toHaveBeenCalled();
  });
});
