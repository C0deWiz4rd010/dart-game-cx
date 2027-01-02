import { rivalById } from '../../game/ai/roster';
import type { CareerBooking, CareerMatch } from '../../game/career/career';
import { MERCY_LOSSES, taleOf } from '../../game/tale/tale';
import { taleExtra as t } from '../texts/taleExtra';

/** Nach einer Niederlage in der Geschichte redet erst der Gegner, dann deine Ecke. */
export const lossLines = (booking: CareerBooking | null, { step, side, opponent }: CareerMatch): string[] => {
  if (!booking || booking.won || !step || step.outcome === 'both') return [];
  const { career } = booking.save;
  const lost = (side ? career.sides?.[side]?.lost : taleOf(career).lost) ?? 1;
  const { corner } = taleOf(career);
  const own = t.lost.rival[step.id];
  const helpers = (corner && t.lost.corner[corner]) ?? t.lost.anyone;
  const name = rivalById(opponent.baseId).name;
  const line = lost === 1 && own ? t.lost.line(name, own) : corner && t.lost.corner[corner] ? t.lost.line(rivalById(corner).name, helpers[lost % helpers.length]) : helpers[lost % helpers.length];
  return [line, ...(lost <= MERCY_LOSSES ? [t.lost.mercy(name)] : [])];
};
