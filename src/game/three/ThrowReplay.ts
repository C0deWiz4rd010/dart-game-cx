import { Vector3 } from 'three';
import { releaseMs } from '../characters/timing';
import type { ClipId, ThrowClip } from '../characters/types';
import type { GameClock } from '../flow/GameClock';
import type { PointMm } from '../rules/board';
import type { DressedSet } from '../rpg/gear';
import { positionAt, type FlightPath, type Vec3 } from '../throw/flightPath';
import type { BoardScene } from './BoardScene';
import { boardToWorld } from './units';

/** Eigene Nummer, die Flüge des Matches zählen ab 1. */
const FLIGHT_ID = -1;
const FLIGHT_MS = 330;
/** Ohne Figur kommt der Dart aus Schulterhöhe. */
const SHOULDER: Vec3 = { x: 0.1, y: 1.56, z: 1.75 };

/** Dauer der vier Bilder: ausholen, neben dem Dart her, Einschlag, Jubel. */
export interface ReplayPace {
  windupMs: number;
  flightMs: number;
  restMs: number;
  cheerMs: number;
}

export const REPLAY = {
  /** 180 oder hohes Finish, mitten im Match. */
  moment: { windupMs: 620, flightMs: 900, restMs: 360, cheerMs: 620 },
  /** Matchdart. Danach feiert der Sieger noch, zusammen dauert es so lange wie die Siegerkamera allein. */
  match: { windupMs: 480, flightMs: 720, restMs: 300, cheerMs: 0 },
  /** Der beste Wurf des Tages, auf Knopfdruck. */
  best: { windupMs: 750, flightMs: 2300, restMs: 1000, cheerMs: 0 }
} as const satisfies Record<string, ReplayPace>;

export const replayMs = ({ windupMs, flightMs, restMs, cheerMs }: ReplayPace): number => windupMs + flightMs + restMs + cheerMs;

/** Welches Bild nach dieser Zeit zu sehen ist, und wie weit es ist. */
export const sceneAt = (ms: number, { windupMs, flightMs, restMs, cheerMs }: ReplayPace): { part: 'windup' | 'flight' | 'rest' | 'cheer' | 'over'; share: number } => {
  let left = ms;
  for (const [part, length] of [['windup', windupMs], ['flight', flightMs], ['rest', restMs], ['cheer', cheerMs]] as const) {
    if (left < length) return { part, share: left / length };
    left -= length;
  }
  return { part: 'over', share: 1 };
};

export interface Replayed {
  point: PointMm;
  set: DressedSet;
  /** Darts, die vorher schon steckten. Danach stecken alle wieder. */
  others: readonly PointMm[];
  pace: ReplayPace;
  /** Wurf nach dem Spielstil, sonst der eigene der Figur. */
  clip?: ThrowClip;
  /** Womit die Figur am Ende jubelt. */
  cheer: ClipId;
  calm: boolean;
  onLand(): void;
  /** `skipped`, wenn jemand weitergetippt hat. */
  onDone(skipped: boolean): void;
}

/** Zeigt einen Wurf noch einmal von außen: Die eigene Figur holt aus, dann fliegt die Kamera neben dem Dart her. */
export class ThrowReplay {
  private run: (Replayed & { startMs: number; path: FlightPath; part: 'windup' | 'flight' | 'rest' | 'cheer' }) | null = null;

  constructor(private readonly scene: BoardScene, private readonly clock: GameClock) {}

  get isOn(): boolean {
    return this.run !== null;
  }

  play(shown: Replayed): void {
    this.cancel();
    const { self } = this.scene;
    const { x, y, z } = boardToWorld(shown.point, new Vector3());
    const seesThrower = self.view !== null && !self.view.isFallback && !shown.calm;
    const pace = seesThrower ? shown.pace : { ...shown.pace, windupMs: 0 };
    this.scene.placeStuck(shown.others, shown.set);
    this.run = {
      ...shown,
      pace,
      path: { from: SHOULDER, to: { x, y, z }, startDelayMs: 0, durationMs: FLIGHT_MS },
      // Mit wenig Bewegung steckt er gleich.
      startMs: this.clock.renderMs - (shown.calm ? pace.flightMs : 0),
      part: 'windup'
    };
    if (seesThrower && self.view) {
      const throwClip = shown.clip ?? self.view.spec.throwClip;
      this.scene.selfDart(shown.set);
      self.view.setExpression('focus');
      self.view.play(throwClip, { fadeMs: 0, timeScale: releaseMs(throwClip) / pace.windupMs });
      this.scene.setShot({ kind: 'throw', who: 'self' });
    }
    this.frame();
  }

  /** Einmal je Bild. */
  frame(): void {
    const { run } = this;
    if (!run) return;
    const { part, share } = sceneAt(this.clock.renderMs - run.startMs, run.pace);
    if (part === 'windup') return;
    if (run.part === 'windup') this.letGo(run);
    if (part === 'flight') {
      const elapsed = share * FLIGHT_MS;
      this.scene.updateFlight(FLIGHT_ID, run.path, elapsed);
      this.scene.setShot({ kind: 'replay', at: positionAt(run.path, elapsed, { x: 0, y: 0, z: 0 }), near: share });
      return;
    }
    if (run.part === 'flight') {
      run.part = 'rest';
      this.scene.setShot({ kind: 'replay', at: run.path.to, near: 1 });
      this.scene.stick(FLIGHT_ID, run.path);
      run.onLand();
    }
    if (part === 'cheer' && run.part === 'rest') {
      run.part = 'cheer';
      this.scene.self.view?.setExpression('cheer');
      this.scene.self.view?.play(run.cheer, { fadeMs: 0 });
      this.scene.setShot({ kind: 'reaction', wide: true, who: 'self' });
    }
    if (part === 'over') this.end(false);
  }

  /** Der Dart verlässt die Hand der Figur. */
  private letGo(run: NonNullable<ThrowReplay['run']>): void {
    run.part = 'flight';
    if (run.pace.windupMs > 0) run.path.from = this.scene.selfTip();
    this.scene.selfDart(null);
    this.scene.showFlight(FLIGHT_ID, run.set);
  }

  /** Übersprungen. */
  finish(): void {
    this.end(true);
  }

  private end(skipped: boolean): void {
    const { run } = this;
    if (!run) return;
    this.cancel();
    run.onDone(skipped);
  }

  /** Bricht ab. Die Scheibe sieht danach wieder aus wie vor der Wiederholung. */
  cancel(): void {
    const { run } = this;
    if (!run) return;
    this.run = null;
    this.scene.selfDart(null);
    this.scene.cancelFlight(FLIGHT_ID);
    this.scene.placeStuck([...run.others, run.point], run.set);
  }
}
