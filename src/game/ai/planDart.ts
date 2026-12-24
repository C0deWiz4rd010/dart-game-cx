import type { PointMm } from '../rules/board';
import { streamFor, type DartKey } from '../rules/rng';
import { flightMs, solveAngle } from '../throw/ballistics';
import { settleLanding, type SettledThrow } from '../throw/settleLanding';
import type { RivalSpec, RivalTraits } from './roster';
import { rivalSigma } from './skill';
import { chooseTarget, type Target, type TargetInput } from './target';

export interface PlanDartInput extends TargetInput {
  /** Darts dieser Aufnahme, die schon in der Scheibe stecken. */
  stuck: readonly PointMm[];
  opponentRest: number | null;
  key: DartKey;
  rival: RivalSpec;
  /** Verschiebt die Stärke um so viele Punkte im Schnitt. */
  strengthOffset: number;
}

const SPEED_MS: Record<RivalTraits['tempo'], number> = { slow: 5.8, normal: 6.5, fast: 7.4 };
const MOOD_LIMIT = 2;
/** Ab hier genügen dem Gegner ein Einfachfeld und ein Doppel. Höhere Finishes gelingen zu selten, um zu drohen. */
const THREAT_REST = 60;

/** Faktor auf die Streuung aus Laune, Schlussdoppel und drohender Niederlage. */
const spreadFactor = (input: PlanDartInput, target: Target): number => {
  const { moodSwing, doublePressure, clutch } = input.rival.traits;
  // Eine Laune gilt für die ganze Aufnahme, deshalb immer der Schlüssel des ersten Darts.
  const mood = streamFor({ ...input.key, dart: 0 }, 'mood').gauss();
  const onDouble = target.field.isDouble && target.field.score === input.rest;
  const threatened = input.opponentRest !== null && input.opponentRest <= THREAT_REST;
  return (
    Math.exp(moodSwing * Math.min(MOOD_LIMIT, Math.max(-MOOD_LIMIT, mood))) *
    (onDouble ? 1 + doublePressure : 1) *
    (threatened ? 1 - clutch : 1)
  );
};

/** Ein Dart der KI. Hängt nur von der Eingabe ab, deshalb ändert Vorspulen nie das Ergebnis. */
export const planDart = (input: PlanDartInput): SettledThrow => {
  const sigma = rivalSigma(input.rival, input.strengthOffset);
  const target = chooseTarget(input, sigma, input.rival.traits.scoringAim);
  const spread = sigma * spreadFactor(input, target);
  const skill = streamFor(input.key, 'skill');
  const raw = { x: target.aim.x + skill.gauss() * spread, y: target.aim.y + skill.gauss() * spread };
  const speed = SPEED_MS[input.rival.traits.tempo];
  return {
    aim: target.aim,
    settled: settleLanding(raw, input.stuck, { bounce: true }, streamFor(input.key, 'settle')),
    flightMs: flightMs(speed, solveAngle(speed, raw.y) ?? 0),
    breakdown: null
  };
};
