import { describe, expect, it } from 'vitest';
import { Ambience, LOOP_IDS, mixOf } from '../src/game/audio/Ambience';
import type { Outlets } from '../src/game/audio/AudioBus';
import clips from '../src/game/audio/clips.json';

class FakeNode {
  gain = { value: 1, setTargetAtTime: (value: number) => void (this.gain.value = value) };
  pan = { value: 0 };
  playbackRate = { value: 1 };
  buffer: { id: string } | null = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  offset = -1;
  stopped = false;
  onended: (() => void) | null = null;
  targets: FakeNode[] = [];
  connect(target: FakeNode): void {
    this.targets.push(target);
  }
  disconnect(): void {
    this.targets = [];
  }
  start(_when = 0, offset = 0): void {
    this.offset = offset;
  }
  stop(): void {
    this.stopped = true;
  }
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 12; i += 1) await Promise.resolve();
};

const setup = () => {
  const sources: FakeNode[] = [];
  const queue: (() => void)[] = [];
  const loads: string[] = [];
  const net = { broken: false };
  const names = new Map<ArrayBuffer, string>();
  const ctx = {
    state: 'running',
    currentTime: 0,
    createGain: () => new FakeNode(),
    createStereoPanner: () => new FakeNode(),
    createBufferSource: () => {
      const node = new FakeNode();
      sources.push(node);
      return node;
    }
  };
  const bed = new FakeNode();
  const room = new FakeNode();
  const ambience = new Ambience({
    load: async (id) => {
      loads.push(id);
      if (net.broken) throw new Error('kein Netz');
      const bytes = new ArrayBuffer(1);
      names.set(bytes, id);
      return bytes;
    },
    decode: async (bytes) => ({ id: names.get(bytes) }) as unknown as AudioBuffer,
    schedule: (work) => queue.push(work)
  });
  const run = async (): Promise<void> => {
    queue.splice(0).forEach((work) => work());
    await flush();
  };
  const playing = (): string[] => sources.filter((s) => s.loop && !s.stopped).map((s) => s.buffer?.id ?? '');
  /** Pegel der laufenden Schleife. */
  const level = (id: string): number => {
    let node = sources.find((s) => s.loop && !s.stopped && s.buffer?.id === id) as FakeNode;
    while (node.targets[0] !== bed) node = node.targets[0];
    return node.gain.value;
  };
  return { ambience, queue, ctx, room, sources, loads, net, run, playing, level, start: () => ambience.start({ ctx, bed, room } as unknown as Outlets) };
};

describe('Ambience', () => {
  it('hat die Musik schon vor der ersten Geste bereit und lädt jede Datei nur einmal', async () => {
    const { ambience, loads, run, playing, start } = setup();
    ambience.set('kneipe', 'menu', true);
    await flush();
    expect([...loads].sort()).toEqual(['kneipe', 'stimmen']);
    expect(playing()).toEqual([]);
    start();
    // Ohne jede Wartezeit.
    expect(playing()).toEqual(['kneipe', 'stimmen', 'stimmen']);
    expect(loads).toHaveLength(2);
    await run();
    ambience.set('kneipe', 'play', true);
    await run();
    expect([...loads].sort()).toEqual(['glas', 'jubel', 'kneipe', 'stimmen']);
    expect(playing()).toEqual(['kneipe', 'stimmen', 'stimmen']);
  });

  it('wer schon während des Ladens tippt, hört die Musik, sobald sie da ist', async () => {
    const { ambience, loads, playing, start } = setup();
    ambience.set('kneipe', 'menu', true);
    start();
    expect(playing()).toEqual([]);
    await flush();
    expect(playing()).toEqual(['kneipe', 'stimmen', 'stimmen']);
    expect(loads).toHaveLength(2);
  });

  it('ohne Netz vor der ersten Geste lädt es danach neu', async () => {
    const { ambience, net, playing, start } = setup();
    net.broken = true;
    ambience.set('kneipe', 'menu', true);
    await flush();
    net.broken = false;
    start();
    await flush();
    expect(playing()).toEqual(['kneipe', 'stimmen', 'stimmen']);
  });

  it('ohne Ton lädt es vorher nichts', async () => {
    const { ambience, loads } = setup();
    ambience.setEnabled(false);
    ambience.set('kneipe', 'menu', true);
    await flush();
    expect(loads).toEqual([]);
  });

  it('springt genau eine Wiederholung zurück, die Stimmen laufen versetzt', async () => {
    const { ambience, sources, run, start } = setup();
    ambience.set('kneipe', 'menu', true);
    start();
    await run();
    const loops = sources.filter((s) => s.loop);
    for (const { buffer, loopStart, loopEnd, offset } of loops) {
      const { lead, period } = clips[buffer?.id as 'kneipe'];
      expect(loopEnd - loopStart).toBeCloseTo(period, 9);
      expect(loopStart).toBe(lead);
      expect(offset).toBeGreaterThanOrEqual(loopStart);
      expect(offset).toBeLessThan(loopEnd);
    }
    const [left, right] = loops.filter((s) => s.buffer?.id === 'stimmen');
    expect(right.offset - left.offset).toBeCloseTo(clips.stimmen.period / 2, 6);
  });

  it('beim Werfen ist die Musik leiser als im Menü und beim Auftritt, ohne Musik bleiben die Stimmen', () => {
    for (const [venue, song] of [['kneipe', 'kneipe'], ['halle', 'finale'], ['spielhalle', 'neon'], ['palast', 'finale'], ['hafen', 'shanty'], ['zelt', 'blasmusik']] as const) {
      const at = (mood: 'menu' | 'show' | 'play'): number => mixOf(venue, mood, true)[song] ?? 0;
      expect(at('play')).toBeGreaterThan(0);
      expect(at('play')).toBeLessThanOrEqual(at('show') / 2);
      expect(at('play')).toBeLessThanOrEqual(at('menu') / 2);
      expect(Object.keys(mixOf(venue, 'play', false))).toEqual(venue === 'spielhalle' ? ['stimmen', 'automaten'] : venue === 'hafen' ? ['stimmen', 'meer'] : ['stimmen']);
    }
  });

  it('wechselt mit dem Ort das Stück und gibt das alte frei', async () => {
    const { ambience, run, playing, level, start } = setup();
    ambience.set('kneipe', 'menu', true);
    start();
    await run();
    ambience.set('halle', 'show', true);
    expect(level('kneipe')).toBe(0);
    await run();
    expect(playing().sort()).toEqual(['finale', 'stimmen', 'stimmen']);
    expect(level('finale')).toBe(mixOf('halle', 'show', true).finale);
  });

  it('wer schnell zurückkehrt, behält das laufende Stück', async () => {
    const { ambience, run, playing, level, start } = setup();
    ambience.set('kneipe', 'menu', true);
    start();
    await run();
    ambience.set('kneipe', 'menu', false);
    ambience.set('kneipe', 'menu', true);
    await run();
    expect(playing()).toContain('kneipe');
    expect(level('kneipe')).toBeGreaterThan(0);
  });

  it('nur die letzte Ausblendung räumt ab, eine ältere schneidet nichts ab', async () => {
    const { ambience, queue, run, playing, start } = setup();
    ambience.set('kneipe', 'menu', true);
    start();
    await run();
    for (const music of [false, true, false]) ambience.set('kneipe', 'menu', music);
    expect(queue).toHaveLength(2);
    queue.shift()?.();
    expect(playing()).toContain('kneipe');
    queue.shift()?.();
    expect(playing()).not.toContain('kneipe');
  });

  it('Ausschalten beendet laufende Aufnahmen', async () => {
    const { ambience, sources, run, start } = setup();
    ambience.set('kneipe', 'menu', false);
    start();
    await run();
    ambience.shot('jubel', 1);
    const shot = sources[sources.length - 1];
    ambience.setEnabled(false);
    expect(shot.stopped).toBe(true);
  });

  it('ohne Ton lädt und spielt nichts, erst beim Einschalten', async () => {
    const { ambience, loads, sources, run, start } = setup();
    ambience.setEnabled(false);
    ambience.set('kneipe', 'menu', true);
    start();
    await run();
    ambience.shot('glas', 1);
    expect(loads).toEqual([]);
    expect(sources).toEqual([]);
    ambience.setEnabled(true);
    await flush();
    expect(loads).toContain('kneipe');
  });

  it('ohne Netz bleibt es still und versucht es später noch einmal', async () => {
    const { ambience, loads, net, run, playing, start } = setup();
    net.broken = true;
    ambience.set('kneipe', 'menu', true);
    start();
    await run();
    const tried = loads.length;
    ambience.set('kneipe', 'play', true);
    await flush();
    expect(loads).toHaveLength(tried);
    expect(playing()).toEqual([]);
    net.broken = false;
    await run();
    expect(playing()).toContain('kneipe');
  });

  it('spielt Aufnahmen über den Raumhall, aber nie bei angehaltenem Ton', async () => {
    const { ambience, ctx, room, sources, run, start } = setup();
    ambience.set('kneipe', 'menu', false);
    start();
    await run();
    ambience.shot('jubel', 0.4, 0.9);
    const shot = sources[sources.length - 1];
    expect(shot.buffer?.id).toBe('jubel');
    expect(shot.playbackRate.value).toBe(0.9);
    expect(shot.targets[0].gain.value).toBe(0.4);
    expect(shot.targets[0].targets).toEqual([room]);
    const count = sources.length;
    ctx.state = 'suspended';
    ambience.shot('jubel', 0.4);
    expect(sources).toHaveLength(count);
    expect(LOOP_IDS).toHaveLength(8);
  });
});
