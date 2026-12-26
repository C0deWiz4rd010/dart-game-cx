import { Vector3 } from 'three';
import type { GameClock } from '../flow/GameClock';
import type { PointMm } from '../rules/board';
import type { DressedSet } from '../rpg/gear';
import { positionAt, type FlightPath } from '../throw/flightPath';
import type { BoardScene } from './BoardScene';
import { boardToWorld } from './units';

/** Eigene Nummer, die Flüge des Matches zählen ab 1. */
const FLIGHT_ID = -1;
const FLIGHT_MS = 330;
const SHOWN_MS = 2600;
const REST_MS = 1300;

/** Lässt einen Wurf in Zeitlupe noch einmal fliegen. Die Kamera fliegt neben dem Pfeil her. */
export class ThrowReplay {
  private run: { path: FlightPath; startMs: number; landed: boolean; onLand: () => void; onDone: () => void } | null = null;

  constructor(private readonly scene: BoardScene, private readonly clock: GameClock) {}

  get isOn(): boolean {
    return this.run !== null;
  }

  play(point: PointMm, set: DressedSet, calm: boolean, onLand: () => void, onDone: () => void): void {
    this.cancel();
    const { x, y, z } = boardToWorld(point, new Vector3());
    const path: FlightPath = { from: { x: 0.1, y: 1.56, z: 1.75 }, to: { x, y, z }, startDelayMs: 0, durationMs: FLIGHT_MS };
    this.scene.clearBoard();
    this.scene.showFlight(FLIGHT_ID, set);
    // Mit wenig Bewegung steckt er gleich.
    this.run = { path, startMs: this.clock.renderMs - (calm ? SHOWN_MS : 0), landed: false, onLand, onDone };
    this.frame();
  }

  /** Einmal je Bild. */
  frame(): void {
    const { run } = this;
    if (!run) return;
    const shown = this.clock.renderMs - run.startMs;
    const share = Math.min(shown / SHOWN_MS, 1);
    if (!run.landed) {
      const elapsed = share * FLIGHT_MS;
      this.scene.updateFlight(FLIGHT_ID, run.path, elapsed);
      this.scene.setShot({ kind: 'replay', at: positionAt(run.path, elapsed, { x: 0, y: 0, z: 0 }), near: share });
      if (share < 1) return;
      run.landed = true;
      this.scene.stick(FLIGHT_ID, run.path);
      run.onLand();
    }
    if (shown >= SHOWN_MS + REST_MS) this.finish();
  }

  /** Zu Ende oder übersprungen. */
  finish(): void {
    const { run } = this;
    if (!run) return;
    this.cancel();
    run.onDone();
  }

  cancel(): void {
    if (!this.run) return;
    this.run = null;
    this.scene.cancelFlight(FLIGHT_ID);
    this.scene.clearBoard();
  }
}
