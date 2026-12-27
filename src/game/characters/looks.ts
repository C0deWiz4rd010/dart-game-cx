import type { AvatarConfig } from '../save/schema';
import type { ClipId } from './types';

type Paint = readonly [top: string, bottom: string, accent: string];

/** Ein stimmiger Typ. Jede Liste enthält nur, was zueinander passt, gewürfelt wird innerhalb davon. */
export interface Look {
  id: string;
  head: readonly number[];
  hair: readonly number[];
  hairColour: readonly string[];
  /** Nach Vorliebe. Was einem noch nicht gehört, fällt weg, das Trikot hat jeder. */
  outfit: readonly number[];
  accessory: readonly (number | null)[];
  logo: readonly (string | null)[];
  paint: readonly Paint[];
  clip: ClipId;
}

const [SHORT, CURLS, BOB, PONY, QUIFF, BUN, UNDERCUT, DREADS, WAVES] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const [JERSEY, HOODIE, COLLEGE, FLANNEL, DENIM, DUNGAREES] = [0, 1, 2, 3, 4, 5];
const [GLASSES, CAP, SCARF, BEANIE, SHADES, PHONES] = [0, 1, 2, 3, 4, 5];
const [ROUND, SQUARE, FINE, AGED, CHUBBY] = [0, 1, 2, 3, 4];

const BLACK = '#1d1715';
const DARK = '#2a211f';
const BROWN = '#5a3a26';
const CHESTNUT = '#7a4426';
const GINGER = '#b5502e';
const HONEY = '#c99b45';
const NATURAL = [BLACK, DARK, BROWN, CHESTNUT, GINGER, HONEY];

export const LOOKS: readonly Look[] = [
  { id: 'rocker', head: [SQUARE, ROUND, AGED], hair: [QUIFF, UNDERCUT, DREADS, WAVES], hairColour: [BLACK, DARK, '#7c1f2a'], outfit: [DENIM, HOODIE, JERSEY], accessory: [SHADES, SHADES, null], logo: ['flamme', 'blitz'], paint: [['#292b31', '#23252b', '#d13a30'], ['#5a1c26', '#24262c', '#e6b04a'], ['#2f4a72', '#25282f', '#efe3c8']], clip: 'airGuitar' },
  { id: 'tolle', head: [SQUARE, FINE, ROUND], hair: [QUIFF], hairColour: [BLACK, BROWN, GINGER], outfit: [COLLEGE, JERSEY, DENIM], accessory: [null, null, SHADES], logo: ['stern', 'pfeil'], paint: [['#b3262e', '#26324d', '#f3ead6'], ['#1e7f7a', '#2b2d38', '#ffd98a'], ['#2b3f7a', '#2a2c33', '#ff6b57']], clip: 'win' },
  { id: 'surf', head: [FINE, ROUND], hair: [WAVES, CURLS, DREADS, PONY], hairColour: ['#d9b25a', HONEY, '#a8632e'], outfit: [JERSEY, HOODIE, DENIM], accessory: [null, SHADES, SHADES], logo: ['stern', 'scheibe', null], paint: [['#1f9aa8', '#d9c59a', '#ff8a4c'], ['#ff7a59', '#31506f', '#ffe3a6'], ['#2c7fb8', '#cdbb8e', '#ffd257']], clip: 'intro' },
  { id: 'dj', head: [FINE, ROUND, SQUARE], hair: [UNDERCUT, SHORT, DREADS, BUN], hairColour: [BLACK, '#2f9fc2', '#d9569a', DARK], outfit: [HOODIE, DENIM, JERSEY], accessory: [PHONES], logo: ['blitz', 'scheibe'], paint: [['#4b2c82', '#22242b', '#33e0c0'], ['#1f2a44', '#191c24', '#ff5fa8'], ['#e4dccb', '#2a2c33', '#ff7a2e']], clip: 'airGuitar' },
  { id: 'skate', head: [ROUND, FINE, CHUBBY], hair: [SHORT, CURLS, WAVES], hairColour: NATURAL, outfit: [HOODIE, FLANNEL, JERSEY], accessory: [CAP, BEANIE], logo: ['blitz', 'flamme'], paint: [['#d9482f', '#2b3142', '#f2c14e'], ['#3d7a52', '#34373f', '#f0e3c2'], ['#f2b632', '#2f3f5f', '#33363f']], clip: 'win' },
  { id: 'college', head: [ROUND, SQUARE, FINE], hair: [SHORT, QUIFF, PONY, CURLS, WAVES], hairColour: NATURAL, outfit: [COLLEGE, JERSEY], accessory: [null, null, CAP], logo: ['pfeil', 'krone', 'stern'], paint: [['#1d3f72', '#2e3440', '#f0b429'], ['#7c1d2b', '#33363f', '#f0d9a0'], ['#1f6b4c', '#2b2f38', '#f4ead0']], clip: 'good' },
  { id: 'wald', head: [SQUARE, AGED, CHUBBY], hair: [SHORT, UNDERCUT, CURLS, BUN], hairColour: [DARK, BROWN, CHESTNUT, GINGER], outfit: [FLANNEL, HOODIE], accessory: [BEANIE, null], logo: ['pfeil', null], paint: [['#a8322b', '#3b3a36', '#e2b25a'], ['#2f5d46', '#4a3a2a', '#e09a45'], ['#c0702a', '#2d3a55', '#f1e2bd']], clip: 'flex' },
  { id: 'buch', head: [FINE, ROUND, AGED], hair: [BOB, BUN, SHORT, CURLS], hairColour: NATURAL, outfit: [FLANNEL, JERSEY, COLLEGE], accessory: [GLASSES], logo: ['scheibe', 'pfeil'], paint: [['#c98a2b', '#4a3728', '#2f7f79'], ['#34627a', '#51433a', '#e9c46a'], ['#7a4a6d', '#3c3f4a', '#f0c98a']], clip: 'glasses' },
  { id: 'neon', head: [FINE, ROUND], hair: [BOB, UNDERCUT, WAVES, QUIFF], hairColour: ['#ff5fa8', '#35bdd2', '#8b5cf0', '#e4dfd6'], outfit: [DENIM, COLLEGE, HOODIE], accessory: [SHADES, PHONES, null], logo: ['blitz', 'stern'], paint: [['#33244f', '#1f212b', '#ff4fa0'], ['#15454f', '#1b1f28', '#5cf0d0'], ['#3a2570', '#22242e', '#ffd23f']], clip: 'win' },
  { id: 'meister', head: [AGED], hair: [SHORT, QUIFF, BUN], hairColour: ['#b9b4ab', '#d8d4cb', '#8d8a85'], outfit: [JERSEY, COLLEGE, FLANNEL], accessory: [GLASSES, SCARF, null], logo: ['krone', 'pfeil'], paint: [['#233a5e', '#33363f', '#d9b45a'], ['#5a2432', '#2e3038', '#e6d2a0'], ['#24503f', '#33352f', '#e9cf94']], clip: 'capTip' },
  { id: 'reise', head: [ROUND, FINE, AGED], hair: [DREADS, WAVES, PONY, CURLS], hairColour: [BLACK, DARK, BROWN, CHESTNUT], outfit: [DENIM, FLANNEL, HOODIE], accessory: [SCARF, SCARF, BEANIE], logo: ['stern', 'scheibe', null], paint: [['#b5602c', '#4c5a45', '#f0c35a'], ['#3f6f73', '#5b4a3a', '#f08a4b'], ['#7d8a3f', '#3f3a34', '#f4d9a0']], clip: 'intro' },
  { id: 'werk', head: [ROUND, CHUBBY, FINE], hair: [BUN, PONY, BOB, CURLS], hairColour: NATURAL, outfit: [DUNGAREES, FLANNEL, JERSEY], accessory: [null, CAP], logo: ['pfeil', 'flamme'], paint: [['#e0b13a', '#2f4a75', '#d9483b'], ['#d8563f', '#33506e', '#f3e2b8'], ['#4fa08f', '#3a4668', '#ffd257']], clip: 'flex' },
  { id: 'sport', head: [SQUARE, FINE, ROUND], hair: [PONY, UNDERCUT, SHORT, BUN], hairColour: NATURAL, outfit: [JERSEY], accessory: [null], logo: ['pfeil', 'blitz', 'krone', 'flamme'], paint: [['#d62839', '#1d2233', '#f5efe2'], ['#0f7c6b', '#1c2530', '#ffd257'], ['#f08a24', '#20293c', '#fff0cf'], ['#2456a8', '#1d2230', '#ffcf4a']], clip: 'c180' },
  { id: 'winter', head: [CHUBBY, ROUND, FINE], hair: [CURLS, BOB, WAVES, SHORT], hairColour: NATURAL, outfit: [HOODIE, COLLEGE, DENIM], accessory: [BEANIE, SCARF], logo: ['stern', null], paint: [['#4f7fa8', '#333b50', '#f4e7cf'], ['#a24b5f', '#3b3e4a', '#f3d8b0'], ['#e8dcc4', '#4a4f60', '#c9503f']], clip: 'good' }
];

export const SKINS = ['#f3d0b5', '#e3b08c', '#d9a07a', '#b97a55', '#8d5a3b', '#5e3b28'] as const;

/** Nicht gleich noch einmal derselbe Typ. */
const REMEMBER = 5;
const recent: string[] = [];

/** Würfelt einen ganzen Typ, `owned` sagt, welche Outfits man tragen darf. */
export const rollLook = (owned: (outfit: number) => boolean, random: () => number = Math.random): { avatar: AvatarConfig; look: Look } => {
  const pick = <T>(list: readonly T[]): T => list[Math.min(Math.floor(random() * list.length), list.length - 1)];
  const look = pick(LOOKS.filter(({ id }) => !recent.includes(id)));
  recent.push(look.id);
  recent.splice(0, recent.length - REMEMBER);
  const mine = look.outfit.filter(owned);
  const outfits = mine.length > 0 ? mine : [JERSEY];
  const [top, bottom, accent] = pick(look.paint);
  return {
    look,
    avatar: {
      // Das Outfit, das den Typ ausmacht, kommt am häufigsten.
      version: 1, head: pick(look.head), hair: pick(look.hair), outfit: random() < 0.6 ? outfits[0] : pick(outfits), accessory: pick(look.accessory), logo: pick(look.logo),
      colors: { skin: pick(SKINS), hair: pick(look.hairColour), top, bottom, accent }
    }
  };
};
