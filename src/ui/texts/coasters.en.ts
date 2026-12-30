import type { Text } from '../../i18n/lang';
import type { coasterDe } from './coasters.de';
import { coasterById } from '../../game/album/coasters';
import { cardOpponent } from '../../game/album/rivals';

type Entry = readonly [name: string, text: string];

/** Name und wie man ihn bekommt. */
const list: Record<string, Entry> = {
  theke: ['Zur letzten Runde', 'Liegt irgendwo in der Kneipe'],
  koffer: ['Nadelöhr', 'Liegt irgendwo in der Kneipe'],
  musikbox: ['Platte 7B', 'Liegt irgendwo in der Kneipe'],
  spiegel: ['Spieglein', 'Liegt irgendwo in der Kneipe'],
  fass: ['Fassbrause', 'Liegt irgendwo in der Kneipe'],
  erstesBier: ['Prost!', 'Gewinne fünf Legs'],
  tagwerk: ['Tagwerk', 'Spiele 25-mal X01'],
  treffpunkt: ['Treffpunkt', 'Gewinne 25 Legs'],
  buehne: ['Rampenlicht', 'Liegt irgendwo in der Stadthalle'],
  pult: ['Ruhe bitte', 'Liegt irgendwo in der Stadthalle'],
  tribuene: ['Reihe drei', 'Liegt irgendwo in der Stadthalle'],
  vorhang: ['Vorhang auf', 'Liegt irgendwo in der Stadthalle'],
  ausgang: ['Notausgang', 'Liegt irgendwo in der Stadthalle'],
  eintritt: ['Eintrittskarte', 'Tritt bei der Stadtmeisterschaft an'],
  finale: ['Finale!', 'Gewinne die Stadtmeisterschaft'],
  doppelsieg: ['Noch einmal!', 'Gewinne sie ein zweites Mal'],
  flipper: ['Tilt', 'Liegt irgendwo in der Spielhalle'],
  greifer: ['Fast gehabt', 'Liegt irgendwo in der Spielhalle'],
  rennsitz: ['Kurve links', 'Liegt irgendwo in der Spielhalle'],
  wechsler: ['Kleingeld', 'Liegt irgendwo in der Spielhalle'],
  hockey: ['Luftkissen', 'Liegt irgendwo in der Spielhalle'],
  zehner: ['Immer mehr', 'Spiele dreimal Count-Up'],
  bombenstimmung: ['Bombenstimmung', 'Spiele dreimal Bombe'],
  glueckspilz: ['Glückspilz', 'Spiele dreimal Glücksfeld'],
  sechzig: ['Sechzig', 'Wirf 60 Punkte in einer X01-Aufnahme'],
  hundertvierzig: ['Einhundertvierzig', 'Wirf 140 Punkte in einer X01-Aufnahme'],
  ersterCheck: ['Ausgemacht', 'Checke einmal aus'],
  fuenfzigChecks: ['Feierabend', 'Checke 50-mal aus'],
  fuenfhundert: ['Halbes Tausend', 'Wirf 500 Darts'],
  fuenftausend: ['Hornhaut', 'Wirf 5.000 Darts'],
  klang: ['Pling', 'Zehn Darts prallen ab'],
  fuenf180: ['Fünfmal alles', 'Wirf fünfmal die 180 in X01-Spielen'],
  'platz-weltraum': ['Erstkontakt', 'Komm bei Weltraum unter die ersten drei'],
  'platz-keksklau': ['Krümelmeister', 'Komm bei Keksklau unter die ersten drei'],
  'platz-faust': ['Gong!', 'Komm bei Faustkönig unter die ersten drei'],
  'platz-block': ['Lückenlos', 'Komm bei Blocksturz unter die ersten drei'],
  'platz-flipper': ['Extraball', 'Komm bei Kometenjagd unter die ersten drei'],
  'platz-rennen': ['Pole-Position', 'Komm bei Turbo 3000 unter die ersten drei'],
  'platz-hockey': ['Abgeräumt', 'Komm bei Luftnummer unter die ersten drei'],
  'platz-ping': ['Rundum', 'Komm bei Ping unter die ersten drei'],
  kater: ['Neun Leben', 'Streichle Kater Triple neunmal'],
  'abend-strom': ['Kerzenschein', 'Hilf bei einem Stromausfall in der Kneipe'],
  'abend-geburtstag': ['Dreimal hoch', 'Feiere in der Kneipe einen Geburtstag mit'],
  'abend-fernsehen': ['Live dabei', 'Fiebere vor Kalles Fernseher mit'],
  quiz: ['Besserwisser', 'Beantworte drei Quizfragen richtig'],
  scheibe: ['Heiße Luft', 'Male dreimal etwas an die Fensterscheibe'],
  anker: ['Ankerplatz', 'Liegt irgendwo in der Hafenkneipe'],
  moewe: ['Freche Möwe', 'Liegt irgendwo in der Hafenkneipe']
};

const entryOf = (id: string): Entry => {
  const source = coasterById(id)?.source;
  if (source?.kind !== 'gast') return list[id] ?? [id, ''];
  const { name } = cardOpponent(source.who);
  return [name, `Gewinne ein Match gegen ${name}`];
};

export const coasterEn: Text<typeof coasterDe> = {
  title: 'Bierdeckel',
  list,
  nameOf: (id: string): string => entryOf(id)[0],
  textOf: (id: string): string => entryOf(id)[1],
  rows: { stammtisch: 'Stammtisch', kneipe: 'Kneipe', halle: 'Stadthalle', spielhalle: 'Spielhalle', wurfkunst: 'Wurfkunst', geraete: 'Bestenlisten', abende: 'Besondere Abende' } as Record<string, string>,
  source: { versteckt: 'Versteckt', gast: 'Von einem Gast', lohn: 'Lohn' },
  found: 'Bierdeckel gefunden',
  fresh: (names: readonly string[]): string => `${names.length === 1 ? 'Neuer Bierdeckel' : 'Neue Bierdeckel'}: ${names.join(', ')}`,
  since: (day: string) => `Gesammelt am ${day.split('-').reverse().join('.')}`,
  row: 'Reihe voll',
  prize: (name: string) => `Lohn für die volle Reihe: ${name}`,
  paid: 'Lohn schon abgeholt',
  take: 'Einstecken',
  open: 'Fehlt noch',
  prizes: { 'deko:aquarium': 'Aquarium für die Kneipe', 'deko:discokugel': 'Discokugel für die Spielhalle', 'set:federleicht': 'Dart-Set „Federleicht“', 'set:bergkristall': 'Dart-Set „Bergkristall“' } as Record<string, string>
};
