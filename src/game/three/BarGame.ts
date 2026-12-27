import * as THREE from 'three';
import type { FloorPlan, Pillar, Spot } from '../bar/floor';
import { BOARD, GAME } from '../bar/oche';
import { PubGame, type PubDart, type Seat } from '../bar/PubGame';
import { rivalById } from '../ai/roster';
import type { FigureId } from '../characters/figures';
import { releaseMs } from '../characters/timing';
import { dartSetById, type DartSet } from '../darts/catalogue';
import { newMatchSeed } from '../rules/rng';
import { positionAt, velocityAt, type FlightPath } from '../throw/flightPath';
import type { Guest } from './BarGuest';
import { ChalkScore } from './ChalkScore';
import type { DartModelCache, DartView } from './dartFactory';
import { DartLayer } from './DartLayer';
import { GRIP_Z } from './dartShape';
import { GuestWalk } from './GuestWalk';
import { BULL_WORLD, boardToWorld } from './units';

/** Was zwei spielende Gäste sagen. */
export type PubLines = Record<'ask' | 'lane' | 'room' | 'win', readonly string[]>;

/** Was die Partie vom Spieler wissen muss. */
export interface PubGuestbook {
  /** Wo er steht. */
  player: Spot;
  /** Zu wem oder wohin er will, oder wessen Karte offen ist. */
  wanted: string | null;
  /** Der Spieler hat Zeit zuzusehen: keine Karte, kein gemeinsamer Weg. */
  isFree: boolean;
}

type Phase = 'off' | 'come' | 'aim' | 'throw' | 'fly' | 'look' | 'fetch' | 'over' | 'home';

/** Hier wirft niemand über den Spieler hinweg. */
const LANE = { x: 0.8, z: 3.1 };
/** Beim Losgehen darf der Spieler keinem im Weg stehen. */
const CLEAR_M = 1.1;

const FIRST_MS = [9000, 15000] as const;
const REST_MS = [35000, 70000] as const;
const STEADY_MS = 1000;
const NEXT_DART_MS = 900;
const LOOK_MS = 1200;
const FETCH_MS = 1050;
/** Bis die Hand an der Scheibe ist. Danach kommen die Darts einzeln heraus. */
const GRAB_MS = 380;
/** Vor dem Umdrehen nimmt er den Arm herunter. */
const EMPTY_MS = 160;
const CHEER_MS = 3600;
const LANE_SAY_MS = 900;
/** Wer so lange in der Bahn steht, will selbst werfen. */
const LANE_GIVE_UP_MS = 7000;
/** Kommt jemand nicht durch, ist die Partie vorbei. */
const LOST_MS = 14000;
const GOOD_SCORE = 80;

const between = ([from, to]: readonly [number, number]): number => from + Math.random() * (to - from);
const pick = (lines: readonly string[]): string => lines[Math.floor(Math.random() * lines.length)];

/** Die zwei stehenden Gäste werfen ab und zu eine Partie. Will der Spieler an die Scheibe, machen sie Platz. */
export class BarGame {
  onStep: (at: Spot) => void = () => undefined;
  onHit: (dart: PubDart, set: DartSet) => void = () => undefined;
  onSay: (id: FigureId, text: string) => void = () => undefined;
  readonly chalk = new ChalkScore();
  private readonly layer: DartLayer;
  private phase: Phase = 'off';
  private game: PubGame | null = null;
  private walks: GuestWalk[] = [];
  private thrower: Seat = 0;
  /** Zählt in jeder Phase herunter. */
  private ms = between(FIRST_MS);
  private walkMs = 0;
  private laneMs = 0;
  private flight: { path: FlightPath; dart: PubDart; set: DartSet; ms: number } | null = null;
  private inHand: DartView | null = null;
  /** Mit wem der Spieler gerade reden will. */
  private asked: GuestWalk | null = null;
  private flights = 0;

  constructor(group: THREE.Group, private readonly darts: DartModelCache, private readonly lines: () => PubLines) {
    this.layer = new DartLayer(group, darts);
    group.add(this.chalk.object);
  }

  has(guest: Guest): boolean {
    return this.walks.some((walk) => walk.guest === guest);
  }

  /** Er ist an der Scheibe und nicht schon auf dem Rückweg. */
  isPlaying(guest: Guest): boolean {
    return this.phase !== 'home' && this.has(guest);
  }

  /** Hier stehen die Spieler oder gehen gerade hin. */
  get pillars(): Pillar[] {
    return this.walks.map(({ spot }) => ({ ...spot, r: 0.27 }));
  }

  /** Wohin ein Mitspieler schaut, `null` geradeaus. */
  lookOf(guest: Guest, eyes: THREE.Vector3): THREE.Vector3 | null {
    const walk = this.walks.find((entry) => entry.guest === guest);
    if (!walk) return null;
    if (walk === this.asked) return eyes;
    return walk.isBusy ? null : board;
  }

  /** Neuer Besuch. */
  reset(): void {
    this.abort();
    this.chalk.clear();
    this.ms = between(FIRST_MS);
  }

  update(dtMs: number, guests: readonly Guest[], plan: FloorPlan, book: PubGuestbook): void {
    this.layer.animate(dtMs);
    if (this.phase === 'off') return this.rest(dtMs, guests, plan, book);
    for (const walk of this.walks) if (!walk.isHome && walk.step(dtMs, book.player)) this.onStep(walk.guest.at);
    this.fly(dtMs);
    if (book.wanted === 'scheibe') this.makeRoom();
    if (this.hear(book)) return;
    const blocked = Math.abs(book.player.x) < LANE.x && book.player.z < LANE.z;
    this.walkMs = this.walks.some((walk) => walk.isBusy) ? this.walkMs + dtMs : 0;
    if (this.walkMs > LOST_MS) return this.abort();
    this.act(dtMs, blocked);
  }

  /** Beide gehen an ihre Plätze. Stecken noch Darts, holt sie einer vorher. */
  makeRoom(): void {
    if (this.phase === 'off' || this.phase === 'home' || this.phase === 'over') return;
    this.onSay(this.walks[this.thrower].guest.id, pick(this.lines().room));
    this.goHome();
  }

  /** Sofort Schluss, alle stehen wieder an ihrem Platz. */
  abort(): void {
    for (const walk of this.walks) if (!walk.isHome) walk.guest.settle();
    this.end();
  }

  /** Der Spieler nimmt einen der beiden mit an die Scheibe. Der andere geht zurück. */
  take(guest: Guest): void {
    if (!this.has(guest)) return;
    this.putAway();
    this.layer.clear();
    // Sein Dart ist vielleicht noch in der Luft, und danach gibt es nur noch einen Mitspieler.
    this.flight = null;
    this.thrower = 0;
    this.asked = null;
    this.walks = this.walks.filter((walk) => walk.guest !== guest);
    this.walks.forEach((walk) => walk.goHome());
    this.phase = 'home';
    this.ms = 0;
    if (this.walks.length === 0) this.end();
  }

  /** Wer auf dem Rückweg ist, steht sofort an seinem Platz. */
  hurryHome(guest: Guest): void {
    if (this.phase === 'home') this.walks.find((walk) => walk.guest === guest)?.settle();
  }

  private rest(dtMs: number, guests: readonly Guest[], plan: FloorPlan, { player, isFree }: PubGuestbook): void {
    this.ms -= dtMs;
    const pair = guests.filter(({ isStanding }) => isStanding);
    if (this.ms > 0 || !isFree || pair.length < 2) return;
    const clear = Math.abs(player.x) > LANE.x + 0.2 || player.z > LANE.z + 0.2;
    const near = [...pair.map(({ at }) => at), ...GAME.wait].some(({ x, z }) => Math.hypot(player.x - x, player.z - z) < CLEAR_M);
    if (!clear || near) return;
    this.game = new PubGame([pair[0].id, pair[1].id], newMatchSeed());
    this.walks = pair.slice(0, 2).map((guest) => new GuestWalk(guest, plan));
    this.thrower = 0;
    this.chalk.show(this.game);
    this.onSay(pair[0].id, pick(this.lines().ask));
    this.line();
  }

  /** Einer an die Linie, der andere wartet daneben. */
  private line(): void {
    const other = (1 - this.thrower) as Seat;
    this.walks[this.thrower].goTo(GAME.oche, BOARD);
    this.walks[other].goTo(GAME.wait[other], BOARD);
    this.enter('come', 0);
  }

  private enter(phase: Phase, ms: number): void {
    this.phase = phase;
    this.ms = ms;
  }

  /** Wer angesprochen wird, hört zu. Einen Wurf bringt er noch zu Ende. */
  private hear({ wanted, player }: PubGuestbook): boolean {
    const free = this.phase !== 'throw' && this.phase !== 'fly' && this.phase !== 'home';
    const asked = free ? (this.walks.find((walk) => walk.guest.id === wanted) ?? null) : null;
    if (asked === this.asked) {
      if (asked && !asked.isBusy) asked.attend(player);
      return asked !== null;
    }
    this.asked?.resume();
    this.asked = asked;
    if (asked) {
      asked.attend(player);
      // Auch wer gerade nach einem Dart greift, lässt ihn erst einmal stecken.
      asked.guest.view.reach(null);
      asked.guest.view.play('idle');
    } else if (this.phase === 'aim') {
      // Erst wieder zur Scheibe drehen, dann anlegen.
      this.line();
    }
    return asked !== null;
  }

  private act(dtMs: number, blocked: boolean): void {
    const { game, walks, thrower } = this;
    if (!game) return;
    const walk = walks[thrower];
    if (this.phase === 'home') {
      if (walks.every(({ isHome }) => isHome)) this.end();
      else if (this.ms > 0 && !walk.isBusy) {
        this.grab(dtMs);
        if (this.ms <= 0) this.collect();
      }
      return;
    }
    if (this.phase === 'fly') return;
    if (walks.some(({ isBusy }) => isBusy)) return;
    if (this.phase === 'come') return this.steady(STEADY_MS);
    if (this.phase === 'aim' && this.waits(dtMs, blocked)) return;
    if (this.phase === 'fetch') this.grab(dtMs);
    else this.ms -= dtMs;
    if (this.ms > 0) return;
    switch (this.phase) {
      case 'aim': {
        const { throwClip } = walk.guest.view.spec;
        walk.guest.view.play(throwClip, { fadeMs: 160 });
        return this.enter('throw', releaseMs(throwClip));
      }
      case 'throw':
        return this.release();
      case 'look':
        if (game.winner !== null) return this.finish();
        walk.goTo(GAME.fetch, BOARD);
        return this.enter('fetch', FETCH_MS);
      case 'fetch':
        this.layer.pull();
        game.pass();
        this.thrower = game.seat;
        return this.line();
      case 'over':
        return this.goHome();
    }
  }

  /** Steht der Spieler in der Bahn, wartet der Werfer. Bleibt er dort, gehört ihm die Scheibe. */
  private waits(dtMs: number, blocked: boolean): boolean {
    if (!blocked) {
      this.laneMs = 0;
      return false;
    }
    const before = this.laneMs;
    this.laneMs += dtMs;
    if (before < LANE_SAY_MS && this.laneMs >= LANE_SAY_MS) this.onSay(this.walks[this.thrower].guest.id, pick(this.lines().lane));
    if (this.laneMs > LANE_GIVE_UP_MS) this.makeRoom();
    return true;
  }

  private get set(): DartSet {
    return dartSetById(rivalById(this.walks[this.thrower].guest.id).dart);
  }

  private steady(ms: number): void {
    const { view } = this.walks[this.thrower].guest;
    view.play('aim', { fadeMs: 320 });
    view.setExpression('focus', ms + 900);
    this.putAway();
    this.inHand = this.darts.acquire(this.set);
    this.inHand.root.position.set(0, 0, -GRIP_Z);
    this.inHand.root.quaternion.identity();
    view.dartSocket.add(this.inHand.root);
    this.laneMs = 0;
    this.enter('aim', ms);
  }

  private release(): void {
    const { guest } = this.walks[this.thrower];
    const dart = (this.game as PubGame).throwDart();
    // Außerhalb des Bildes ruht die Figur, dann kommt der Dart aus Schulterhöhe.
    const from = guest.view.root.visible ? guest.view.dartSocket.localToWorld(new THREE.Vector3(0, 0, -GRIP_Z)) : new THREE.Vector3(guest.at.x + 0.2, 1.6, guest.at.z - 0.4);
    this.putAway();
    this.flights += 1;
    const { set } = this;
    this.layer.showFlight(this.flights, set);
    this.flight = { path: { from, to: boardToWorld(dart.thrown.settled.point, new THREE.Vector3()), startDelayMs: 0, durationMs: dart.thrown.flightMs }, dart, set, ms: 0 };
    this.enter('fly', 0);
  }

  private fly(dtMs: number): void {
    const { flight, flights } = this;
    if (!flight) return;
    const { path, dart, set } = flight;
    flight.ms += dtMs;
    this.layer.updateFlight(flights, positionAt(path, flight.ms, spot), velocityAt(path, flight.ms, speed));
    if (flight.ms < path.durationMs) return;
    this.flight = null;
    if (dart.thrown.settled.kind === 'stuck') this.layer.stick(flights);
    else this.layer.drop(flights);
    this.onHit(dart, set);
    // Inzwischen machen sie vielleicht schon Platz.
    if (this.phase !== 'fly') return;
    if (!dart.visitOver) return this.steady(NEXT_DART_MS);
    this.chalk.show(this.game as PubGame);
    const { view } = this.walks[this.thrower].guest;
    const good = dart.score >= GOOD_SCORE;
    if (good || dart.score === 0) view.play(good ? 'good' : 'miss');
    else view.play('idle');
    view.setExpression(good ? 'cheer' : dart.score === 0 ? 'angry' : 'neutral', LOOK_MS + 600);
    this.enter('look', LOOK_MS);
  }

  private finish(): void {
    const winner = (this.game as PubGame).winner as Seat;
    const [first, second] = [this.walks[winner].guest, this.walks[1 - winner].guest];
    first.view.play('win');
    first.view.setExpression('cheer', CHEER_MS);
    second.view.play('lose');
    second.view.setExpression('sad', CHEER_MS);
    this.onSay(first.id, pick(this.lines().win));
    this.enter('over', CHEER_MS);
  }

  private goHome(): void {
    this.putAway();
    this.asked = null;
    const collects = this.layer.stuckCount > 0 || this.flight !== null;
    this.walks.forEach((walk, i) => {
      walk.guest.view.play('idle');
      if (collects && i === this.thrower) walk.goTo(GAME.fetch, BOARD);
      else walk.goHome();
    });
    this.enter('home', collects ? FETCH_MS : 0);
  }

  /** Greift nach den Darts und zieht sie. Die Zeit läuft erst, wenn er davorsteht. */
  private grab(dtMs: number): void {
    const before = this.ms;
    this.ms -= dtMs;
    const { view } = this.walks[this.thrower].guest;
    const at = this.layer.stuckAt;
    if (before === FETCH_MS && at) view.reach({ side: 'R', touch: 'palm', of: 'world', at: at.clone().setZ(0.09), along: new THREE.Vector3(0, 0.25, -1), thumb: new THREE.Vector3(0, 1, 0.2), curl: 0.45 });
    if (before > FETCH_MS - GRAB_MS && this.ms <= FETCH_MS - GRAB_MS) this.layer.pull();
    if (before > EMPTY_MS && this.ms <= EMPTY_MS) view.reach(null);
  }

  private collect(): void {
    this.layer.pull();
    this.walks[this.thrower].goHome();
  }

  private putAway(): void {
    this.inHand?.release();
    this.inHand = null;
  }

  private end(): void {
    this.putAway();
    this.layer.clear();
    this.flight = null;
    this.asked = null;
    this.walks = [];
    this.game = null;
    this.walkMs = 0;
    this.enter('off', between(REST_MS));
  }
}

const board = new THREE.Vector3(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
const spot = new THREE.Vector3();
const speed = new THREE.Vector3();
