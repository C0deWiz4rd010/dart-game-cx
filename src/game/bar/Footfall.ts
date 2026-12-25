import { clipMs } from '../characters/timing';

/** Im Clip setzt rechts bei 0 auf und links bei der Hälfte, die Sohle liegt kurz danach. Siehe `walk` in tools/characters/clips.py. */
const LANDS_AT = 0.03;

/** Sagt, wann beim Gehen ein Fuß aufsetzt. Läuft im Takt des Clips mit. */
export class Footfall {
  private phase = 0;

  /** `pace` ist das Abspieltempo des Clips, `null`, wenn die Figur nicht geht. */
  step(dtMs: number, pace: number | null): boolean {
    if (pace === null) {
      this.phase = 0;
      return false;
    }
    const before = Math.floor((this.phase - LANDS_AT) * 2);
    this.phase += (dtMs * pace) / clipMs('walk');
    return Math.floor((this.phase - LANDS_AT) * 2) > before;
  }
}
