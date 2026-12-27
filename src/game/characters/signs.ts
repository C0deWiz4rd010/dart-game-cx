import { Vector3 } from 'three';
import type { SignId } from '../rpg/road';
import type { Reach } from './reach';

/** Welche Finger ein Handzeichen ausstreckt. An ganzen Figuren teilen sich Ring- und kleiner Finger ein Gelenk. */
export const SIGN_FINGERS: Record<SignId, RegExp> = { daumen: /^thumb/, victory: /^(index|middle)/, eins: /^index/, rock: /^(index|pinky|ringPinky)/ };

/** Ohne eigenes Zeichen bleibt es bei der Faust. */
export const signReach = (sign: SignId | null, height: number): Reach => ({
  side: 'R',
  touch: 'palm',
  of: 'body',
  at: new Vector3(-0.2 * height, 0.8 * height, 0.16 * height),
  // Beim Daumen liegt die Faust quer, sonst zeigt die Handfläche nach vorn.
  along: sign === 'daumen' ? new Vector3(0.75, 0.1, 0.65) : new Vector3(0.08, 1, 0.12),
  thumb: sign === 'daumen' ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0.15),
  curl: 1,
  ...(sign && { raised: SIGN_FINGERS[sign] })
});

/** Unterarm quer vor der Brust, wie beim Blick auf die Uhr. */
export const wristReach = (height: number): Reach => ({
  side: 'R', touch: 'palm', of: 'body', at: new Vector3(0.06 * height, 0.655 * height, 0.21 * height), along: new Vector3(1, 0.22, 0.1), thumb: new Vector3(-0.2, 1, 0.25), curl: 0.75
});
