import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioBus } from '../src/game/audio/AudioBus';
import { SOUNDS, SOUND_IDS } from '../src/game/audio/synth';
import { HAPTICS, buzz, vibrate } from '../src/game/systems/haptics';

class FakeParam {
  value = 1;
  setTargetAtTime(value: number): void {
    this.value = value;
  }
}

class FakeNode {
  gain = new FakeParam();
  pan = new FakeParam();
  playbackRate = new FakeParam();
  threshold = new FakeParam();
  knee = new FakeParam();
  ratio = new FakeParam();
  attack = new FakeParam();
  release = new FakeParam();
  buffer: FakeBuffer | null = null;
  onended: (() => void) | null = null;
  started = false;
  stopped = false;
  targets: FakeNode[] = [];
  connect(target: FakeNode): void {
    this.targets.push(target);
  }
  disconnect(): void {
    this.targets = [];
  }
  start(): void {
    this.started = true;
  }
  stop(): void {
    this.stopped = true;
  }
}

interface FakeBuffer {
  channels: number;
  length: number;
  rate: number;
}

class FakeContext {
  state = 'suspended';
  currentTime = 0;
  sampleRate = 48000;
  destination = new FakeNode();
  sources: FakeNode[] = [];
  reverb = new FakeNode();
  buffers: FakeBuffer[] = [];
  createGain = (): FakeNode => new FakeNode();
  createStereoPanner = (): FakeNode => new FakeNode();
  createDynamicsCompressor = (): FakeNode => new FakeNode();
  createConvolver = (): FakeNode => this.reverb;
  createBufferSource = (): FakeNode => {
    const node = new FakeNode();
    this.sources.push(node);
    return node;
  };
  createBuffer = (channels: number, length: number, rate: number): object => {
    const buffer = { channels, length, rate };
    this.buffers.push(buffer);
    return Object.assign(buffer, { copyToChannel: () => undefined });
  };
  resume = async (): Promise<void> => {
    this.state = 'running';
  };
  suspend = async (): Promise<void> => {
    this.state = 'suspended';
  };
  /** Wie im Browser: Der Zustand wechselt erst später, in der Reihenfolge der Aufrufe. */
  delay(): () => void {
    const pending: string[] = [];
    this.resume = async () => void pending.push('running');
    this.suspend = async () => void pending.push('suspended');
    return () => pending.splice(0).forEach((state) => (this.state = state));
  }
}

const setup = (change: Partial<FakeContext> = {}) => {
  const ctx = Object.assign(new FakeContext(), change);
  const queue: (() => void)[] = [];
  const clock = { ms: 0 };
  const bus = new AudioBus({
    createContext: () => ctx as unknown as AudioContext,
    schedule: (work) => queue.push(work),
    // Jeder Blick auf die Uhr kostet 1 ms, so bleibt jede Scheibe klein und messbar.
    nowMs: () => (clock.ms += 1)
  });
  const drain = (): number => {
    let slices = 0;
    for (; queue.length > 0; slices += 1) queue.shift()?.();
    return slices;
  };
  const live = (): FakeNode[] => ctx.sources.filter((s) => s.started && !s.stopped);
  return { ctx, bus, queue, clock, drain, live };
};

afterEach(() => vi.unstubAllGlobals());

describe('AudioBus', () => {
  it('ohne AudioContext oder mit defektem bleibt alles still und wirft nichts', () => {
    const useAll = (bus: AudioBus): void => {
      bus.play('thud');
      bus.unlock();
      bus.setSpace('arena');
      bus.play('thud', { gain: 1, rate: 1, pan: 0.5 });
      bus.suspend();
      bus.resume();
      bus.setEnabled(false);
      bus.setEnabled(true);
    };
    const missing = new AudioBus();
    expect(() => useAll(missing)).not.toThrow();
    expect(missing.state).toBe('off');
    const broken = new AudioBus({
      createContext: () => {
        throw new Error('kaputt');
      }
    });
    expect(() => useAll(broken)).not.toThrow();
    expect(broken.state).toBe('off');
    const fail = (): never => {
      throw new Error('kaputt');
    };
    const { bus, drain } = setup({ createBufferSource: fail, createBuffer: fail, resume: () => Promise.reject(new Error('nein')), suspend: fail });
    expect(() => {
      useAll(bus);
      drain();
    }).not.toThrow();
  });

  it('ist bis zur ersten Geste gesperrt und erzeugt vorher nichts', async () => {
    const { bus, ctx, queue } = setup();
    bus.play('thud');
    expect(bus.state).toBe('locked');
    expect(queue).toHaveLength(0);
    bus.unlock();
    await Promise.resolve();
    expect(bus.state).toBe('running');
    expect(ctx.buffers).toHaveLength(0);
  });

  it('erzeugt alles in kleinen Scheiben und bleibt unter 3,1 MB, auch in der Arena', () => {
    const { bus, ctx, drain } = setup();
    bus.setSpace('arena');
    bus.unlock();
    expect(drain()).toBeGreaterThan(100);
    const variants = (arcade: boolean, drill = false): number => SOUND_IDS.filter((id) => (arcade || !SOUNDS[id].arcade) && (drill || !SOUNDS[id].drill) && !SOUNDS[id].feast && !SOUNDS[id].bench && !SOUNDS[id].guitar && !SOUNDS[id].harbour && !SOUNDS[id].tent && !SOUNDS[id].table && !SOUNDS[id].tale && !SOUNDS[id].pub).reduce((sum, id) => sum + SOUNDS[id].variants, 0);
    expect(ctx.buffers).toHaveLength(variants(false) + 1);
    expect(ctx.buffers.reduce((sum, b) => sum + b.channels * b.length * 4, 0)).toBeLessThan(3.1e6);
    expect(ctx.reverb.buffer?.rate).toBe(48000);
    // Die Klänge des Automaten kommen erst auf Wunsch dazu, und nur einmal.
    bus.prepareArcade();
    bus.prepareArcade();
    drain();
    expect(ctx.buffers).toHaveLength(variants(true) + 1);
    expect(ctx.buffers.reduce((sum, b) => sum + b.channels * b.length * 4, 0)).toBeLessThan(5.2e6);
    bus.prepareDrill();
    drain();
    expect(ctx.buffers).toHaveLength(variants(true, true) + 1);
    expect(ctx.buffers.reduce((sum, b) => sum + b.channels * b.length * 4, 0)).toBeLessThan(5.6e6);
  });

  it('spielt schon vor dem Ende der Erzeugung und nie zweimal dieselbe Variante', () => {
    const { bus, ctx, drain } = setup();
    bus.unlock();
    for (let i = 0; i < 6; i += 1) bus.play('thud');
    drain();
    for (let i = 0; i < 60; i += 1) bus.play('thud');
    expect(ctx.sources).toHaveLength(66);
    ctx.sources.forEach((source, i) => {
      expect(source.buffer).not.toBeNull();
      if (i > 0) expect(source.buffer).not.toBe(ctx.sources[i - 1].buffer);
    });
    expect(new Set(ctx.sources.map((s) => s.buffer)).size).toBe(SOUNDS.thud.variants);
  });

  it('höchstens 12 Stimmen, beendete machen Platz', () => {
    const { bus, ctx, live } = setup();
    bus.unlock();
    for (let i = 0; i < 40; i += 1) bus.play('ui');
    expect(live()).toHaveLength(12);
    expect(ctx.sources.slice(-12).every((s) => !s.stopped)).toBe(true);
    live().forEach((s) => s.onended?.());
    bus.play('ui');
    expect(ctx.sources.filter((s) => s.stopped)).toHaveLength(28);
  });

  it('reicht Lautstärke, Tempo und Richtung begrenzt weiter', () => {
    const { bus, ctx } = setup();
    bus.unlock();
    bus.play('thud', { gain: 0.5, rate: 1.05, pan: 3 });
    const [source] = ctx.sources;
    expect(source.playbackRate.value).toBe(1.05);
    const gain = source.targets[0];
    expect(gain.gain.value).toBe(0.5);
    expect(gain.targets[0].pan.value).toBe(1);
  });

  it('ausgeschaltet verstummt sofort, wieder eingeschaltet spielt weiter', async () => {
    const { bus, ctx, live } = setup();
    bus.unlock();
    await Promise.resolve();
    bus.play('applause');
    bus.setEnabled(false);
    expect(bus.state).toBe('off');
    expect(live()).toHaveLength(0);
    bus.play('thud');
    expect(ctx.sources).toHaveLength(1);
    bus.setEnabled(true);
    bus.play('thud');
    expect(live()).toHaveLength(1);
  });

  it('mit ausgeschaltetem Ton gestartet, klingt es sofort nach dem Einschalten', async () => {
    const { bus, ctx } = setup();
    bus.setEnabled(false);
    bus.unlock();
    expect(bus.state).toBe('off');
    bus.setEnabled(true);
    await Promise.resolve();
    expect(bus.state).toBe('running');
    bus.play('ui');
    expect(ctx.sources).toHaveLength(1);
  });

  it('staut im Hintergrund keine Klänge an', async () => {
    const { bus, ctx, clock } = setup();
    bus.unlock();
    await Promise.resolve();
    bus.suspend();
    expect(bus.state).toBe('locked');
    bus.play('thud');
    expect(ctx.sources).toHaveLength(0);
    bus.resume();
    await Promise.resolve();
    expect(bus.state).toBe('running');
    bus.play('thud');
    expect(ctx.sources).toHaveLength(1);
    // Das Betriebssystem unterbricht den Ton, ohne dass das Spiel davon weiß.
    ctx.state = 'interrupted';
    clock.ms += 1000;
    bus.play('thud');
    expect(ctx.sources).toHaveLength(1);
    bus.unlock();
    bus.play('thud');
    expect(ctx.sources).toHaveLength(2);
  });

  it('wacht auf, auch wenn das Anhalten beim Zurückkehren noch läuft', async () => {
    const { bus, ctx, clock } = setup();
    bus.unlock();
    await Promise.resolve();
    const settle = ctx.delay();
    bus.suspend();
    bus.resume();
    settle();
    expect(ctx.state).toBe('running');
    expect(bus.state).toBe('running');
    clock.ms += 1000;
    bus.play('thud');
    expect(ctx.sources).toHaveLength(1);
  });

  it('ausgeschaltet schläft der Ton und wacht beim Einschalten auf, aber nie im Hintergrund', async () => {
    const { bus, ctx, clock, drain } = setup();
    bus.unlock();
    await Promise.resolve();
    bus.setEnabled(false);
    // Kurz aus und wieder an hält nichts an.
    bus.setEnabled(true);
    drain();
    expect(ctx.state).toBe('running');
    bus.setEnabled(false);
    expect(ctx.state).toBe('running');
    drain();
    expect(ctx.state).toBe('suspended');
    bus.suspend();
    bus.setEnabled(true);
    expect(ctx.state).toBe('suspended');
    bus.setEnabled(false);
    bus.resume();
    expect(ctx.state).toBe('suspended');
    bus.setEnabled(true);
    expect(ctx.state).toBe('running');
    clock.ms += 1000;
    bus.play('ui');
    expect(ctx.sources).toHaveLength(1);
  });

  it('trocken läuft kein Hall, und ein Wechsel lädt den neuen Raum', () => {
    const { bus, ctx, drain } = setup();
    bus.unlock();
    drain();
    bus.play('thud');
    const room = ctx.sources[0].targets[0].targets[0];
    expect(room.targets).toContain(ctx.reverb);
    const pub = ctx.reverb.buffer?.length ?? 0;
    bus.setSpace('dry');
    drain();
    expect(room.targets).not.toContain(ctx.reverb);
    expect(room.targets).toHaveLength(1);
    bus.setSpace('arena');
    drain();
    expect(room.targets).toContain(ctx.reverb);
    expect(ctx.reverb.buffer?.length).toBeGreaterThan(pub * 3);
  });
});

describe('Vibration', () => {
  it('sendet das Muster nur, wenn erlaubt und vorhanden', () => {
    const spy = vi.fn();
    vi.stubGlobal('navigator', { vibrate: spy });
    buzz('strong', true);
    buzz('land', false);
    vibrate(true, 18);
    expect(spy.mock.calls).toEqual([[HAPTICS.strong], [18]]);
    vi.stubGlobal('navigator', {});
    expect(() => buzz('win', true)).not.toThrow();
  });
});
