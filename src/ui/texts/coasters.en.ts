import type { Text } from '../../i18n/lang';
import type { coasterDe } from './coasters.de';
import { coasterById } from '../../game/album/coasters';
import { cardOpponent } from '../../game/album/rivals';

type Entry = readonly [name: string, text: string];

/** Name und wie man ihn bekommt. */
const list: Record<string, Entry> = {
  theke: ['Last orders', 'Hidden somewhere in the pub'],
  koffer: ['Threaded it', 'Hidden somewhere in the pub'],
  musikbox: ['Track 7B', 'Hidden somewhere in the pub'],
  spiegel: ['Fairest one', 'Hidden somewhere in the pub'],
  fass: ['Barrel pop', 'Hidden somewhere in the pub'],
  erstesBier: ['Cheers!', 'Win five legs'],
  tagwerk: ['Good shift', 'Play X01 25 times'],
  treffpunkt: ['Winning habit', 'Win 25 legs'],
  buehne: ['Limelight', 'Hidden somewhere in the Town Hall'],
  pult: ['Quiet please', 'Hidden somewhere in the Town Hall'],
  tribuene: ['Row three', 'Hidden somewhere in the Town Hall'],
  vorhang: ['Curtain up', 'Hidden somewhere in the Town Hall'],
  ausgang: ['Fire exit', 'Hidden somewhere in the Town Hall'],
  eintritt: ['Admit one', 'Enter the Town Championship'],
  finale: ['The final!', 'Win the Town Championship'],
  doppelsieg: ['Once more!', 'Win it a second time'],
  flipper: ['Tilt', 'Hidden somewhere in the arcade'],
  greifer: ['So close', 'Hidden somewhere in the arcade'],
  rennsitz: ['Left turn', 'Hidden somewhere in the arcade'],
  wechsler: ['Loose change', 'Hidden somewhere in the arcade'],
  hockey: ['Air cushion', 'Hidden somewhere in the arcade'],
  zehner: ['Adding up', 'Play Count-Up three times'],
  bombenstimmung: ['Having a blast', 'Play Bomb three times'],
  glueckspilz: ['Lucky devil', 'Play Lucky Spot three times'],
  sechzig: ['Sixty', 'Throw 60 in one X01 visit'],
  hundertvierzig: ['One-forty', 'Throw 140 in one X01 visit'],
  ersterCheck: ['Sorted', 'Check out once'],
  fuenfzigChecks: ['Home time', 'Check out 50 times'],
  fuenfhundert: ['Half a grand', 'Throw 500 darts'],
  fuenftausend: ['Calluses', 'Throw 5,000 darts'],
  klang: ['Plink', 'Have ten darts bounce out'],
  fuenf180: ['High fives', 'Throw five 180s in X01 games'],
  'platz-weltraum': ['First contact', 'Finish in the top three at Space'],
  'platz-keksklau': ['Top crumb', 'Finish in the top three at Cookie Heist'],
  'platz-faust': ['Ding!', 'Finish in the top three at Fist King'],
  'platz-block': ['No gaps', 'Finish in the top three at Block Drop'],
  'platz-flipper': ['Extra ball', 'Finish in the top three at Comet Chase'],
  'platz-rennen': ['Pole position', 'Finish in the top three at Turbo 3000'],
  'platz-hockey': ['Clean sweep', 'Finish in the top three at Air Hockey'],
  'platz-ping': ['All round', 'Finish in the top three at Ping'],
  kater: ['Nine lives', 'Stroke Triple the cat nine times'],
  'abend-strom': ['Candlelight', 'Help out in a power cut at the pub'],
  'abend-geburtstag': ['Three cheers', 'Join in a birthday do at the pub'],
  'abend-fernsehen': ['As it happens', 'Cheer at the telly with Charlie'],
  quiz: ['Clever clogs', 'Get three quiz questions right'],
  scheibe: ['Hot air', 'Doodle on the windowpane three times'],
  anker: ['Safe harbour', 'Hidden somewhere in the harbour pub'],
  moewe: ['Cheeky gull', 'Hidden somewhere in the harbour pub']
};

const entryOf = (id: string): Entry => {
  const source = coasterById(id)?.source;
  if (source?.kind !== 'gast') return list[id] ?? [id, ''];
  const { name } = cardOpponent(source.who);
  return [name, `Win a match against ${name}`];
};

export const coasterEn: Text<typeof coasterDe> = {
  title: 'Beer mats',
  list,
  nameOf: (id: string): string => entryOf(id)[0],
  textOf: (id: string): string => entryOf(id)[1],
  rows: { stammtisch: 'Regulars', kneipe: 'Pub', halle: 'Town Hall', spielhalle: 'Arcade', wurfkunst: 'Throwing', geraete: 'Leaderboards', abende: 'Special nights' } as Record<string, string>,
  source: { versteckt: 'Hidden', gast: 'From a guest', lohn: 'Reward' },
  found: 'Beer mat found',
  fresh: (names: readonly string[]): string => `${names.length === 1 ? 'New beer mat' : 'New beer mats'}: ${names.join(', ')}`,
  since: (day: string) => `Collected ${day.split('-').reverse().join('/')}`,
  row: 'Row complete',
  prize: (name: string) => `Reward for the full row: ${name}`,
  paid: 'Reward collected',
  take: 'Pocket it',
  open: 'Still missing',
  prizes: { 'deko:aquarium': 'A fish tank for the pub', 'deko:discokugel': 'A glitter ball for the arcade', 'set:federleicht': '‘Featherweight’ dart set', 'set:bergkristall': '‘Rock Crystal’ dart set' } as Record<string, string>
};
