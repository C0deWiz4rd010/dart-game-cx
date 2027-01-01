import type { VenueId } from '../bar/sites';
import type { Outlets } from './AudioBus';
import clips from './clips.json';

/** Schleifen, die durchlaufen, und einzelne Aufnahmen. Alles andere berechnet `synth.ts`. */
export type LoopId = 'kneipe' | 'finale' | 'neon' | 'stimmen' | 'automaten' | 'shanty' | 'meer' | 'blasmusik';
export type ShotId = 'jubel' | 'glas';
type ClipId = LoopId | ShotId;

export type Venue = VenueId;
/** `menu` außerhalb des Matches, `show` bei Auftritt und Ergebnis, `play`, solange geworfen wird. */
export type Mood = 'menu' | 'show' | 'play';

export const LOOP_IDS: readonly LoopId[] = ['kneipe', 'finale', 'neon', 'stimmen', 'automaten', 'shanty', 'meer', 'blasmusik'];
/** Klänge des Orts selbst. Sie bleiben, wenn die Musik aus ist. */
const PLACE_IDS: readonly LoopId[] = ['stimmen', 'automaten', 'meer'];
const SHOT_IDS: readonly ShotId[] = ['jubel', 'glas'];

/** Beim Werfen tritt die Musik zurück, damit Einschlag und Ring die Hauptrolle behalten. */
const LEVELS: Record<Venue, Record<Mood, Partial<Record<LoopId, number>>>> = {
  kneipe: { menu: { kneipe: 0.4, stimmen: 0.18 }, show: { kneipe: 0.3, stimmen: 0.32 }, play: { kneipe: 0.13, stimmen: 0.2 } },
  halle: { menu: { finale: 0.35, stimmen: 0.18 }, show: { finale: 0.45, stimmen: 0.4 }, play: { finale: 0.09, stimmen: 0.28 } },
  spielhalle: { menu: { neon: 0.36, stimmen: 0.08, automaten: 0.42 }, show: { neon: 0.4, stimmen: 0.2, automaten: 0.36 }, play: { neon: 0.13, stimmen: 0.08, automaten: 0.24 } },
  palast: { menu: { finale: 0.35, stimmen: 0.26 }, show: { finale: 0.5, stimmen: 0.5 }, play: { finale: 0.08, stimmen: 0.34 } },
  hafen: { menu: { shanty: 0.34, stimmen: 0.1, meer: 0.4 }, show: { shanty: 0.34, stimmen: 0.28, meer: 0.3 }, play: { shanty: 0.1, stimmen: 0.12, meer: 0.32 } },
  zelt: { menu: { blasmusik: 0.36, stimmen: 0.4 }, show: { blasmusik: 0.4, stimmen: 0.5 }, play: { blasmusik: 0.12, stimmen: 0.4 } }
};

/** Welche Schleife wie laut laufen soll. */
export const mixOf = (venue: Venue, mood: Mood, music: boolean): Partial<Record<LoopId, number>> => {
  const levels = LEVELS[venue][mood];
  return music ? levels : Object.fromEntries(PLACE_IDS.flatMap((id) => (levels[id] === undefined ? [] : [[id, levels[id]]])));
};

export interface AmbienceOptions {
  load?: (id: ClipId) => Promise<ArrayBuffer>;
  decode?: (bytes: ArrayBuffer, rate: number, ctx: AudioContext | null) => Promise<AudioBuffer>;
  schedule?: (work: () => void, delayMs: number) => void;
}

interface Deck {
  /** Läuft hörbar oder wird gerade ausgeblendet. */
  on: boolean;
  /** Zählt die Ausblendungen. Nur die letzte darf das Deck abräumen. */
  fades: number;
  gain: GainNode;
  sources: AudioBufferSourceNode[];
  nodes: AudioNode[];
}

/** Jubel und Gläser braucht man erst später, sie warten auf einen ruhigen Moment. */
const SHOTS_AFTER_MS = 1500;
const RETRY_MS = 20000;
/** Danach ist eine ausgeblendete Schleife unhörbar und gibt ihren Speicher frei. */
const RELEASE_MS = 4000;
/** Zeitkonstante der Blende in Sekunden. */
const FADE_S = 0.7;
/** Beim Start des Spiels soll die Musik gleich da sein. */
const FIRST_FADE_S = 0.15;

const fetchClip = async (id: ClipId): Promise<ArrayBuffer> => {
  const response = await fetch(`./assets/klang/${id}.mp3`, { priority: 'low' });
  if (!response.ok) throw new Error(`${id}: ${response.status}`);
  return response.arrayBuffer();
};

/** In der Abtastrate der Datei bleibt der Klang halb so groß im Speicher wie in der des Geräts. */
export const decodeClip = async (bytes: ArrayBuffer, rate: number, ctx: AudioContext | null): Promise<AudioBuffer> => {
  try {
    return await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes.slice(0));
  } catch (error) {
    if (!ctx) throw error;
    return ctx.decodeAudioData(bytes);
  }
};

/** Musik, Stimmengewirr und Aufnahmen. Fehlt eine Datei, bleibt es an der Stelle still. */
export class Ambience {
  private readonly load: NonNullable<AmbienceOptions['load']>;
  private readonly decode: NonNullable<AmbienceOptions['decode']>;
  private readonly schedule: NonNullable<AmbienceOptions['schedule']>;
  private readonly decks = new Map<LoopId, Deck>();
  private readonly shots = new Map<ShotId, AudioBuffer>();
  /** Schon vor der ersten Geste geladen, damit die Musik sofort einsetzt. */
  private readonly stock = new Map<LoopId, AudioBuffer>();
  private readonly busy = new Set<ClipId>();
  private readonly ringing = new Set<AudioBufferSourceNode>();
  private out: Outlets | null = null;
  private shotsDue = false;
  private enabled = true;
  private wanted: Partial<Record<LoopId, number>> = {};
  /** Wie laut Stimmen und Musik dort sind, wo man in der Bar steht. 1 ist überall sonst. */
  private near = { voices: 1, music: 1 };

  constructor(options: AmbienceOptions = {}) {
    this.load = options.load ?? fetchClip;
    this.decode = options.decode ?? decodeClip;
    this.schedule = options.schedule ?? ((work, delayMs) => setTimeout(work, delayMs));
  }

  /** Sobald der Browser Ton erlaubt. */
  start(out: Outlets): void {
    if (this.out) return;
    this.out = out;
    this.sync();
    this.schedule(() => {
      this.shotsDue = true;
      this.sync();
    }, SHOTS_AFTER_MS);
  }

  /** Ohne Ton wird nichts geladen. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    // Sonst käme der Rest beim Einschalten nach.
    if (!enabled) this.ringing.forEach((source) => source.stop((this.out?.ctx.currentTime ?? 0) + 0.05));
    this.sync();
  }

  set(venue: Venue, mood: Mood, music: boolean): void {
    this.wanted = mixOf(venue, mood, music);
    this.sync();
  }

  /** Beim Gehen durch die Bar. Kleine Änderungen sind nicht zu hören und zählen erst zusammen. */
  place(voices: number, music: number): void {
    if (Math.abs(voices - this.near.voices) < 0.04 && Math.abs(music - this.near.music) < 0.04) return;
    this.near = { voices, music };
    this.sync();
  }

  private levelOf(id: LoopId): number {
    return (this.wanted[id] ?? 0) * (PLACE_IDS.includes(id) ? this.near.voices : this.near.music);
  }

  shot(id: ShotId, gain: number, rate = 1): void {
    const { out } = this;
    const buffer = this.shots.get(id);
    if (!out || !buffer || !this.enabled || out.ctx.state !== 'running') return;
    const source = out.ctx.createBufferSource();
    const level = out.ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    level.gain.value = gain;
    source.connect(level);
    level.connect(out.room);
    source.onended = () => {
      this.ringing.delete(source);
      source.disconnect();
      level.disconnect();
    };
    source.start();
    this.ringing.add(source);
  }

  private sync(): void {
    const { out } = this;
    if (!out) return this.stockUp();
    for (const id of LOOP_IDS) {
      const level = this.levelOf(id);
      const deck = this.decks.get(id);
      if (deck) {
        deck.gain.gain.setTargetAtTime(level, out.ctx.currentTime, FADE_S);
        if (deck.on && level === 0) {
          const fade = (deck.fades += 1);
          this.schedule(() => {
            if (deck.fades === fade) this.release(id, deck);
          }, RELEASE_MS);
        }
        deck.on = level > 0;
      } else if (level > 0) {
        const buffer = this.stock.get(id);
        if (buffer) this.begin(id, buffer, out, FIRST_FADE_S);
        else void this.fetch(id, (fresh) => this.begin(id, fresh, out));
      }
    }
    this.stock.clear();
    if (this.shotsDue) for (const id of SHOT_IDS) if (!this.shots.has(id)) void this.fetch(id, (buffer) => this.shots.set(id, buffer));
  }

  /** Solange der Browser noch keinen Ton erlaubt: schon laden, was gleich laufen soll. */
  private stockUp(): void {
    for (const id of LOOP_IDS) {
      if (this.levelOf(id) === 0) this.stock.delete(id);
      else if (!this.stock.has(id)) void this.fetch(id, (buffer) => (this.out ? this.begin(id, buffer, this.out, FIRST_FADE_S) : this.stock.set(id, buffer)));
    }
  }

  private async fetch(id: ClipId, done: (buffer: AudioBuffer) => void): Promise<void> {
    if (!this.enabled || this.busy.has(id)) return;
    this.busy.add(id);
    try {
      done(await this.decode(await this.load(id), clips[id].rate, this.out?.ctx ?? null));
      this.busy.delete(id);
    } catch {
      // Vor der ersten Geste war es nur ein Versuch, danach wird ohnehin neu geladen.
      if (!this.out) {
        this.busy.delete(id);
        return;
      }
      // Ohne Netz später noch einmal, aber nicht bei jedem Bildschirmwechsel.
      this.schedule(() => {
        this.busy.delete(id);
        this.sync();
      }, RETRY_MS);
    }
  }

  private begin(id: LoopId, buffer: AudioBuffer, { ctx, bed }: Outlets, fade = FADE_S): void {
    const level = this.levelOf(id);
    // Inzwischen ist man vielleicht schon woanders.
    if (level === 0 || this.decks.has(id)) return;
    const { lead, period } = clips[id];
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(bed);
    const deck: Deck = { on: true, fades: 0, gain, sources: [], nodes: [gain] };
    // Stimmen laufen links und rechts versetzt. Das klingt breit und verdeckt die Wiederholung.
    const sides = id === 'stimmen' ? [-0.7, 0.7] : [0];
    sides.forEach((side, i) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = lead;
      source.loopEnd = lead + period;
      deck.sources.push(source);
      deck.nodes.push(source);
      if (side) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = side;
        source.connect(pan);
        pan.connect(gain);
        deck.nodes.push(pan);
      } else source.connect(gain);
      source.start(0, lead + (period * i) / sides.length);
    });
    this.decks.set(id, deck);
    gain.gain.setTargetAtTime(level, ctx.currentTime, fade);
  }

  private release(id: LoopId, deck: Deck): void {
    if (deck.on || this.decks.get(id) !== deck) return;
    this.decks.delete(id);
    deck.sources.forEach((source) => source.stop());
    deck.nodes.forEach((node) => node.disconnect());
  }
}
