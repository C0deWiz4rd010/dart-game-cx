import { feudOf, type Pawn } from '../game/career/feud';
import { opponentAt } from '../game/career/ladder';
import type { SaveV2 } from '../game/save/schema';
import { feudText } from './texts/feud';

/** Der Satz an der Tafel, samt Unterschrift. */
export const boardLine = ({ id, mine, seed }: Pick<Pawn, 'id' | 'mine' | 'seed'>, player: string): { text: string; sign: string } => {
  const { name } = opponentAt(id, 0);
  return mine
    ? { text: feudText.mine[seed % feudText.mine.length].replace('{wer}', name), sign: feudText.sign(player) }
    : { text: (feudText.theirs[id] ?? feudText.theirs.heinz).replace('{ich}', player), sign: feudText.sign(name) };
};

/** Was gerade eingelöst wird, `null` ohne offenen Einsatz. */
export const pawnLine = ({ career }: Pick<SaveV2, 'career'>): string | null => {
  const { pawn } = feudOf(career);
  if (!pawn) return null;
  const { name } = opponentAt(pawn.id, 0);
  const { trikot, tafel } = feudText.pawn;
  if (pawn.kind === 'trikot') return (pawn.mine ? trikot.mine : trikot.theirs)(name, pawn.left);
  return pawn.mine ? tafel.mine(pawn.left) : tafel.theirs(name, pawn.left);
};
