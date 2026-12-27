import type { Rng } from '../rules/rng';
import { Game, clamp, type Pad } from './core';

export type FighterId = 'nuss' | 'beton' | 'haken' | 'koenig';
/** Wohin man ausweichen muss: Ein Schlag von links kommt nach rechts durch und so weiter. */
export type Punch = 'links' | 'rechts' | 'oben';
interface Fighter {
  id: FighterId;
  hp: number;
  /** Schritte vom Ausholen bis zum Schlag. */
  tell: number;
  /** Schritte zwischen zwei Angriffen. */
  rest: number;
  /** So lange steht er offen, wenn er danebenschlägt. */
  open: number;
  damage: number;
  /** Folgen, die er schlägt. */
  moves: readonly (readonly Punch[])[];
  /** Täuscht an: holt aus und schlägt dann anders. */
  feint: number;
}
export const FIGHTERS: readonly Fighter[] = [
  { id: 'nuss', hp: 60, tell: 46, rest: 80, open: 90, damage: 16, moves: [['links'], ['rechts'], ['oben']], feint: 0 },
  { id: 'beton', hp: 90, tell: 52, rest: 92, open: 84, damage: 26, moves: [['oben'], ['links', 'rechts'], ['rechts', 'links']], feint: 0 },
  { id: 'haken', hp: 100, tell: 36, rest: 66, open: 72, damage: 20, moves: [['links', 'links'], ['rechts', 'oben'], ['links', 'rechts']], feint: 0.2 },
  { id: 'koenig', hp: 130, tell: 32, rest: 58, open: 66, damage: 24, moves: [['links', 'rechts', 'oben'], ['oben', 'oben'], ['rechts', 'rechts', 'links'], ['links']], feint: 0.3 }
];

export type Stance = 'ready' | 'links' | 'rechts' | 'duck' | 'jab' | 'cross' | 'hurt' | 'down';
export type Mood = 'guard' | 'tell' | 'strike' | 'open' | 'hurt' | 'down' | 'taunt';
const MOVE: Record<Exclude<Stance, 'ready' | 'down'>, number> = { links: 26, rechts: 26, duck: 28, jab: 15, cross: 21, hurt: 32 };
/** So viele Treffer steckt er ein, bevor er sich wieder deckt. */
const COMBO = 5;
const ROUND = 60 * 99;

/** „Faustkönig“: Der Gegner sagt jeden Schlag an. Wer richtig ausweicht, darf kontern. */
export class Faustkoenig extends Game {
  hp = 100;
  stance: Stance = 'ready';
  /** Schritte in dieser Haltung. */
  t = 0;
  foe = { ...FIGHTERS[0], left: FIGHTERS[0].hp, mood: 'taunt' as Mood, t: 0, punch: 'links' as Punch, shown: 'links' as Punch, queue: [] as Punch[], hits: 0, downs: 0 };
  clock = ROUND;
  /** Nur Sterne aus sauberen Kontern: Sie machen den nächsten Haken doppelt so stark. */
  stars = 0;
  /** Eben gelandeter Treffer für die Anzeige. */
  mark: { points: number; t: number } | null = null;

  constructor(private readonly rng: Rng, private readonly easy = false) {
    super();
    this.lives = easy ? 5 : 3;
    this.meet();
  }

  private meet(): void {
    const spec = FIGHTERS[(this.level - 1) % FIGHTERS.length];
    // Nach dem König geht es von vorn los: schneller, härter und mit mehr Finten.
    const round = Math.floor((this.level - 1) / FIGHTERS.length);
    const quick = 0.76 ** round;
    this.foe = { ...spec, hp: spec.hp + round * 30, tell: spec.tell * quick * (this.easy ? 1.35 : 1), rest: spec.rest * quick, damage: spec.damage * (1 + 0.3 * round) * (this.easy ? 0.6 : 1), feint: Math.min(spec.feint + 0.18 * round, 0.6), left: spec.hp + round * 30, mood: 'taunt', t: 0, punch: 'links', shown: 'links', queue: [], hits: 0, downs: 0 };
    this.hp = Math.min(this.hp + 30, 100);
    this.clock = ROUND;
    this.stars = 0;
    this.pose('ready');
  }

  private pose(stance: Stance): void {
    this.stance = stance;
    this.t = 0;
  }

  private turn(mood: Mood): void {
    this.foe.mood = mood;
    this.foe.t = 0;
  }

  protected tick(pad: Pad): void {
    this.t += 1;
    this.foe.t += 1;
    if (this.mark && (this.mark.t += 1) > 40) this.mark = null;
    if (!['taunt', 'down'].includes(this.foe.mood) && this.stance !== 'down') this.clock -= 1;
    this.act(pad);
    this.fight();
    if (this.clock > 0) return;
    // Zeit um: Es zählt, wer mehr übrig hat.
    if (this.hp / 100 >= this.foe.left / this.foe.hp) this.win();
    else this.fall();
    this.clock = ROUND;
  }

  private act({ point }: Pad): void {
    const { tap, stance } = this;
    if (stance === 'down') {
      if (this.t > 100) {
        this.hp = 60;
        // Während du am Boden liegst, holt er Luft.
        this.foe.left = Math.min(this.foe.left + this.foe.hp * 0.25, this.foe.hp);
        this.pose('ready');
        this.turn('taunt');
      }
      return;
    }
    if (stance !== 'ready') {
      if (this.t >= MOVE[stance]) this.pose('ready');
      return;
    }
    if (this.foe.mood === 'down') return;
    // Wischen oder tippen an den Rand weicht aus, in der Mitte schlägt man.
    if (tap.x) this.pose(tap.x < 0 ? 'links' : 'rechts');
    else if (tap.y === 1) this.pose('duck');
    else if (tap.a || tap.b) this.swing(tap.b);
    else if (point && this.foe.mood === 'open' && this.t > 3) this.swing(false);
  }

  private swing(cross: boolean): void {
    this.pose(cross ? 'cross' : 'jab');
    const { foe } = this;
    if (foe.mood !== 'open' && !(foe.mood === 'hurt' && foe.hits < COMBO)) {
      // In die Deckung geschlagen: kostet nichts außer Zeit, aber er kommt schneller.
      if (foe.mood === 'guard') foe.t += 12;
      this.cue('block');
      return;
    }
    const strong = cross && this.stars > 0;
    const damage = (cross ? 6 : 4) * (strong ? 2 : 1);
    if (strong) this.stars -= 1;
    foe.left = Math.max(foe.left - damage, 0);
    foe.hits += 1;
    const points = damage * 10 * this.level;
    this.score += points;
    this.mark = { points, t: 0 };
    this.cue('punch');
    if (foe.left === 0) return this.knock();
    this.turn(foe.hits >= COMBO ? 'guard' : 'hurt');
  }

  private knock(): void {
    this.foe.downs += 1;
    this.turn('down');
    this.cue('bigBoom');
  }

  private win(): void {
    this.score += 1000 * this.level + Math.round(this.clock / 60) * 10 + Math.round(this.hp) * 5;
    this.level += 1;
    this.cue('level');
    this.meet();
  }

  private fight(): void {
    const { foe } = this;
    if (this.stance === 'down') return;
    switch (foe.mood) {
      case 'taunt':
        if (foe.t > 90) this.turn('guard');
        break;
      case 'guard':
        if (foe.t < foe.rest) break;
        foe.queue = [...foe.moves[Math.floor(this.rng.next() * foe.moves.length)]];
        this.wind();
        break;
      case 'tell':
        // Eine Finte zeigt sich kurz vor dem Schlag.
        if (foe.shown !== foe.punch && foe.t > foe.tell * 0.45) {
          foe.shown = foe.punch;
          this.cue('warn');
        }
        if (foe.t >= foe.tell) {
          this.turn('strike');
          this.hit();
        }
        break;
      case 'strike':
        if (foe.t < 16) break;
        if (foe.queue.length > 0) this.wind();
        else if (foe.hits < 0) {
          foe.hits = 0;
          this.turn('open');
        } else this.turn('guard');
        break;
      case 'open':
        if (foe.t > foe.open) this.turn('guard');
        break;
      case 'hurt':
        if (foe.t > 14) this.turn('open');
        break;
      case 'down':
        if (foe.t > 110) this.win();
    }
  }

  private wind(): void {
    const { foe } = this;
    foe.punch = foe.queue.shift() ?? 'links';
    const others = (['links', 'rechts', 'oben'] as const).filter((punch) => punch !== foe.punch);
    foe.shown = this.rng.next() < foe.feint ? others[Math.floor(this.rng.next() * 2)] : foe.punch;
    this.turn('tell');
    this.cue('warn');
  }

  /** `links` heißt: Der Schlag kommt auf der linken Seite des Bildes. */
  private hit(): void {
    const { foe, stance } = this;
    const away = foe.punch === 'links' ? 'rechts' : foe.punch === 'rechts' ? 'links' : 'duck';
    if (stance === away) {
      this.score += 50 * this.level;
      // Im letzten Augenblick ausgewichen gibt einen Stern.
      if (this.t < 9) this.stars = Math.min(this.stars + 1, 3);
      this.cue('pick');
      if (foe.queue.length === 0) foe.hits = -1;
      return;
    }
    foe.queue = [];
    foe.hits = 0;
    this.hp = clamp(this.hp - foe.damage, 0, 100);
    this.stars = 0;
    this.cue('hurt');
    if (this.hp <= 0) this.fall();
    else this.pose('hurt');
  }

  private fall(): void {
    this.lives = (this.lives ?? 1) - 1;
    if (this.lives <= 0) return this.end();
    this.pose('down');
    this.turn('taunt');
  }
}
