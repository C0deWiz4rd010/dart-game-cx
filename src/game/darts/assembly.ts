import type { PartKind } from '../rpg/parts';

// Bewegung der Werkbank: Der Dart schwebt zerlegt, ein neues Teil schraubt sich fest, dann dreht sich das Ganze im Licht.

export const PIECES = ['tip', 'barrel', 'shaft', 'flight'] as const;
export type PieceId = (typeof PIECES)[number];

/** Zerlegt: Abstand vom Platz im fertigen Dart in Metern, vorn ist plus. Das Barrel bleibt liegen. */
export const APART: Readonly<Record<PieceId, number>> = { tip: 0.017, barrel: 0, shaft: -0.017, flight: -0.034 };

export interface Pose {
  /** Entlang der Achse, 0 ist festgeschraubt. */
  along: number;
  /** Höhe über der Achse. */
  lift: number;
  /** Eigene Drehung um die Achse. */
  turn: number;
}

/** Zeitpunkte des Einbaus in Millisekunden: Teil ist da, sitzt fest, hat sich gezeigt, liegt wieder offen. */
export const FIT = { there: 280, tight: 980, shown: 1900, open: 2400 } as const;

const ROUNDS = 3;
const DROP = -0.045;
const clamp = (x: number): number => Math.min(Math.max(x, 0), 1);
const part = (ms: number, from: number, to: number): number => clamp((ms - from) / (to - from));
const soft = (x: number): number => x * x * (3 - 2 * x);
const out = (x: number): number => 1 - (1 - x) ** 3;

export interface BenchPose {
  pieces: Record<PieceId, Pose>;
  /** Drehung des ganzen Darts zusätzlich zur ruhigen Rolle. */
  spin: number;
}

/**
 * Stellung aller Teile. `open` ist 0 für den fertigen und 1 für den zerlegten Dart.
 * Mit `kind` läuft seit `ms` der Einbau dieses Teils, danach ist alles wieder wie vorher.
 */
export const benchPose = (open: number, kind: PartKind | null = null, ms = 0): BenchPose => {
  const fits = kind !== null && ms < FIT.open;
  // Erst schraubt sich das neue Teil hinein, der Rest rückt im letzten Drittel nach.
  const screwed = part(ms, FIT.there, FIT.tight);
  const reopen = soft(part(ms, FIT.shown, FIT.open));
  const pose = (id: PieceId): Pose => {
    const home = APART[id] * open;
    if (!fits) return { along: home, lift: 0, turn: 0 };
    const isNew = id === kind;
    const closed = isNew ? screwed : soft(clamp(screwed * 3 - 2));
    return {
      along: home * (1 - closed + closed * reopen),
      lift: isNew ? DROP * (1 - out(part(ms, 0, FIT.there))) : 0,
      turn: isNew ? (1 - screwed) * ROUNDS * Math.PI * 2 : 0
    };
  };
  return {
    pieces: { tip: pose('tip'), barrel: pose('barrel'), shaft: pose('shaft'), flight: pose('flight') },
    spin: fits ? soft(part(ms, FIT.tight, FIT.shown)) * Math.PI * 2 : 0
  };
};
