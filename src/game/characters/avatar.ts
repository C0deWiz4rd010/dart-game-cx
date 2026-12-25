import type { AvatarConfig, Handedness } from '../save/schema';
import arm from './arm.json';
import data from './avatar.json';
import type { FigureSpec } from './types';

/** Dieselbe Beschreibung liest Blender beim Bauen der Bausteine. */
export const AVATAR_COUNTS = { head: data.heads.length, hair: data.hairs.length, outfit: data.outfits.length, accessory: data.accessories.length } as const;

/** Gilt, solange nichts gewählt ist. */
export const DEFAULT_AVATAR: AvatarConfig = {
  version: 1, head: 0, hair: 0, outfit: 0, accessory: null, logo: 'pfeil',
  colors: { skin: '#d9a07a', hair: '#5a3a26', top: '#2f7f79', bottom: '#33405c', accent: '#e0a03a' }
};

/** Der Gast sieht von sich aus anders aus, sonst wären beide beim Spiel zu zweit nicht zu unterscheiden. */
export const GUEST_AVATAR: AvatarConfig = {
  version: 1, head: 2, hair: 2, outfit: 0, accessory: null, logo: 'stern',
  colors: { skin: '#b97a55', hair: '#2a211f', top: '#a8413c', bottom: '#3a3c42', accent: '#efe3c8' }
};

export const avatarOf = (who: 'owner' | 'guest', avatar: AvatarConfig | null): AvatarConfig => avatar ?? (who === 'owner' ? DEFAULT_AVATAR : GUEST_AVATAR);

/** Farben, die zu keiner Auswahl gehören. */
const FIXED: FigureSpec['palette'] = { vest: '#ece6d8', shoes: '#e6e0d2', metal: '#c8ccd2', dark: '#26221f', white: '#f1ebdd' };

const paletteOf = ({ colors }: AvatarConfig): FigureSpec['palette'] => ({
  ...FIXED, skin: colors.skin, hair: colors.hair, shirt: colors.top, trousers: colors.bottom, trim: colors.accent, accent: colors.accent
});

/** Beschreibung wie bei jeder anderen Figur. Nur Teile und Logo stehen in der Kennung, Farben brauchen kein neues Modell. */
export const avatarSpec = (avatar: AvatarConfig, hand: Handedness): FigureSpec => {
  const { head, hair, outfit, accessory, logo } = avatar;
  const look = data.heads[head];
  return {
    ...(data.base as unknown as FigureSpec),
    id: ['avatar', head, hair, outfit, accessory ?? 'ohne', logo ?? 'ohne'].join('-'),
    hand,
    features: look.features as FigureSpec['features'],
    palette: { ...paletteOf(avatar), iris: look.features.iris },
    parts: { head, hair, outfit, accessory, logo }
  };
};

const CAP = data.accessories.indexOf('kappe');

/** Dateien eines Avatars. Unter der Kappe trägt jede Frisur eine flache Fassung. */
export const pieceFiles = ({ head, hair, outfit, accessory }: Pick<AvatarConfig, 'head' | 'hair' | 'outfit' | 'accessory'>): { head: string; outfit: string; hair: string; accessory: string | null } => ({
  head: `avatar-kopf-${head}`,
  outfit: `avatar-outfit-${outfit}`,
  hair: `avatar-haar-${hair}${accessory === CAP ? '-kappe' : ''}`,
  accessory: accessory === null ? null : `avatar-zubehoer-${accessory}`
});

/** Zu jedem Outfit gehört ein Ärmel. */
export const ARM_FILES: readonly string[] = ['arm-trikot', 'arm', 'arm-college'];

/** Der sichtbare eigene Arm in den Farben des Avatars. */
export const armSpec = (avatar: AvatarConfig): FigureSpec => ({ ...(arm as unknown as FigureSpec), armSpread: 0, id: ARM_FILES[avatar.outfit], palette: paletteOf(avatar) });
