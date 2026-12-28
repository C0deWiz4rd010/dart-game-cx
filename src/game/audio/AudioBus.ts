import { createRng } from '../rules/rng';
import { SOUNDS, SOUND_IDS, SPACES, bake, roomImpulse, variantSeed, type SoundId, type Track } from './synth';

export type Space = 'dry' | 'pub' | 'arena';

export interface PlayOptions {
  /** 1 = so laut wie erzeugt. */
  gain?: number;
  /** Abspieltempo: verändert Tonhöhe und Länge zugleich. */
  rate?: number;
  /** -1 links bis 1 rechts. */
  pan?: number;
}

/** Anschlüsse für Aufnahmen. `bed` umgeht den Begrenzer, sonst pumpte die Musik bei jedem Einschlag. */
export interface Outlets {
  ctx: AudioContext;
  bed: GainNode;
  room: GainNode;
}

export interface AudioBusOptions {
  /** Einmal, sobald der Browser Ton erlaubt. */
  onStart?: (outlets: Outlets) => void;
  createContext?: () => AudioContext;
  /** Ruft die Arbeit später wieder auf. Tests setzen hier ihre eigene Uhr ein. */
  schedule?: (work: () => void, delayMs: number) => void;
  nowMs?: () => number;
}

type Group = 'arcade' | 'drill' | 'feast' | 'bench' | 'guitar' | 'harbour' | 'tent' | 'table' | 'tale' | 'pub';
const GROUPS: readonly Group[] = ['arcade', 'drill', 'feast', 'bench', 'guitar', 'harbour', 'tent', 'table', 'tale', 'pub'];

interface Task {
  id: SoundId | 'room';
  track: Track;
  done: (samples: Float32Array<ArrayBuffer>) => void;
}

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const MAX_VOICES = 12;
/** So lange darf die Klangerzeugung je Aufruf rechnen, danach ist das Bild wieder dran. */
const SLICE_MS = 3;
/** So lange nach der Geste darf ein Klang auf den noch startenden Browser-Ton warten. */
const WAKE_MS = 400;
/** Erst wenn der Nachhall verklungen ist, sonst käme sein Rest beim Einschalten nach. */
const SLEEP_MS = 2000;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Quelle > Lautstärke > Richtung > trocken und Raumhall > Begrenzer > Ausgang. Ton darf ausfallen, aber nie das Spiel stören. */
export class AudioBus {
  private readonly schedule: (work: () => void, delayMs: number) => void;
  private readonly nowMs: () => number;
  private readonly createContext: () => AudioContext;
  private readonly onStart: (outlets: Outlets) => void;
  private readonly rng = createRng(1);
  private readonly ready = new Map<SoundId, AudioBuffer[]>();
  private readonly last = new Map<SoundId, AudioBuffer>();
  private readonly tasks: Task[] = [];
  private voices: Voice[] = [];
  private graph: { ctx: AudioContext; dry: GainNode; room: GainNode; reverb: ConvolverNode; wet: GainNode; master: GainNode } | null = null;
  private broken = false;
  private enabled = true;
  private readonly queued = new Set<SoundId>();
  /** Welche Klänge nur auf Wunsch geladen werden und schon verlangt sind. */
  private readonly wanted: Record<Group, boolean> = { arcade: false, drill: false, feast: false, bench: false, guitar: false, harbour: false, tent: false, table: false, tale: false, pub: false };
  private held = false;
  /** Zuletzt wurde Anhalten verlangt. `ctx.state` meldet das erst verspätet. */
  private asleep = false;
  private wokenAt = -Infinity;
  private space: Space = 'pub';
  private working = false;

  constructor(options: AudioBusOptions = {}) {
    this.createContext = options.createContext ?? (() => new AudioContext());
    this.schedule = options.schedule ?? ((work, delayMs) => setTimeout(work, delayMs));
    this.nowMs = options.nowMs ?? (() => performance.now());
    this.onStart = options.onStart ?? (() => undefined);
  }

  get state(): 'off' | 'locked' | 'running' {
    if (this.broken || !this.enabled) return 'off';
    return this.graph?.ctx.state === 'running' && !this.held ? 'running' : 'locked';
  }

  /** Bei jeder Geste aufrufen. Browser geben Ton erst dann frei, bei Touch oft erst beim Abheben. */
  unlock(): void {
    if (this.broken || !this.enabled) return;
    if (!this.graph) {
      try {
        this.graph = this.build(this.createContext());
        this.enqueueAll();
        this.applySpace();
        const { ctx, master, room } = this.graph;
        this.safely(() => {
          const bed = ctx.createGain();
          bed.connect(master);
          this.onStart({ ctx, bed, room });
        });
      } catch {
        this.broken = true;
        this.graph = null;
        return;
      }
    }
    this.wake();
  }

  /** Liefert einen Griff, der diesen Klang wieder ausblendet. */
  play(id: SoundId, o: PlayOptions = {}): () => void {
    let own: Voice | null = null;
    const hush = (): void => {
      if (own && this.voices.includes(own)) this.release(own, 0.03);
    };
    const { graph } = this;
    if (!graph || !this.enabled || this.held) return hush;
    const { ctx } = graph;
    // Bei angehaltenem Ton würden sich Klänge stauen und später alle zugleich losbrechen.
    if (ctx.state !== 'running' && this.nowMs() - this.wokenAt > WAKE_MS) return hush;
    this.safely(() => {
      const buffer = this.pick(id);
      if (!buffer) return;
      while (this.voices.length >= MAX_VOICES) this.release(this.voices[0]);
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = clamp(o.rate ?? 1, 0.25, 4);
      gain.gain.value = clamp(o.gain ?? 1, 0, 2);
      source.connect(gain);
      const nodes: AudioNode[] = [source, gain];
      if (o.pan) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = clamp(o.pan, -1, 1);
        gain.connect(pan);
        nodes.push(pan);
      }
      nodes[nodes.length - 1].connect(SOUNDS[id].room ? graph.room : graph.dry);
      const voice: Voice = { source, gain };
      source.onended = () => {
        nodes.forEach((node) => node.disconnect());
        this.voices = this.voices.filter((other) => other !== voice);
      };
      source.start();
      this.voices.push(voice);
      own = voice;
    });
    return hush;
  }

  setEnabled(enabled: boolean): void {
    if (enabled === this.enabled) return;
    this.enabled = enabled;
    this.safely(() => {
      if (!enabled) [...this.voices].forEach((voice) => this.release(voice));
      this.graph?.master.gain.setTargetAtTime(enabled ? 1 : 0, this.graph.ctx.currentTime, 0.01);
    });
    if (!this.graph) {
      // Wer den Ton einschaltet, hat gerade getippt. Diese Geste kam noch vor dem Umschalten an.
      if (enabled && !this.held) this.unlock();
      return;
    }
    if (!enabled) {
      this.schedule(() => {
        if (!this.enabled) this.sleep();
      }, SLEEP_MS);
    } else if (!this.held) this.wake();
  }

  setSpace(space: Space): void {
    if (space === this.space) return;
    this.space = space;
    this.safely(() => this.applySpace());
  }

  /** Beim Verlassen des Tabs. */
  suspend(): void {
    this.held = true;
    this.sleep();
  }

  resume(): void {
    this.held = false;
    if (this.graph && this.enabled) this.wake();
  }

  private sleep(): void {
    const { graph } = this;
    if (!graph) return;
    this.asleep = true;
    this.safely(() => this.quietly(graph.ctx.suspend()));
  }

  private wake(): void {
    const { graph } = this;
    this.held = false;
    if (!graph || (graph.ctx.state === 'running' && !this.asleep)) return;
    this.asleep = false;
    this.wokenAt = this.nowMs();
    this.safely(() => this.quietly(graph.ctx.resume()));
  }

  private build(ctx: AudioContext): NonNullable<AudioBus['graph']> {
    const dry = ctx.createGain();
    const room = ctx.createGain();
    const reverb = ctx.createConvolver();
    const wet = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    const master = ctx.createGain();
    // Greift nur bei Spitzen und lässt schnell wieder los, damit leise Klänge nicht pumpen.
    limiter.threshold.value = -5;
    limiter.knee.value = 4;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.08;
    room.connect(dry);
    reverb.connect(wet);
    wet.connect(limiter);
    dry.connect(limiter);
    limiter.connect(master);
    master.connect(ctx.destination);
    return { ctx, dry, room, reverb, wet, master };
  }

  /** Klänge des Automaten kosten rund 2 MB und kommen erst dazu, wenn einer da ist. */
  prepareArcade(): void {
    this.prepare('arcade');
  }

  /** Dosen, Ballons, Wasser und Metronom gibt es nur in den Übungen. */
  prepareDrill(): void {
    this.prepare('drill');
  }

  /** Kalles Glocke, sobald ein Aufstieg ansteht. */
  prepareFeast(): void {
    this.prepare('feast');
  }

  /** Sobald jemand zur Luftgitarre greift. */
  prepareGuitar(): void {
    this.prepare('guitar');
  }

  /** Nebelhorn und Knarren, sobald man am Hafen ist. */
  prepareHarbour(): void {
    this.prepare('harbour');
  }

  /** Tusch und Pfiffe fürs Festzelt. */
  prepareTent(): void {
    this.prepare('tent');
  }

  /** Was nur in den Szenen der Geschichte vorkommt. */
  prepareTale(): void {
    this.prepare('tale');
  }

  /** Glocken, Spulen und Federn der Spielhallengeräte. */
  prepareTable(): void {
    this.prepare('table');
  }

  /** Schnurren und Maunzen. */
  preparePub(): void {
    this.prepare('pub');
  }

  prepareBench(): void {
    this.prepare('bench');
  }

  private prepare(group: Group): void {
    if (this.wanted[group]) return;
    this.wanted[group] = true;
    if (this.graph) this.enqueueAll();
  }

  private enqueueAll(): void {
    for (const id of SOUND_IDS) {
      if (this.queued.has(id) || GROUPS.some((group) => SOUNDS[id][group] && !this.wanted[group])) continue;
      this.queued.add(id);
      this.enqueue(id);
    }
  }

  private enqueue(id: SoundId): void {
    const { rate, variants, create } = SOUNDS[id];
    for (let variant = 0; variant < variants; variant += 1) {
      this.tasks.push({
        id,
        track: create(createRng(variantSeed(id, variant)), rate),
        done: (samples) => {
          const buffer = this.bufferOf([samples], rate);
          this.ready.set(id, [...(this.ready.get(id) ?? []), buffer]);
        }
      });
    }
    this.work();
  }

  private applySpace(): void {
    const { graph, space } = this;
    if (!graph) return;
    for (let i = this.tasks.length - 1; i >= 0; i -= 1) if (this.tasks[i].id === 'room') this.tasks.splice(i, 1);
    // Ohne Zulauf kostet der Hall keine Rechenzeit.
    graph.room.disconnect();
    graph.room.connect(graph.dry);
    if (space === 'dry') return;
    const { rt60, wet } = SPACES[space];
    // Der Falter verlangt die Abtastrate des Browsers. Bei sehr hohen Raten reicht ein Kanal, das spart Speicher.
    const rate = graph.ctx.sampleRate;
    const channels: Float32Array<ArrayBuffer>[] = [];
    const count = rate > 50000 ? 1 : 2;
    for (let channel = 0; channel < count; channel += 1) {
      this.tasks.push({
        id: 'room',
        track: roomImpulse(createRng(channel + 1), rate, rt60),
        done: (samples) => {
          channels.push(samples);
          if (channels.length < count) return;
          graph.reverb.buffer = this.bufferOf(channels, rate);
          graph.wet.gain.value = wet;
          graph.room.connect(graph.reverb);
        }
      });
    }
    this.work();
  }

  private bufferOf(channels: Float32Array<ArrayBuffer>[], rate: number): AudioBuffer {
    if (!this.graph) throw new Error('Kein Ton');
    const buffer = this.graph.ctx.createBuffer(channels.length, channels[0].length, rate);
    channels.forEach((samples, channel) => buffer.copyToChannel(samples, channel));
    return buffer;
  }

  /** Erzeugt alle Klänge nach und nach. Je Aufruf höchstens ein paar Millisekunden. */
  private work(): void {
    if (this.working || this.tasks.length === 0) return;
    this.working = true;
    this.schedule(() => {
      this.working = false;
      const started = this.nowMs();
      this.safely(() => {
        while (this.tasks.length > 0 && this.nowMs() - started < SLICE_MS) {
          const task = this.tasks[0];
          task.track.jobs.shift()?.();
          if (task.track.jobs.length === 0) this.complete(task);
        }
      });
      this.work();
    }, 16);
  }

  private complete(task: Task): void {
    this.tasks.splice(this.tasks.indexOf(task), 1);
    task.done(bake(task.track));
  }

  /** Nie zweimal hintereinander dieselbe Variante. Fehlt noch eine, wird genau eine sofort fertig gerechnet. */
  private pick(id: SoundId): AudioBuffer | undefined {
    const last = this.last.get(id);
    const others = (): AudioBuffer[] => (this.ready.get(id) ?? []).filter((buffer) => buffer !== last);
    if (others().length === 0) {
      const task = this.tasks.find((entry) => entry.id === id);
      if (task) this.complete(task);
    }
    const choice = others();
    const buffer = choice.length > 0 ? choice[Math.floor(this.rng.next() * choice.length)] : last;
    if (buffer) this.last.set(id, buffer);
    return buffer;
  }

  /** Kurz ausblenden statt abschneiden, sonst knackt es. */
  private release(voice: Voice, tau = 0.004): void {
    this.voices = this.voices.filter((other) => other !== voice);
    this.safely(() => {
      const now = this.graph?.ctx.currentTime ?? 0;
      voice.gain.gain.setTargetAtTime(0, now, tau);
      voice.source.stop(now + tau * 7.5);
    });
  }

  private quietly(promise: Promise<void> | undefined): void {
    promise?.catch(() => undefined);
  }

  private safely(work: () => void): void {
    try {
      work();
    } catch {
      // Ein stummer Klang ist besser als ein stehendes Spiel.
    }
  }
}
