// Wie jemand steht und geht. Kleine Zusätze über den gemeinsamen Clips, alle Winkel in Grad.

export interface Posture {
  /** Rücken: nach vorn gebeugt oder mit der Brust voraus (negativ). */
  stoop: number;
  /** Kinn: gesenkt oder erhoben (negativ), gegen den Rücken gerechnet. */
  chin: number;
  /** So weit stehen die Beine auseinander. */
  legs: number;
  /** Abstand der Arme vom Körper. */
  arms: number;
  /** Hochgezogene Schultern. */
  shoulders: number;
  /** Beim Gehen schwankt der Oberkörper von Fuß zu Fuß … */
  sway: number;
  /** … und wippt bei jedem Schritt. */
  bounce: number;
  /** Anteil am üblichen Gehtempo. Die Schritte passen sich an, kein Fuß rutscht. */
  tempo: number;
  /** Tempo im Stehen. */
  calm: number;
}

const PLAIN: Posture = { stoop: 0, chin: 0, legs: 0, arms: 0, shoulders: 0, sway: 0, bounce: 0, tempo: 1, calm: 1 };

export const POSTURES = {
  /** Heinz: leicht gebeugt, eins nach dem anderen. */
  schlurfen: { ...PLAIN, stoop: 13, chin: -9, sway: 2.5, tempo: 0.76, calm: 0.8 },
  /** Bruno: ein Schrank auf zwei Beinen. */
  schrank: { ...PLAIN, stoop: -3, legs: 6, arms: 7, sway: 6, tempo: 0.88, calm: 0.9 },
  /** Mia: Musik im Kopf. */
  wippen: { ...PLAIN, chin: -2, sway: 4, bounce: 5, tempo: 1.12, calm: 1.25 },
  /** Dr. Selma Frost: wie mit dem Lineal gezogen. */
  kerze: { ...PLAIN, stoop: -5, chin: 3, legs: -1, arms: -2, tempo: 0.96, calm: 0.7 },
  /** Kalle: der Bauch geht voran. */
  gemuetlich: { ...PLAIN, stoop: -5, chin: 2, legs: 3, sway: 5, tempo: 0.84, calm: 0.9 },
  /** Lotte und Gerda: immer etwas zu tun. */
  flink: { ...PLAIN, stoop: 4, chin: -3, sway: 1.5, bounce: 1.5, tempo: 1.08, calm: 1.1 },
  /** Rex, und auf Wunsch die eigene Figur: Brust raus. */
  stolz: { ...PLAIN, stoop: -12, chin: 1, arms: 5, sway: 3, tempo: 0.95, calm: 0.9 },
  /** Jule: jederzeit startbereit. */
  sportlich: { ...PLAIN, stoop: -4, chin: 1, arms: 2, sway: 2, bounce: 3, tempo: 1.14, calm: 1.2 },
  /** Ronny: Kinn hoch, falls jemand fotografiert. */
  geschniegelt: { ...PLAIN, stoop: -8, chin: -4, legs: 2, arms: 3, sway: 5, bounce: 1.5, tempo: 0.98, calm: 1.05 },
  /** Enno: Der Boden könnte jederzeit schwanken. */
  seebaer: { ...PLAIN, stoop: 3, chin: -4, legs: 6, arms: 5, sway: 8, tempo: 0.82, calm: 0.75 },
  /** Violetta: jeder Schritt ein Auftritt. */
  buehne: { ...PLAIN, stoop: -9, chin: -3, legs: -1, arms: 4, sway: 6, tempo: 0.9, calm: 0.95 },
  /** Opa Willi: klein, krumm und immer in Bewegung. */
  wackelig: { ...PLAIN, stoop: 15, chin: -11, shoulders: 3, sway: 4, bounce: 2, tempo: 0.72, calm: 1.35 },
  laessig: { ...PLAIN, stoop: 6, chin: -5, legs: 2, sway: 5, bounce: 1.5, tempo: 0.92, calm: 0.85 },
  schuechtern: { ...PLAIN, stoop: 8, chin: 7, legs: -1, arms: -2, shoulders: 8, tempo: 0.95, calm: 1.15 },
  breitbeinig: { ...PLAIN, stoop: -2, legs: 8, arms: 8, sway: 7, tempo: 0.95, calm: 0.9 }
} as const satisfies Record<string, Posture>;
export type PostureId = keyof typeof POSTURES;

/** Was man der eigenen Figur geben kann. */
export const OWN_POSTURES = ['laessig', 'stolz', 'schuechtern', 'breitbeinig'] as const satisfies readonly PostureId[];
export type OwnPosture = (typeof OWN_POSTURES)[number];

const OF: Record<string, PostureId> = {
  heinz: 'schlurfen', bruno: 'schrank', mia: 'wippen', kalle: 'gemuetlich', selma: 'kerze', lotte: 'flink', rex: 'stolz',
  paul: 'schuechtern', jule: 'sportlich', uwe: 'gemuetlich', joerg: 'schrank', gerda: 'flink', ronny: 'geschniegelt',
  enno: 'seebaer', pia: 'wippen', violetta: 'buehne', willi: 'wackelig', buchhalter: 'kerze', kron: 'stolz'
};
export const postureFor = (id: string): PostureId | undefined => OF[id];

export const postureOf = (id: PostureId | null | undefined): Posture => (id ? POSTURES[id] : PLAIN);

/** Neigung des ganzen Körpers, in Bogenmaß. */
export interface Lean {
  forward: number;
  side: number;
}
export const UPRIGHT: Lean = { forward: 0, side: 0 };

const G = 9.81;
const [MOST_FORWARD, MOST_BACK, MOST_SIDE] = [0.1, 0.06, 0.11];
/** Wer sich ganz in die Kurve legt, sieht aus wie auf einem Motorrad. */
const SHARE = 0.3;
const between = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);

/** Beim Anlaufen nach vorn, beim Bremsen zurück, in der Kurve nach innen. Gerechnet aus zwei Bildern. */
export class Momentum {
  private last: { speed: number; heading: number } | null = null;

  step(speed: number, heading: number, dtMs: number): Lean {
    const { last } = this;
    this.last = { speed, heading };
    if (!last || dtMs <= 0) return UPRIGHT;
    const dt = dtMs / 1000;
    const turned = Math.atan2(Math.sin(heading - last.heading), Math.cos(heading - last.heading));
    const ahead = Math.atan((speed - last.speed) / dt / G) * SHARE;
    const inward = Math.atan((turned / dt) * speed / G) * SHARE;
    return { forward: between(ahead, -MOST_BACK, MOST_FORWARD), side: between(inward, -MOST_SIDE, MOST_SIDE) };
  }
}
