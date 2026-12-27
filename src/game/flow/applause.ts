import { hasTalent } from '../rpg/talents';
import type { RpgState } from '../rpg/state';

/** Seufzt das Publikum? Nur um den, zu dem es hält: wenn er sich überwirft oder die Entscheidung liegen lässt. `tension` siehe `tensionOf`. */
export const sighsAt = ({ bust, won }: { bust: boolean; won: boolean }, tension: number, isOwn: boolean, rpg: RpgState): boolean =>
  !won && (bust || tension > 0) && isOwn !== hasTalent(rpg, 'auswaertsspiel');

/** Wie laut das Publikum nach einer Aufnahme wird, 0 für Ruhe. Für 180 ist der große Jubel schon da. */
export const applauseFor = (score: number, isOwn: boolean, inHall: boolean, rpg: RpgState): number => {
  if (score >= 180) return 0;
  // Auswärts hält das Publikum zum Gegner.
  if (hasTalent(rpg, 'auswaertsspiel')) return isOwn ? 0 : score >= 60 ? 0.8 : 0;
  if (isOwn && score >= 140 && hasTalent(rpg, 'rampensau')) return 1;
  if (isOwn && score >= 80 && hasTalent(rpg, 'heimspiel')) return 0.7;
  return inHall && score >= 100 ? (isOwn ? 0.6 : 0.35) : 0;
};
