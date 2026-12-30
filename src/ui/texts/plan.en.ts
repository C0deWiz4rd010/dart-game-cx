import type { Text } from '../../i18n/lang';
import type { planDe } from './plan.de';
import type { PlaceId } from '../../game/bar/places';
import type { TownId } from '../../game/bar/roomPlan';
import { tentEn } from './tent.en';

const places: Record<PlaceId, string> = {
  scheibe: 'This is where you throw: warm up, play freely or go to a match.',
  pokale: 'Charlie’s shelf for everything you win.',
  orden: 'Your medals, nailed neatly to the wall.',
  tafel: 'Your numbers, written in chalk.',
  koffer: 'Pick your darts, rebuild and paint them.',
  vitrine: 'Darts, parts, clothes and odds and ends for coins.',
  fenster: 'Have a nosy at what’s going on outside.',
  spiegel: 'Hair, clothes and your player card.',
  musikbox: 'Music on, music off.',
  tuer: 'Out into the street and over into town.',
  turnierplan: 'Who’s playing who, and who’s already out.',
  pokal: 'All shiny. Win the final and it’s yours.',
  publikum: 'Just waiting for you to give them a wave.',
  ausgang: 'Out into the street and over into town.',
  strikeomat: 'Lottie’s soft tip, all lights and racket.',
  gewinne: 'Cuddly toys, cups and Lottie’s stern eye.',
  training: 'Drills for Eye, Calm and Arm.',
  laufsteg: 'The walk all the greats have taken.',
  bestenliste: 'Anyone top of this has too much loose change.',
  steuerrad: 'Off a real trawler. Still turns.',
  nebelhorn: 'Loud. Very loud.',
  fernrohr: 'Shows the whole harbour when it’s not raining. So, rarely.',
  klabauter: 'The house’s friendly spirit, with a red nose.',
  plane: 'Hums, glows and is none of your business. Says Lottie.',
  getraenke: 'Eight flavours, ice cold. Sometimes sticks.',
  wechsler: 'Turns coins into tokens.',
  ping: 'The round table: take on five ghosts or a friend.',
  rennen: 'A racing seat: town, harbour and hills against the clock.',
  hockey: 'Air hockey against all the regulars, or two on one device.',
  greifer: 'Twelve cuddly toys waiting for a steady hand.',
  flipper: 'Pinball with a ramp, a moon base and a cheeky comet.',
  weltraum: 'A landed space capsule. Aliens waiting inside.',
  keksklau: 'A mouse, a sack and an awful lot of biscuits.',
  faust: 'Six opponents, one belt, no excuses.',
  block: 'Stack blocks, clear rows, throw darts.',
  presse: 'What the paper’s been saying about you.',
  sicherung: 'It’s suspiciously dark in here tonight.',
  torte: 'Party time today. Fingers off the icing.',
  quiztafel: 'One question, three answers, a few coins.',
  fernseher: 'Live tonight from Crown Palace.'
};

/** Name und ein Satz zu jedem Haus. */
const town: Record<TownId, readonly [string, string]> = {
  kneipe: ['The Lucky Arrow', 'Your local. Charlie’s already pouring.'],
  spielhalle: ['Strike Zone', 'Neon, coins and Lottie. Soft tip till the bulbs glow.'],
  halle: ['Town Hall', 'Where the Town Championship is fought out.'],
  palast: ['Crown Palace', 'The biggest stage of all, under a glass dome.'],
  hafen: ['The Salty Ghost', 'A crooked shack on the jetty. You can smell the tar from here.'],
  zelt: ['Beer tent', 'Brass band, gingerbread and a crowd that never shuts up.']
};

export const planEn: Text<typeof planDe> = {
  text: 'Tap where you want to go',
  pages: { raum: 'Here', stadt: 'Town' },
  pick: 'Tap a pin or a face.',
  waiting: 'Something’s waiting for you',
  go: 'Walk there',
  jump: 'Skip there',
  you: 'You',
  here: 'You are here',
  back: 'Show room',
  pickTown: 'Tap a building.',
  places,
  night: 'Lottie’s home-made job. Four games for the dark, Flix keeps watch.',
  town,
  /** Warum es dort noch nicht hingeht. */
  locked: { halle: 'Opens once you reach the Town Championship in Career.', palast: 'Invited guests only. Win the Town Championship first.', hafen: 'Only the folk from the club can show you the way over the jetties. Win your way there.', zelt: tentEn.locked },
  map: (name: string) => `Floor plan: ${name}`,
  townMap: 'Town map'
} as const;
