import { describe, expect, it } from 'vitest';
import { Announcer, type CallTable } from '../src/game/audio/Announcer';
import type { Outlets } from '../src/game/audio/AudioBus';
import { callFor, freshLog, type CallerId, type CallerSettings } from '../src/game/audio/caller';
import type { FlowEffect, MatchState } from '../src/game/flow/matchFlow';
import { defaultSave, parseSave } from '../src/game/save/schema';

const at = (change: Partial<MatchState> & { rests?: number[] } = {}): MatchState => {
  const { rests = [301, 301], ...rest } = change;
  return { format: { mode: 'x01' }, phase: 'visitEnd', seat: 0, unitNo: 0, visitNo: 4, dartInVisit: 0, unitsWon: [0, 0], unitsToWin: 3, mode: { cfg: { start: 501, out: 'double' }, rests }, ...rest } as unknown as MatchState;
};
const closed = (score: number, bust = false): FlowEffect => ({ t: 'visitClosed', seat: 0, score, bust });
const aims: FlowEffect = { t: 'phase', phase: 'aiming' };

describe('Was der Ansager ruft', () => {
  it('nennt jede Aufnahme, bei nichts und beim Überwerfen „No score“', () => {
    expect(callFor(closed(60), at(), 'all', freshLog())).toEqual({ id: '60', waits: false });
    expect(callFor(closed(0), at(), 'all', freshLog())?.id).toBe('null');
    expect(callFor(closed(57, true), at(), 'all', freshLog())?.id).toBe('null');
  });

  it('meldet sich bei „Nur große Momente“ erst ab 140, zum Leg und zum Match', () => {
    expect(callFor(closed(139), at(), 'big', freshLog())).toBeNull();
    expect(callFor(closed(180), at(), 'big', freshLog())?.id).toBe('180');
    expect(callFor({ t: 'unitWon', seat: 0, darts: 15 }, at({ phase: 'unitEnd' }), 'big', freshLog())?.id).toBe('leg');
    expect(callFor({ t: 'matchWon', seat: 0 }, at({ phase: 'result' }), 'big', freshLog())?.id).toBe('match');
    expect(callFor(aims, at({ phase: 'aiming', rests: [40, 200] }), 'big', freshLog())).toBeNull();
  });

  it('sagt beim Ausmachen nicht erst die Punkte und beim Matchgewinn nicht auch noch das Leg an', () => {
    expect(callFor(closed(40), at({ phase: 'unitEnd' }), 'all', freshLog())).toBeNull();
    expect(callFor({ t: 'unitWon', seat: 0, darts: 15 }, at({ phase: 'result' }), 'all', freshLog())).toBeNull();
  });

  it('eröffnet jedes Leg, nennt den Rest nur, wenn er zu schaffen ist, und bittet einmal um Ruhe', () => {
    const log = freshLog();
    expect(callFor(aims, at({ phase: 'aiming', visitNo: 0 }), 'all', log)).toEqual({ id: 'los', waits: true });
    expect(callFor(aims, at({ phase: 'aiming', visitNo: 0 }), 'all', log)).toBeNull();
    expect(callFor(aims, at({ phase: 'aiming', visitNo: 5, rests: [169, 300] }), 'all', log)).toBeNull();
    expect(callFor(aims, at({ phase: 'aiming', visitNo: 6, rests: [40, 300] }), 'all', log)?.id).toBe('r40');
    const point = { phase: 'aiming', unitsWon: [2, 0], rests: [40, 300] } as const;
    expect(callFor(aims, at({ ...point, unitsWon: [2, 0], visitNo: 7 }), 'all', log)?.id).toBe('ruhe');
    expect(callFor(aims, at({ ...point, unitsWon: [2, 0], visitNo: 9 }), 'all', log)?.id).toBe('r40');
  });

  it('schweigt mitten in der Aufnahme und in anderen Spielen', () => {
    expect(callFor(aims, at({ phase: 'aiming', dartInVisit: 1, rests: [40, 300] }), 'all', freshLog())).toBeNull();
    expect(callFor(closed(60), at({ format: { mode: 'cricket' } as MatchState['format'] }), 'all', freshLog())).toBeNull();
  });
});

class FakeNode {
  gain = { value: 1, setTargetAtTime: () => undefined };
  delayTime = { value: 0 };
  frequency = { value: 0 };
  playbackRate = { value: 1 };
  type = '';
  buffer: unknown = null;
  started = false;
  stopped = false;
  onended: (() => void) | null = null;
  connect(): void {}
  disconnect(): void {}
  start(): void {
    this.started = true;
  }
  stop(): void {
    this.stopped = true;
  }
}
const flush = async (): Promise<void> => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
};
const VOICE = { '60': [[0, 5000], [5000, 5000]], '180': [[10000, 15000]], match: [[25000, 9000]], r40: [[34000, 6000]], los: [[40000, 5000]] } as Record<string, [number, number][]>;
const TABLE: CallTable = { rate: 24000, kbit: 40, voices: { arena: VOICE, donner: VOICE, schotte: VOICE } };

const setup = () => {
  const sources: FakeNode[] = [];
  const queue: { work: () => void; delayMs: number }[] = [];
  const loads: CallerId[] = [];
  const cuts: number[] = [];
  const net = { broken: false };
  const make = (): FakeNode => new FakeNode();
  const ctx = { state: 'running', currentTime: 0, createGain: make, createDelay: make, createBiquadFilter: make, createBufferSource: () => {
    const node = make();
    sources.push(node);
    return node;
  } };
  const announcer = new Announcer({
    table: async () => TABLE,
    load: async (id) => {
      loads.push(id);
      if (net.broken) throw new Error('kein Netz');
      return new ArrayBuffer(50000);
    },
    decode: async (bytes) => {
      cuts.push(bytes.byteLength);
      return {} as AudioBuffer;
    },
    schedule: (work, delayMs) => void queue.push({ work, delayMs }),
    random: () => 0
  });
  announcer.start({ ctx, bed: make(), room: make() } as unknown as Outlets);
  const run = async (): Promise<number[]> => {
    await flush();
    const jobs = queue.splice(0);
    for (const { work } of jobs) work();
    await flush();
    return jobs.map(({ delayMs }) => delayMs);
  };
  return { announcer, ctx, sources, queue, loads, cuts, net, run };
};
const ON: CallerSettings = { on: true, voice: 'arena', when: 'all', gain: 1 };

describe('Announcer', () => {
  it('lädt nichts, solange er aus ist, und sonst nur die gewählte Stimme', async () => {
    const { announcer, loads } = setup();
    announcer.use(null);
    announcer.use({ ...ON, on: false });
    announcer.follow(closed(60), at());
    await flush();
    expect(loads).toEqual([]);
    announcer.use(ON);
    announcer.follow(closed(60), at());
    await flush();
    expect(loads).toEqual([]);
    announcer.begin();
    announcer.use(ON);
    await flush();
    expect(loads).toEqual(['arena']);
  });

  it('nimmt nie zweimal hintereinander dieselbe Fassung und fällt sich bei neuen Punkten ins Wort', async () => {
    const { announcer, sources, run } = setup();
    announcer.use(ON);
    announcer.begin();
    await flush();
    announcer.follow(closed(60), at());
    announcer.follow(closed(60), at());
    await run();
    expect(sources).toHaveLength(1);
    announcer.follow(closed(180), at());
    expect(sources[0].stopped).toBe(true);
    await run();
    expect(sources).toHaveLength(2);
  });

  it('wartet mit dem Rest, bis die Punkte gesagt sind, und lässt ihn weg, wenn es zu spät würde', async () => {
    const { announcer, sources, queue, run } = setup();
    announcer.use(ON);
    announcer.begin();
    await flush();
    announcer.follow(closed(60), at());
    announcer.follow(aims, at({ phase: 'aiming', rests: [40, 300] }));
    // 5000 Byte bei 40 kbit sind eine Sekunde, dazu Atem und Pause.
    expect(queue.map(({ delayMs }) => Math.round(delayMs))).toEqual([90, 1310]);
    await run();
    expect(sources).toHaveLength(2);
    announcer.follow(closed(180), at());
    announcer.follow(aims, at({ phase: 'aiming', visitNo: 6, rests: [40, 300] }));
    expect(queue).toHaveLength(1);
  });

  it('verstummt beim Verlassen, auch wenn der Satz noch aussteht', async () => {
    const { announcer, sources, run } = setup();
    announcer.use(ON);
    announcer.begin();
    await flush();
    announcer.follow(closed(60), at());
    announcer.end();
    await run();
    expect(sources).toHaveLength(0);
    expect(announcer.leftMs).toBe(0);
  });

  it('spielt eine Probe jeder Stimme und kehrt zum Match zur gewählten zurück', async () => {
    const { announcer, sources, loads, run, net } = setup();
    announcer.use(ON);
    announcer.begin();
    await flush();
    expect(await announcer.sample('donner', 1)).toBe(true);
    await run();
    expect(sources).toHaveLength(2);
    announcer.begin();
    await flush();
    expect(loads).toEqual(['arena', 'donner', 'arena']);
    net.broken = true;
    expect(await announcer.sample('schotte', 1)).toBe(false);
  });

  it('meldet keinen Fehler, wenn man schnell zur nächsten Probe wechselt', async () => {
    const { announcer, sources, run } = setup();
    const both = await Promise.all([announcer.sample('donner', 1), announcer.sample('arena', 1)]);
    expect(both).toEqual([true, true]);
    await run();
    expect(sources).toHaveLength(2);
  });

  it('sagt nichts, was er nicht kennt', async () => {
    const { announcer, queue } = setup();
    announcer.use(ON);
    announcer.begin();
    await flush();
    announcer.follow(closed(61), at());
    expect(queue).toHaveLength(0);
  });
});

describe('Ansager im Spielstand', () => {
  it('fehlt anfangs, übersteht Speichern und verwirft Unsinn', () => {
    expect(defaultSave().settings.caller).toBeUndefined();
    const save = defaultSave();
    save.settings.caller = { on: true, voice: 'schotte', when: 'big', gain: 0.8 };
    expect(parseSave(JSON.parse(JSON.stringify(save))).settings.caller).toEqual(save.settings.caller);
    expect(parseSave({ ...save, settings: { ...save.settings, caller: { on: 1, voice: 'x', gain: 99 } } }).settings.caller).toEqual({ on: false, voice: 'arena', when: 'all', gain: 1.3 });
  });
});
