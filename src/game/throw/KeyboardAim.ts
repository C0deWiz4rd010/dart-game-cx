import type { HoldMachine } from './HoldMachine';

const DIRECTIONS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1]
};
const START_MM_S = 20;
const TOP_MM_S = 160;
const RAMP_MS = 700;
/** Während des Haltens sind nur kleine Korrekturen möglich. */
const HOLD_FACTOR = 0.25;

/** Pfeiltasten verschieben das Ziel, erst fein, dann schnell. Mit Umschalttaste 1 mm je Druck. */
export class KeyboardAim {
  private readonly held = new Set<string>();
  private pressedMs = 0;

  constructor(private readonly machine: HoldMachine) {}

  keydown(key: string, shift: boolean, repeat: boolean, t: number): boolean {
    const direction = DIRECTIONS[key];
    if (!direction) return false;
    if (shift) this.machine.nudge(direction[0], direction[1], t);
    else if (!repeat) this.held.add(key);
    return true;
  }

  keyup(key: string): void {
    this.held.delete(key);
  }

  clear(): void {
    this.held.clear();
  }

  step(dtMs: number, t: number): void {
    if (this.held.size === 0) {
      this.pressedMs = 0;
      return;
    }
    let x = 0;
    let y = 0;
    this.held.forEach((key) => {
      x += DIRECTIONS[key][0];
      y += DIRECTIONS[key][1];
    });
    this.pressedMs += dtMs;
    const speed = START_MM_S + (TOP_MM_S - START_MM_S) * Math.min(this.pressedMs / RAMP_MS, 1);
    const mm = (speed * dtMs * (this.machine.state === 'holding' ? HOLD_FACTOR : 1)) / 1000 / (Math.hypot(x, y) || 1);
    this.machine.nudge(x * mm, y * mm, t);
  }
}
