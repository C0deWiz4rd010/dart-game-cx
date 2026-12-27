import { STEEL, type BoardSpec, type PointMm } from '../rules/board';
import { streamFor, type DartKey } from '../rules/rng';
import { flightMs, solveAngle } from '../throw/ballistics';
import { settleLanding, type SettledThrow } from '../throw/settleLanding';
import type { Nerves } from './nerves';
import { practiceSpread, practised, type Practice } from './practice';
import type { RivalSpec, RivalTraits } from './roster';
import { rivalSigma } from './skill';
import { chooseTarget, type Target, type TargetInput } from './target';

export interface BotThrow {
  /** Darts dieser Aufnahme, die schon in der Scheibe stecken. */
  stuck: readonly PointMm[];
  key: DartKey;
  rival: RivalSpec;
  /** Verschiebt die Stärke um so viele Punkte im Schnitt. */
  strengthOffset: number;
  /** Fehlt bei der Sisalscheibe. */
  board?: BoardSpec;
  /** Was ein Erzrivale für diesen Abend geübt hat. */
  practice?: Practice;
  /** Was der Druck mit ihm macht. Fehlt ohne Druck. */
  nerves?: Pick<Nerves, 'spread' | 'onDouble'>;
  /** Seegang in der Hafenkneipe, 1 ist ruhige See. */
  rock?: number;
}

export interface PlanDartInput extends TargetInput, BotThrow {
  opponentRest: number | null;
}

const SPEED_MS: Record<RivalTraits['tempo'], number> = { slow: 5.8, normal: 6.5, fast: 7.4 };
const MOOD_LIMIT = 2;
/** Ab hier genügen dem Gegner ein Einfachfeld und ein Doppel. Höhere Finishes gelingen zu selten, um zu drohen. */
const THREAT_REST = 60;

/** Faktor auf die Streuung aus Laune, Druck und Seegang. Die Laune gilt für die ganze Aufnahme, deshalb immer der Schlüssel des ersten Darts. */
export const moodFactor = ({ key, rival, practice, nerves, rock = 1 }: BotThrow): number => {
  const mood = streamFor({ ...key, dart: 0 }, 'mood').gauss();
  return Math.exp(practised(rival.traits, practice).moodSwing * Math.min(MOOD_LIMIT, Math.max(-MOOD_LIMIT, mood))) * (nerves?.spread ?? 1) * rock;
};

/** Dazu Schlussdoppel und drohende Niederlage. */
const spreadFactor = (input: PlanDartInput, target: Target): number => {
  const { doublePressure, clutch } = practised(input.rival.traits, input.practice);
  const onDouble = target.field.isDouble && target.field.score === input.rest;
  const threatened = input.opponentRest !== null && input.opponentRest <= THREAT_REST;
  return moodFactor(input) * (onDouble ? (1 + doublePressure) * (input.nerves?.onDouble ?? 1) : 1) * (threatened ? 1 - clutch : 1) * practiceSpread(input.practice, onDouble);
};

/** Wurf auf einen Punkt mit der Streuung in mm. */
export const throwAt = (input: BotThrow, aim: PointMm, spread: number): SettledThrow => {
  const skill = streamFor(input.key, 'skill');
  const raw = { x: aim.x + skill.gauss() * spread, y: aim.y + skill.gauss() * spread };
  const speed = SPEED_MS[input.rival.traits.tempo];
  const { id, flightM } = input.board ?? STEEL;
  return {
    aim,
    settled: settleLanding(raw, input.stuck, { bounce: true, board: id }, streamFor(input.key, 'settle')),
    flightMs: flightMs(speed, solveAngle(speed, raw.y, flightM) ?? 0, flightM),
    breakdown: null
  };
};

/** Ein Dart der KI bei x01. Hängt nur von der Eingabe ab, deshalb ändert Vorspulen nie das Ergebnis. */
export const planDart = (input: PlanDartInput): SettledThrow => {
  const sigma = rivalSigma(input.rival, input.strengthOffset, input.board?.id);
  const target = chooseTarget(input, sigma, input.rival.traits.scoringAim);
  return throwAt(input, target.aim, sigma * spreadFactor(input, target));
};
