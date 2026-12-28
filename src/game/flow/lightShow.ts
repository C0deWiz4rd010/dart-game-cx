import { ALL_LAMPS, DARK_LAMP, LAMP_SLOTS, NUMBER_LAMP, lampsOf, type Lamp } from '../rules/lamps';
import type { FieldId } from '../rules/board';
import type { Tint } from './modeEngine';

/** Farbe und Helligkeit einer Lampe, linear von 0 bis etwa 1,5. */
export type Rgb = readonly [number, number, number];

export type ShowId = 'hit' | 'triple' | 'double' | 'bull' | 'max' | 'bust' | 'miss' | 'change' | 'win' | 'start';

export const SHOW_MS: Record<ShowId, number> = { hit: 420, triple: 900, double: 900, bull: 1200, max: 2600, bust: 1100, miss: 500, change: 700, win: 4200, start: 1300 };

const WARM: Rgb = [1, 0.62, 0.18];
const WHITE: Rgb = [0.9, 0.95, 1.05];
const RED: Rgb = [1.15, 0.05, 0.09];
const BLUE: Rgb = [0.06, 0.5, 1.15];
const GOLD: Rgb = [1.2, 0.7, 0.08];
/** Trennt Flächen. Weiß ginge nicht, es ließe schwarze Felder schwarz. */
const VIOLET: Rgb = [0.34, 0.14, 0.8];
const GREEN: Rgb = [0.08, 0.95, 0.32];
/** Statt Rot, wenn die Farbenblind-Palette gilt. */
const ORANGE: Rgb = [1.2, 0.46, 0.04];
/** Farben der vier Plätze wie auf den Tasten: Rot, Blau, Gelb, Grün. */
export const SEAT_LIGHT: readonly Rgb[] = [RED, BLUE, GOLD, GREEN];
/** Dieselben Plätze für die Farbenblind-Palette: Zinnober, dunkles Blau, helles Gelb, Weiß. Sie unterscheiden sich auch in der Helligkeit. */
export const SEAT_LIGHT_SAFE: readonly Rgb[] = [[0.95, 0.24, 0.02], [0.02, 0.2, 1.1], [1.15, 0.82, 0.05], [1, 1, 1.05]];

/** Nie mehr als drei Blitze je Sekunde. */
export const BLINK_MS = 360;

const TURN = 20;
const wrap = (x: number, n: number): number => ((x % n) + n) % n;
const scale = ([r, g, b]: Rgb, k: number): Rgb => [r * k, g * k, b * k];

/** Regenbogen, `at` von 0 bis 1. */
const rainbow = (at: number): Rgb => {
  const part = (shift: number): number => Math.max(0, Math.min(1, Math.abs(wrap(at + shift, 1) * 6 - 3) - 1));
  return [part(0), part(2 / 3) * 0.8, part(1 / 3) * 1.1];
};

/** Weich an und aus statt hart, das schont die Augen. */
const blink = (ms: number): number => 0.5 - 0.5 * Math.cos((ms / BLINK_MS) * Math.PI * 2);

interface Running {
  id: ShowId;
  ms: number;
  lamps: readonly number[];
  colour: Rgb;
}

export interface LightInput {
  /** Leerlauf: niemand spielt, der Automat wirbt um Gäste. */
  attract: boolean;
  /** Felder, die gerade gefragt sind. */
  targets: readonly number[];
  /** Dauerhaft gefärbte Felder, zum Beispiel erobertes Gebiet. */
  painted: ReadonlyMap<number, Rgb>;
  /** Ohne Licht auf den Feldern, nur Ziffern. Das ist ein Trick des DART-O-MAT. */
  dark: boolean;
}

export const NO_LIGHTS: LightInput = { attract: false, targets: [], painted: new Map(), dark: false };

/**
 * Das Lichtpult des Automaten. Es rechnet nur Farben aus und kennt weder Scheibe noch Bildschirm.
 * Bei `calm` stehen alle Muster still: Licht an, Licht aus.
 */
export class LightDesk {
  calm = false;
  colourblind = false;
  /** Licht hinter den Ziffern. */
  digits: Rgb = WARM;
  input: LightInput = NO_LIGHTS;
  /** RGBA je Lampe, direkt für die Datentextur. */
  readonly out = new Float32Array(LAMP_SLOTS * 4);
  private running: Running | null = null;
  private ms = 0;

  get active(): ShowId | null {
    return this.running?.id ?? null;
  }

  /** Startet ein Muster. `field` ist das getroffene Feld, `seat` der Platz, dem es gilt. */
  play(id: ShowId, field: FieldId | null = null, seat = 0): void {
    this.running = { id, ms: 0, lamps: field ? lampsOf(field) : [], colour: this.seatColour(seat) };
  }

  stop(): void {
    this.running = null;
  }

  update(dtMs: number): void {
    this.ms += dtMs;
    if (this.running && (this.running.ms += dtMs) >= SHOW_MS[this.running.id]) this.running = null;
    for (const lamp of ALL_LAMPS) {
      const [r, g, b] = this.colourOf(lamp);
      const at = lamp.id * 4;
      this.out[at] = r;
      this.out[at + 1] = g;
      this.out[at + 2] = b;
      this.out[at + 3] = 1;
    }
    this.out.fill(0, DARK_LAMP * 4);
  }

  /** Farbe eines Platzes, passend zur gewählten Palette. */
  seatColour(seat: number): Rgb {
    const colours = this.colourblind ? SEAT_LIGHT_SAFE : SEAT_LIGHT;
    return colours[seat % colours.length];
  }

  /** Farbe aus einem Spielmodus: Platz, Gefahr oder etwas Gutes. */
  tintColour(tint: Tint): Rgb {
    if (typeof tint === 'number') return this.seatColour(tint);
    if (tint === 'zone') return VIOLET;
    return tint === 'danger' ? this.tint(RED) : this.colourblind ? BLUE : GREEN;
  }

  /** Rest des Wegs beim Checkout. */
  get laterColour(): Rgb {
    return scale(GOLD, 0.75);
  }

  /** Das Doppel einer laufenden Wette. */
  get betColour(): Rgb {
    return VIOLET;
  }

  /** Andere Felder, mit denen es genauso schnell geht. */
  get alsoColour(): Rgb {
    return scale(this.colourblind ? BLUE : GREEN, 0.75);
  }

  private tint(colour: Rgb): Rgb {
    return this.colourblind && colour === RED ? ORANGE : colour;
  }

  private colourOf(lamp: Lamp): Rgb {
    const { running, input, calm } = this;
    const show = running && this.showOf(running, lamp);
    if (show) return show;
    if (lamp.id >= NUMBER_LAMP) return input.targets.some((id) => id >= 2 && (id - 2) % TURN === lamp.index && id < NUMBER_LAMP) ? this.digits : scale(this.digits, 0.55);
    if (input.attract) return this.attract(lamp);
    if (input.targets.includes(lamp.id)) return scale(GOLD, calm ? 1 : 0.8 + 0.35 * Math.sin((this.ms / 1100) * Math.PI * 2));
    const owned = input.painted.get(lamp.id);
    if (owned) return scale(owned, 0.6);
    return input.dark ? [0, 0, 0] : scale(WHITE, lamp.ring === 3 || lamp.ring === 5 || lamp.ring < 2 ? 0.34 : 0.16);
  }

  /** Eine Welle läuft langsam um die Scheibe, abwechselnd mit einem Ring von innen nach außen. */
  private attract({ ring, index }: Lamp): Rgb {
    if (this.calm) return scale(rainbow(index / TURN), 0.3);
    const phase = wrap(this.ms / 5200, 2);
    if (phase < 1) {
      const behind = wrap(phase * 2 * TURN - index, TURN) / TURN;
      return scale(rainbow(index / TURN + phase), 0.12 + 0.75 * (1 - behind) ** 3);
    }
    const wave = Math.cos((ring / 6 - (phase - 1) * 3) * Math.PI * 2);
    return scale(rainbow(phase + ring / 8), 0.12 + 0.55 * Math.max(0, wave) ** 2);
  }

  /** `null` lässt die Lampe, wie sie ohne Muster wäre. */
  private showOf({ id, ms, lamps, colour }: Running, { id: lamp, ring, index }: Lamp): Rgb | null {
    const { calm } = this;
    const t = ms / SHOW_MS[id];
    const own = lamps.includes(lamp);
    const fade = 1 - t;
    switch (id) {
      case 'hit':
        return own ? scale(colour, 0.35 + 1.1 * fade) : null;
      case 'triple':
      case 'double':
        if (own) return scale(GOLD, calm ? 1 : 0.35 + 0.8 * blink(ms));
        // Ein Bogen läuft vom Treffer aus nach beiden Seiten.
        if (calm || ring !== (id === 'triple' ? 3 : 5) || lamps.length === 0) return null;
        return Math.abs(wrap(index - ((lamps[0] - 2) % TURN) + TURN / 2, TURN) - TURN / 2) < t * 11 ? scale(colour, 0.85 * fade) : null;
      case 'bull':
        if (calm) return ring < 2 ? this.tint(RED) : null;
        return scale(ring % 2 === 0 ? this.tint(RED) : BLUE, Math.max(0, 1 - Math.abs(ring - t * 9) / 1.6));
      case 'max':
        if (calm) return scale(GOLD, 0.75);
        return scale(rainbow(index / TURN + t * 2 + ring * 0.07), 0.3 + 0.7 * blink(ms));
      case 'bust':
        return scale(this.tint(RED), calm ? 0.6 * fade : 0.75 * blink(ms) * fade);
      case 'miss':
        return lamp >= NUMBER_LAMP ? scale(this.digits, 0.15) : null;
      case 'change':
        if (calm) return ring === 5 ? scale(colour, 0.7) : null;
        return wrap(index - 0.001, TURN) / TURN < t && ring >= 5 ? scale(colour, 0.9 * fade + 0.1) : null;
      case 'win': {
        if (calm) return scale(colour, 0.7);
        const stripe = wrap(index + ring + ms / 180, 5) < 2.5;
        return stripe ? scale(colour, 0.9) : scale(rainbow(t * 3 + index / TURN), 0.35);
      }
      case 'start':
        return calm ? scale(WHITE, 0.4) : scale(WHITE, Math.max(0, 1 - Math.abs(6 - ring - t * 8) / 1.4));
      default:
        return null;
    }
  }
}
