import type { AvatarConfig, Handedness, ProfileId } from '../save/schema';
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

/** Gäste sehen von sich aus anders aus, sonst wären alle an einem Gerät nicht zu unterscheiden. */
export const GUEST_AVATAR: AvatarConfig = {
  version: 1, head: 2, hair: 2, outfit: 0, accessory: null, logo: 'stern',
  colors: { skin: '#b97a55', hair: '#2a211f', top: '#a8413c', bottom: '#3a3c42', accent: '#efe3c8' }
};

const DEFAULTS: Record<ProfileId, AvatarConfig> = {
  owner: DEFAULT_AVATAR,
  guest: GUEST_AVATAR,
  guest2: {
    version: 1, head: 1, hair: 3, outfit: 1, accessory: null, logo: 'krone',
    colors: { skin: '#f3d0b5', hair: '#c9a24a', top: '#d08a2e', bottom: '#33405c', accent: '#26221f' }
  },
  guest3: {
    version: 1, head: 0, hair: 1, outfit: 2, accessory: null, logo: 'blitz',
    colors: { skin: '#8d5a3b', hair: '#2a211f', top: '#5d7a3a', bottom: '#5b4a3a', accent: '#efe3c8' }
  }
};

export const avatarOf = (who: ProfileId, avatar: AvatarConfig | null): AvatarConfig => avatar ?? DEFAULTS[who];

/** Farben, die zu keiner Auswahl gehören. */
const FIXED: FigureSpec['palette'] = { vest: '#ece6d8', shoes: '#e6e0d2', metal: '#c8ccd2', dark: '#26221f', white: '#f1ebdd' };

const paletteOf = ({ colors }: AvatarConfig): FigureSpec['palette'] => ({
  ...FIXED, skin: colors.skin, hair: colors.hair, shirt: colors.top, trousers: colors.bottom, trim: colors.accent, accent: colors.accent
});

/** Beschreibung wie bei jeder anderen Figur. Nur Teile und Logo stehen in der Kennung, Farben brauchen kein neues Modell. */
export const avatarSpec = (avatar: AvatarConfig, hand: Handedness, stars = 0): FigureSpec => {
  const { head, hair, outfit, accessory, logo } = avatar;
  const look = data.heads[head];
  return {
    ...(data.base as unknown as FigureSpec),
    id: ['avatar', head, hair, outfit, accessory ?? 'ohne', logo ?? 'ohne', ...(logo && stars > 0 ? [`s${stars}`] : [])].join('-'),
    hand,
    features: look.features as FigureSpec['features'],
    palette: { ...paletteOf(avatar), iris: look.features.iris },
    parts: { head, hair, outfit, accessory, logo, ...(logo && stars > 0 && { stars }) }
  };
};

const FOG = [159, 226, 255] as const;
const fogged = (colour: string): string => `#${[1, 3, 5].map((at, i) => Math.round(parseInt(colour.slice(at, at + 2), 16) * 0.22 + FOG[i] * 0.78).toString(16).padStart(2, '0')).join('')}`;

/** Dieselbe Figur, blass wie ein Geist. */
export const ghostSpec = (spec: FigureSpec): FigureSpec => ({ ...spec, palette: Object.fromEntries(Object.entries(spec.palette).map(([slot, colour]) => [slot, /^#[0-9a-f]{6}$/i.test(colour) ? fogged(colour) : colour])) });

/** Was oben auf dem Kopf sitzt. Beide enden auf derselben Linie. */
const HATS = ['kappe', 'strickmuetze'].map((name) => data.accessories.indexOf(name));

/** Dateien eines Avatars. Unter Kappe und Mütze trägt jede Frisur eine flache Fassung. */
export const pieceFiles = ({ head, hair, outfit, accessory }: Pick<AvatarConfig, 'head' | 'hair' | 'outfit' | 'accessory'>): { head: string; outfit: string; hair: string; accessory: string | null } => ({
  head: `avatar-kopf-${head}`,
  outfit: `avatar-outfit-${outfit}`,
  hair: `avatar-haar-${hair}${accessory !== null && HATS.includes(accessory) ? '-kappe' : ''}`,
  accessory: accessory === null ? null : `avatar-zubehoer-${accessory}`
});

/** Zu jedem Outfit gehört ein Ärmel. */
export const ARM_FILES: readonly string[] = ['arm-trikot', 'arm', 'arm-college', 'arm-flanell', 'arm-jeans', 'arm-shirt'];

/** Der sichtbare eigene Arm in den Farben des Avatars. */
export const armSpec = (avatar: AvatarConfig): FigureSpec => ({ ...(arm as unknown as FigureSpec), armSpread: 0, id: ARM_FILES[avatar.outfit], palette: paletteOf(avatar) });
