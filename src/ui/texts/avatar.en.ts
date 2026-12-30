import type { Text } from '../../i18n/lang';
import type { avatarDe } from './avatar.de';

/** Texte zum Avatar. Die Reihenfolge der Namen folgt den Nummern im Spielstand. */
export const avatarEn: Text<typeof avatarDe> = {
  /** Zeichen fürs Shirt. */
  logos: { pfeil: 'Arrow', scheibe: 'Board', blitz: 'Bolt', krone: 'Crown', stern: 'Star', flamme: 'Flame' } as Record<string, string>,
  title: 'Your look',
  tile: 'Face, hair, outfit and celebration',
  who: 'Whose character?',
  parts: 'What do you fancy changing?',
  tabs: { head: 'Head', hair: 'Hair', outfit: 'Outfit', accessory: 'Extras', colors: 'Colours', logo: 'Logo', gesture: 'Posture' },
  cheer: 'Cheer',
  posture: 'How you stand and walk',
  postures: { ohne: 'Normal', laessig: 'Laid-back', stolz: 'Proud', schuechtern: 'Shy', breitbeinig: 'Swagger' },
  heads: ['Round', 'Square', 'Fine', 'Seasoned', 'Chubby'],
  hairs: ['Short', 'Curls', 'Bob', 'Plait', 'Quiff', 'Bun', 'Undercut', 'Dreads', 'Waves'],
  outfits: ['Jersey', 'Hoodie', 'Varsity jacket', 'Check shirt', 'Denim jacket', 'Dungarees'],
  accessories: ['Glasses', 'Cap', 'Scarf', 'Woolly hat', 'Sunglasses', 'Headphones'],
  fist: 'Fist pump',
  tryGesture: 'Just a peek. You can only celebrate like this in a game once the move is yours.',
  none: 'None',
  surprise: 'Surprise me',
  looks: {
    rocker: 'Rock star', tolle: 'Quiff with style', surf: 'Sun in your hair', dj: 'On the decks', skate: 'Skate park', college: 'Uni first team', wald: 'Out of the woods',
    buch: 'Bright spark', neon: 'Neon night', meister: 'Old school', reise: 'Round the world', werk: 'Fresh from work', sport: 'Full-on pro', winter: 'Wrapped up warm'
  } as Record<string, string>,
  locked: 'Locked',
  tryOn: 'Just a peek. You can only wear it in a game once it’s yours.',
  colors: { skin: 'Skin', hair: 'Hair', top: 'Top', bottom: 'Legs', accent: 'Accent' },
  own: 'Own colour',
  colorOf: (part: string, n: number) => `${part}: colour ${n}`,
  ownOf: (part: string) => `${part}: choose your own colour`,
  stage: 'Preview of your character, drag to turn'
} as const;
