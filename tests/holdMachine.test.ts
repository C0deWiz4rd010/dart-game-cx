import { describe, expect, it } from 'vitest';
import { HoldMachine } from '../src/game/throw/HoldMachine';
import { KeyboardAim } from '../src/game/throw/KeyboardAim';

const drag = (m: HoldMachine, from: number, to: number, t0: number, t1: number): void => {
  for (let i = 1; i <= 10; i += 1) m.move({ x: from + ((to - from) * i) / 10, y: 0 }, t0 + ((t1 - t0) * i) / 10);
};

describe('Zielen, Halten, Loslassen', () => {
  it('Ziehen und Abheben wirft nicht', () => {
    const m = new HoldMachine();
    m.down({ x: 0, y: 0 }, 0, 'touch');
    drag(m, 0, 100, 0, 200);
    expect(m.aim.x).toBeGreaterThan(50);
    expect(m.up(210)).toEqual({ type: 'none' });
  });

  it('Ziehen, ruhen, loslassen wirft und misst ab Beginn des Haltens', () => {
    const m = new HoldMachine();
    m.down({ x: 0, y: 0 }, 0, 'touch');
    drag(m, 0, 60, 0, 200);
    m.tick(500, true);
    expect(m.state).toBe('holding');
    const aim = m.aim;
    const event = m.up(1320);
    expect(event).toMatchObject({ type: 'throw', kind: 'touch', aim });
    if (event.type === 'throw') expect(event.holdMs).toBeGreaterThan(990);
  });

  it('kurzes Tippen setzt das Ziel, zu kurzes Halten bricht ab', () => {
    const m = new HoldMachine();
    m.down({ x: 5, y: 5 }, 0, 'touch');
    m.tick(130, true);
    expect(m.up(180, { x: 10, y: 20 })).toEqual({ type: 'place', aim: { x: 10, y: 20 } });
    m.down({ x: 5, y: 5 }, 1000, 'touch');
    m.tick(1200, true);
    expect(m.up(1400)).toEqual({ type: 'abort' });
    m.down({ x: 5, y: 5 }, 2000, 'mouse');
    expect(m.up(2399)).toEqual({ type: 'abort' });
  });

  it('Wegziehen kehrt zum Zielen zurück, erneutes Ruhen hält wieder', () => {
    const m = new HoldMachine();
    m.down({ x: 0, y: 0 }, 0, 'touch');
    m.tick(200, true);
    drag(m, 0, 60, 600, 700);
    expect(m.state).toBe('aiming');
    expect(m.up(800)).toEqual({ type: 'left' });
    m.down({ x: 0, y: 0 }, 900, 'touch');
    m.tick(1100, true);
    drag(m, 0, 60, 1500, 1600);
    m.tick(1800, true);
    expect(m.state).toBe('holding');
  });

  it('Gegenhalten beendet das Ausholen nicht, solange es zum Schwanken passt', () => {
    for (const gain of [0.7, 1, 1.3]) {
      const m = new HoldMachine();
      Object.assign(m, { gain, swayMm: 19 });
      m.down({ x: 0, y: 0 }, 0, 'touch');
      m.tick(200, true);
      // Voller Ausschlag in einer halben Sekunde, so schnell schwankt der Arm höchstens.
      drag(m, 0, 19 / (0.55 * gain), 300, 800);
      expect(m.state, String(gain)).toBe('holding');
      expect(m.up(1120)).toMatchObject({ type: 'throw', from: { x: 0, y: 0 } });
    }
  });

  it('schnelles Wegziehen bricht immer ab, langsames erst weit draußen', () => {
    const m = new HoldMachine();
    m.swayMm = 19;
    m.down({ x: 0, y: 0 }, 0, 'touch');
    m.tick(200, true);
    drag(m, 0, 40, 700, 760);
    expect(m.state).toBe('aiming');
    m.abort();
    m.down({ x: 0, y: 0 }, 2000, 'mouse');
    m.move({ x: 30, y: 0 }, 2600);
    expect(m.state).toBe('aiming');
    m.abort();
    m.down({ x: 0, y: 0 }, 4000, 'touch');
    m.tick(4200, true);
    drag(m, 0, 100, 4300, 5300);
    expect(m.state).toBe('aiming');
  });

  it('nimmt bei Touch das Ziel von 30 ms vor dem Abheben, auch wenn der Finger wegrollt', () => {
    const m = new HoldMachine();
    m.down({ x: 0, y: 0 }, 0, 'touch');
    m.tick(200, true);
    m.move({ x: 4, y: 0 }, 900);
    const steady = m.aim;
    m.move({ x: 40, y: 0 }, 1110);
    expect(m.state).toBe('aiming');
    expect(m.up(1120)).toMatchObject({ type: 'throw', aim: steady });
  });

  it('bei langsamem Ziel darf das Gegenhalten entsprechend weiter gehen', () => {
    const m = new HoldMachine();
    Object.assign(m, { gain: 0.7, swayMm: 19 });
    m.down({ x: 0, y: 0 }, 0, 'touch');
    m.tick(200, true);
    m.move({ x: 30, y: 0 }, 600);
    expect(m.state).toBe('holding');
    m.move({ x: 66, y: 0 }, 640);
    expect(m.state).toBe('aiming');
  });

  it('ein weiter Wisch im letzten Moment ist kein Wegrollen, sondern ein Abbruch', () => {
    const m = new HoldMachine();
    m.down({ x: 0, y: 0 }, 0, 'touch');
    m.tick(200, true);
    m.move({ x: 100, y: 0 }, 1110);
    expect(m.up(1115)).toEqual({ type: 'left' });
  });

  it('beginnt nicht zu halten, solange kein Dart bereitliegt', () => {
    const m = new HoldMachine();
    m.down({ x: 0, y: 0 }, 0, 'touch');
    m.tick(500, false);
    expect(m.state).toBe('aiming');
    m.tick(600, true);
    expect(m.state).toBe('aiming');
    m.tick(620, true);
    expect(m.state).toBe('holding');
    expect(m.holdMs(720)).toBe(100);
  });

  it('Abbruch wirft nichts, und das Ziel bleibt auf der Scheibe', () => {
    const m = new HoldMachine();
    m.down({ x: 0, y: 0 }, 0, 'mouse');
    m.abort();
    expect(m.up(1000)).toEqual({ type: 'none' });
    m.setAim({ x: 900, y: 0 });
    expect(m.aim).toEqual({ x: 215, y: 0 });
  });

  it('ausgeholt ohne Druck wirft der nächste Tipp', () => {
    const m = new HoldMachine();
    m.down({ x: 5, y: 5 }, 0, 'touch');
    expect(m.up(80).type).toBe('place');
    m.latch(80);
    expect(m.up(1080)).toMatchObject({ type: 'throw', holdMs: 1000 });
  });

  it('Pfeiltasten kommen in etwa einer Sekunde vom Bull zum Triple 20', () => {
    const m = new HoldMachine();
    const keys = new KeyboardAim(m);
    keys.keydown('ArrowUp', false, false, 0);
    let t = 0;
    while (m.aim.y < 102) keys.step(16, (t += 16));
    expect(t).toBeGreaterThan(700);
    expect(t).toBeLessThan(1200);
    keys.keyup('ArrowUp');
    const { y } = m.aim;
    keys.step(100, t);
    expect(m.aim.y).toBe(y);
    keys.keydown('ArrowDown', true, false, t);
    expect(m.aim.y).toBeCloseTo(y - 1);
  });
});
