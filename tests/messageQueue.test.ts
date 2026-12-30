import { describe, expect, it } from 'vitest';
import { createRng } from '../src/game/rules/rng';
import { MessageQueue, RULES, type MessageKind } from '../src/ui/hud/messageQueue';

const KINDS = Object.keys(RULES) as MessageKind[];
const message = (kind: MessageKind, text = kind as string) => ({ kind, text });

describe('Meldungen', () => {
  it('Überworfen wird nie verdeckt', () => {
    for (const other of KINDS.filter((kind) => RULES[kind].priority < RULES.bust.priority)) {
      for (const order of [['bust', other], [other, 'bust']] as MessageKind[][]) {
        const queue = new MessageQueue();
        for (const kind of order) queue.push(message(kind), 0);
        for (let now = 0; now < RULES.bust.minMs; now += 16) {
          queue.push(message(other), now);
          expect(queue.tick(now)?.kind, `${order.join('+')} nach ${now} ms`).toBe('bust');
        }
      }
    }
  });

  it('eine unwichtigere Meldung folgt nach der Mindestzeit', () => {
    const queue = new MessageQueue();
    queue.push(message('oneEighty'), 0);
    queue.push(message('visitTotal'), 1000);
    expect(queue.tick(1999)?.kind).toBe('oneEighty');
    expect(queue.tick(2000)?.kind).toBe('visitTotal');
    expect(queue.tick(2000 + RULES.visitTotal.maxMs!)).toBeNull();
  });

  it('gleich wichtige Meldungen lösen sich erst ab, wenn die alte lesbar war', () => {
    const queue = new MessageQueue();
    queue.push(message('dart', 'a'), 0);
    queue.push(message('dart', 'b'), 100);
    expect(queue.current?.text).toBe('a');
    expect(queue.tick(300)?.text).toBe('b');
    queue.push(message('dart', 'c'), 700);
    expect(queue.current?.text).toBe('c');
  });

  it('fasst Erfolge zusammen, statt welche zu verschlucken', () => {
    const queue = new MessageQueue();
    queue.push(message('legWin'), 0);
    for (const text of ['Orden', 'Tagesziel', 'Stufe']) queue.push(message('feat', text), 100);
    const shown = queue.tick(2300);
    expect(shown?.text).toBe('Orden');
    expect(shown?.sub).toContain('2');
  });

  it('Hintergrundwissen wartet nicht in der Schlange', () => {
    const queue = new MessageQueue();
    queue.push({ kind: 'feat', text: 'Orden: Volltreffer' }, 0);
    queue.push({ kind: 'strain', text: 'Der Puls steigt' }, 100);
    expect(queue.waitingCount).toBe(0);
    expect(queue.current?.kind).toBe('feat');
    queue.clear();
    queue.push({ kind: 'strain', text: 'Der Puls steigt' }, 200);
    expect(queue.current?.kind).toBe('strain');
  });

  it('steht die Uhr, ändert sich nichts', () => {
    const queue = new MessageQueue();
    queue.push(message('legWin'), 0);
    queue.push(message('dart'), 500);
    for (let i = 0; i < 1000; i += 1) expect(queue.tick(500)?.kind).toBe('legWin');
    expect(queue.waitingCount).toBe(1);
  });

  it('der Sieg bleibt bis zum nächsten Match stehen', () => {
    const queue = new MessageQueue();
    queue.push(message('matchWin'), 0);
    queue.push(message('dart'), 5000);
    expect(queue.tick(60_000)?.kind).toBe('matchWin');
    queue.clear();
    expect(queue.tick(60_001)).toBeNull();
  });

  it('verliert in Zufallsfolgen weder Überworfen noch Leg-Sieg', () => {
    for (let seed = 0; seed < 1000; seed += 1) {
      const rng = createRng(seed);
      const queue = new MessageQueue();
      const wanted = new Set<string>();
      const shownMs = new Map<string, number>();
      let now = 0;
      const step = (dt: number): void => {
        const text = queue.current?.text;
        if (text) shownMs.set(text, (shownMs.get(text) ?? 0) + dt);
        now += dt;
        queue.tick(now);
        expect(queue.waitingCount).toBeLessThanOrEqual(3);
      };
      const pushed = new Set<MessageKind>();
      for (let i = 0; i < 12; i += 1) {
        const kind = KINDS[Math.floor(rng.next() * KINDS.length)];
        // Ein zweites Überworfen verdrängt ein noch wartendes erstes, das ist gewollt.
        if (kind === 'matchWin' || (RULES[kind].ttlMs === null && pushed.has(kind))) continue;
        pushed.add(kind);
        if (RULES[kind].ttlMs === null) wanted.add(`${kind}${i}`);
        queue.push(message(kind, `${kind}${i}`), now);
        for (let k = 0; k < Math.floor(rng.next() * 6); k += 1) step(100);
      }
      for (let i = 0; i < 200; i += 1) step(100);
      for (const text of wanted) expect(shownMs.get(text) ?? 0, `${text}, Seed ${seed}`).toBeGreaterThanOrEqual(1500);
      expect(queue.current).toBeNull();
    }
  });
});
