import { Vector3 } from 'three';
import type { CharacterView } from '../characters/types';
import type { Rival } from './Rival';
import { DUEL_X, RIVAL_Z } from './shots';

/** So lange dauert der Fauststoß nach dem Match, danach gehört das Bild dem Sieger. */
export const MEET_MS = 1200;
/** So lange wischt sich jemand vor dem Schlussdoppel die Stirn. */
export const WIPE_MS = 850;

/** Halb zueinander, halb zur Kamera. So sieht man beide Gesichter. */
const TURN = 0.72;
const TOUCH_MS = 430;
/** Etwas vor der Mitte, damit kein Bauch im Weg ist. */
const FRONT_M = 0.13;
/** Der Blick geht knapp am anderen vorbei, sonst sähe man nur zwei Hinterköpfe. */
const GLANCE_M = 0.42;

type Cue = (ms: number, run: () => void) => void;

const headOf = ({ spec }: CharacterView): number => spec.height * 0.87;

/** Beide drehen sich zueinander, sehen sich an und stoßen die Fäuste zusammen. */
export const bumpFists = (self: Rival, rival: Rival, cue: Cue, onTouch: () => void): void => {
  if (!self.view || !rival.view) return;
  const y = 0.665 * Math.min(self.view.spec.height, rival.view.spec.height);
  for (const [who, other, x] of [[self, rival.view, DUEL_X], [rival, self.view, -DUEL_X]] as const) {
    const view = who.view as CharacterView;
    const away = Math.sign(x);
    who.turnTo(away * TURN, away * TURN * 0.45);
    who.watch({ x: -x, y: headOf(other), z: RIVAL_Z - GLANCE_M });
    // Der Wurfarm eines Linkshänders ist sein linker, dort zeigt der Daumen zur anderen Seite.
    const thumb = new Vector3(0, 0, away * (view.spec.hand === 'left' ? -1 : 1));
    const fist = (gap: number, up: number): void =>
      view.reach({ side: 'R', touch: 'knuckles', of: 'world', at: new Vector3(away * gap, y + up, RIVAL_Z - FRONT_M), along: new Vector3(-away, 0.05, -0.12), thumb, curl: 1 });
    fist(0.15, -0.07);
    cue(TOUCH_MS - 190, () => fist(-0.004, 0));
    cue(TOUCH_MS + 90, () => fist(0.05, 0.02));
    cue(TOUCH_MS + 330, () => view.reach(null));
  }
  cue(TOUCH_MS, onTouch);
};

/** Einmal mit dem Handrücken über die Stirn. Der Wurfarm hält dabei den Dart. */
export const wipeBrow = (view: CharacterView, cue: Cue): void => {
  view.setExpression('nervous', WIPE_MS + 500);
  const hand = (x: number, y: number): void =>
    view.reach({ side: 'L', touch: 'palm', of: 'head', at: new Vector3(x, y, 0.15), along: new Vector3(-1, 0.3, 0.1), thumb: new Vector3(0, 1, 0), curl: 0.3 });
  hand(0.1, 0.3);
  cue(330, () => hand(-0.03, 0.325));
  cue(WIPE_MS - 220, () => view.reach(null));
};
