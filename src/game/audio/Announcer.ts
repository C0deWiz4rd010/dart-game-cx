import type { FlowEffect, MatchState } from '../flow/matchFlow';
import { decodeClip } from './Ambience';
import type { Outlets } from './AudioBus';
import { callFor, freshLog, type Call, type CallerId, type CallerSettings, type CallLog } from './caller';

/** Je Stimme und Ruf eine oder mehrere Fassungen: Anfang und Länge in der Datei, in Bytes. */
export interface CallTable {
  rate: number;
  /** Tausend Bit je Sekunde, daraus ergibt sich die Dauer. */
  kbit: number;
  voices: Record<CallerId, Record<string, [from: number, size: number][]>>;
}

export interface AnnouncerOptions {
  table?: () => Promise<CallTable>;
  load?: (voice: CallerId) => Promise<ArrayBuffer>;
  decode?: (bytes: ArrayBuffer, rate: number, ctx: AudioContext) => Promise<AudioBuffer>;
  schedule?: (work: () => void, delayMs: number) => void;
  random?: () => number;
}

/** So lange holt er Luft. Immer gleich schnell klänge nach Automat. */
const BREATH_MS = [90, 260] as const;
/** Pause zwischen Punkten und „You require“. */
const GAP_MS = [220, 420] as const;
/** Wer so lange warten müsste, sagt lieber nichts mehr. */
const LATE_MS = 2600;
/** Kleine Schwankung im Tempo, auch bei derselben Aufnahme. */
const SWAY = 0.012;
/** Der Hall aus der Tiefe des Saals. */
const ECHO = { delayS: 0.105, gain: 0.16, lowpassHz: 3800 } as const;
const RETRY_MS = 20000;
/** Pause zwischen den beiden Rufen der Hörprobe. */
const SAMPLE_GAP_MS = 500;

const fetchVoice = async (voice: CallerId): Promise<ArrayBuffer> => {
  const response = await fetch(`./assets/ansager/${voice}.mp3`);
  if (!response.ok) throw new Error(`${voice}: ${response.status}`);
  return response.arrayBuffer();
};
const fetchTable = async (): Promise<CallTable> => (await import('./ansager.json')).default as unknown as CallTable;

/** Der Ansager der großen Turniere. Geladen wird nur die gewählte Stimme, und fehlt etwas, schweigt er. */
export class Announcer {
  private readonly table: NonNullable<AnnouncerOptions['table']>;
  private readonly load: NonNullable<AnnouncerOptions['load']>;
  private readonly decode: NonNullable<AnnouncerOptions['decode']>;
  private readonly schedule: NonNullable<AnnouncerOptions['schedule']>;
  private readonly random: () => number;
  private out: Outlets | null = null;
  private mouth: GainNode | null = null;
  private calls: CallTable | null = null;
  /** Läuft gerade ein großes Turnier? Vorher wird nichts geladen. */
  private onStage = false;
  /** Nur die gewählte Stimme bleibt im Speicher. */
  private voice: { id: CallerId; bytes: ArrayBuffer } | null = null;
  private wanted: CallerId | null = null;
  private pending: { id: CallerId; done: Promise<boolean> } | null = null;
  private settings: CallerSettings | null = null;
  private log: CallLog = freshLog();
  private readonly last = new Map<string, number>();
  private speaking: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Jeder neue Satz macht ältere, die noch warten, ungültig. */
  private turn = 0;
  private endsAt = 0;

  constructor(options: AnnouncerOptions = {}) {
    this.table = options.table ?? fetchTable;
    this.load = options.load ?? fetchVoice;
    this.decode = options.decode ?? decodeClip;
    this.schedule = options.schedule ?? ((work, delayMs) => setTimeout(work, delayMs));
    this.random = options.random ?? Math.random;
  }

  /** Sobald der Browser Ton erlaubt. */
  start(out: Outlets): void {
    if (this.out) return;
    this.out = out;
    const { ctx, room } = out;
    const mouth = ctx.createGain();
    const delay = ctx.createDelay(0.5);
    const soft = ctx.createBiquadFilter();
    const echo = ctx.createGain();
    delay.delayTime.value = ECHO.delayS;
    soft.type = 'lowpass';
    soft.frequency.value = ECHO.lowpassHz;
    echo.gain.value = ECHO.gain;
    mouth.gain.value = this.settings?.gain ?? 1;
    mouth.connect(room);
    mouth.connect(delay);
    delay.connect(soft);
    soft.connect(echo);
    echo.connect(room);
    this.mouth = mouth;
  }

  /** `null` heißt: kein Ansager, zum Beispiel ohne Ton. */
  use(settings: CallerSettings | null): void {
    this.settings = settings?.on ? settings : null;
    if (settings && this.mouth) this.mouth.gain.value = settings.gain;
    if (!this.settings) return this.stop();
    if (this.onStage) void this.fetch(this.settings.voice);
  }

  /** Ein Turniermatch beginnt, er hat noch nichts gesagt. */
  begin(): void {
    this.stop();
    this.onStage = true;
    this.log = freshLog();
    // In den Optionen lief vielleicht zuletzt die Probe einer anderen Stimme.
    if (this.settings) void this.fetch(this.settings.voice);
  }

  follow(effect: FlowEffect, state: MatchState): void {
    if (!this.settings || !this.onStage) return;
    const call = callFor(effect, state, this.settings.when, this.log);
    if (call) this.say(call);
  }

  /** Das Match ist zu, er geht von der Bühne. */
  end(): void {
    this.onStage = false;
    this.stop();
  }

  /** So lange spricht er noch. Der Jubel wartet darauf. */
  get leftMs(): number {
    return this.out ? Math.max((this.endsAt - this.out.ctx.currentTime) * 1000, 0) : 0;
  }

  /** Fällt ihm mitten im Wort das Mikrofon aus der Hand, etwa beim Verlassen des Matches. */
  stop(): void {
    this.turn += 1;
    this.endsAt = 0;
    this.fade();
  }

  /** „One hundred and eighty“ und „Game shot, and the match“ zum Anhören. `false`, wenn die Stimme nicht zu laden war. */
  async sample(id: CallerId, gain: number): Promise<boolean> {
    this.stop();
    const { turn } = this;
    const ready = await this.fetch(id);
    // Inzwischen läuft eine andere Probe, das ist kein Fehler.
    if (this.turn !== turn) return true;
    if (!ready || this.voice?.id !== id) return false;
    if (this.mouth) this.mouth.gain.value = gain;
    const first = this.speak('180', 60);
    this.speak('match', first + SAMPLE_GAP_MS, false);
    return true;
  }

  private say({ id, waits }: Call): void {
    if (!waits) {
      this.stop();
      this.speak(id, this.between(BREATH_MS));
      return;
    }
    const { leftMs } = this;
    const wait = leftMs + this.between(leftMs > 0 ? GAP_MS : BREATH_MS);
    if (wait <= LATE_MS) this.speak(id, wait, false);
  }

  private between([low, high]: readonly [number, number]): number {
    return low + (high - low) * this.random();
  }

  /** Liefert, in wie vielen Millisekunden er ausgeredet hat. Kennt er den Satz nicht, sagt er nichts. */
  private speak(id: string, delayMs: number, replaces = true): number {
    const { out, calls, voice } = this;
    const takes = voice && calls?.voices[voice.id][id];
    if (!out || !calls || !voice || !takes?.length || out.ctx.state !== 'running') return 0;
    if (replaces) this.turn += 1;
    const { turn } = this;
    const [from, size] = takes[this.choose(`${voice.id}-${id}`, takes.length)];
    const ms = (size * 8) / calls.kbit;
    this.endsAt = out.ctx.currentTime + (delayMs + ms) / 1000;
    const ready = this.decode(voice.bytes.slice(from, from + size), calls.rate, out.ctx).catch(() => null);
    this.schedule(() => {
      void ready.then((buffer) => {
        if (buffer && this.turn === turn) this.play(buffer);
      });
    }, delayMs);
    return delayMs + ms;
  }

  /** Nie zweimal hintereinander dieselbe Fassung. */
  private choose(key: string, count: number): number {
    const last = this.last.get(key);
    const free = Array.from({ length: count }, (_, i) => i).filter((i) => count === 1 || i !== last);
    const take = free[Math.min(Math.floor(this.random() * free.length), free.length - 1)];
    this.last.set(key, take);
    return take;
  }

  private play(buffer: AudioBuffer): void {
    const { out, mouth } = this;
    if (!out || !mouth || out.ctx.state !== 'running') return;
    this.fade();
    const source = out.ctx.createBufferSource();
    const gain = out.ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 1 + (this.random() * 2 - 1) * SWAY;
    source.connect(gain);
    gain.connect(mouth);
    const own = { source, gain };
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (this.speaking === own) this.speaking = null;
    };
    source.start();
    this.speaking = own;
  }

  private fade(): void {
    const { speaking, out } = this;
    this.speaking = null;
    if (!speaking || !out) return;
    const now = out.ctx.currentTime;
    speaking.gain.gain.setTargetAtTime(0, now, 0.03);
    speaking.source.stop(now + 0.25);
  }

  /** Lädt eine Stimme. `false`, wenn sie nicht zu haben war oder inzwischen eine andere gefragt ist. */
  private async fetch(id: CallerId): Promise<boolean> {
    this.wanted = id;
    if (this.voice?.id === id) return true;
    if (this.pending?.id !== id) this.pending = { id, done: this.bring(id) };
    return this.pending.done;
  }

  private async bring(id: CallerId): Promise<boolean> {
    try {
      const [calls, bytes] = await Promise.all([this.table(), this.load(id)]);
      this.calls = calls;
      if (this.wanted === id) this.voice = { id, bytes };
      return this.wanted === id;
    } catch {
      this.schedule(() => {
        if (this.onStage && this.settings?.voice === id) void this.fetch(id);
      }, RETRY_MS);
      return false;
    } finally {
      if (this.pending?.id === id) this.pending = null;
    }
  }
}
