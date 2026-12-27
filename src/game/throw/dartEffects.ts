import { TWO_THIRDS } from '../career/grouping';
import { STAT_IDS, type StatId, type TraitId } from '../rpg/state';
import { STEEL } from '../rules/board';
import { ASSISTS, type AssistId } from './assist';
import { flightMs, landingY, solveAngle } from './ballistics';
import { TUNING, throwParams, type DartStats } from './dartStats';

/** Was die vier Werte bei dieser Wurfhilfe wirklich bewirken, in Millimetern und Millisekunden. */
export interface DartEffects {
  /** Radius, in dem zwei von drei Darts landen, wenn sonst alles stimmt. */
  spreadMm: number;
  swayMm: number;
  /** So weit darf man neben dem Ringschluss liegen. */
  windowMs: number;
  /** So viel tiefer landet ein Dart, der 20 ms über das Fenster hinaus zu spät kommt. */
  slipMm: number;
  flightMs: number;
}

export const LATE_MS = 20;

export const effectsOf = (stats: DartStats, assistId: AssistId): DartEffects => {
  const params = throwParams(stats);
  const assist = ASSISTS[assistId];
  const { flightM } = STEEL;
  const angle = solveAngle(params.speedMs, 0, flightM) ?? 0;
  const late = LATE_MS * assist.timing;
  const slip = landingY(params.speedMs, angle, flightM) - landingY(params.speedMs * (1 + TUNING.speedPerMs * late), angle + TUNING.angleRadPerMs * late, flightM);
  return { spreadMm: TWO_THIRDS * params.residualMm, swayMm: params.swayMm * assist.sway, windowMs: params.windowMs * assist.window, slipMm: slip, flightMs: flightMs(params.speedMs, angle, flightM) };
};

/** Eigenarten, die bei dieser Wurfhilfe ins Leere greifen: Ohne Abpraller gibt es nichts zu halten, ohne Timing kein Zeitfenster. */
export const idleTrait = (trait: TraitId, assistId: AssistId): boolean => (trait === 'magnetisch' && !ASSISTS[assistId].bounce) || (trait === 'fruehstarter' && ASSISTS[assistId].timing === 0);

/** Werte, die bei dieser Wurfhilfe nichts ändern. Ohne Timing gibt es keinen Zeitfehler, den Tempo oder Nachsicht mildern könnten. */
export const idleStats = (assistId: AssistId): StatId[] => (ASSISTS[assistId].timing === 0 ? STAT_IDS.filter((id) => id === 'speed' || id === 'forgiveness') : []);
