import type { Pawn } from '../career/feud';
import { opponentAt, type Opponent } from '../career/ladder';
import type { AvatarConfig, SaveV2 } from '../save/schema';
import { avatarOf } from './avatar';
import { FIGURES } from './figures';
import type { FigureSpec } from './types';

type Holder = Pick<SaveV2, 'career' | 'owner'>;
const jersey = ({ career }: Holder, mine: boolean): Pawn | null => {
  const pawn = career.feud?.pawn;
  return pawn?.kind === 'trikot' && pawn.mine === mine ? pawn : null;
};

/** Bei diesen Figuren sieht man Weste, Pullunder oder Strickjacke, bei allen anderen das Hemd. */
const IN_VEST: readonly string[] = ['heinz', 'kalle', 'rex', 'paul', 'gerda', 'enno', 'willi', 'violetta', 'buchhalter', 'kron'];
const slotOf = (baseId: string): 'vest' | 'shirt' => (IN_VEST.includes(baseId) ? 'vest' : 'shirt');

/** Wer das Trikot verspielt hat, tritt in deiner Farbe an. */
export const inPawn = <T extends Pick<Opponent, 'id' | 'baseId' | 'palette'>>(save: Holder, opponent: T): T =>
  jersey(save, false)?.id === opponent.id ? { ...opponent, palette: { ...opponent.palette, [slotOf(opponent.baseId)]: avatarOf('owner', save.owner.avatar).colors.top } } : opponent;

/** Die eigene Figur, nach einer verlorenen Wette in der Farbe des Rivalen. Der Baukasten selbst bleibt, wie er ist. */
export const ownAvatar = (save: Holder): AvatarConfig => {
  const own = avatarOf('owner', save.owner.avatar);
  const pawn = jersey(save, true);
  if (!pawn) return own;
  const { baseId, palette } = opponentAt(pawn.id, 0);
  const slot = slotOf(baseId);
  const figure = (FIGURES as Record<string, FigureSpec | undefined>)[baseId];
  return { ...own, colors: { ...own.colors, top: palette[slot] ?? figure?.palette[slot] ?? own.colors.top } };
};
