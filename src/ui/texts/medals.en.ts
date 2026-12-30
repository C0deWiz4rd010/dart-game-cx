import type { Text } from '../../i18n/lang';
import type { medalDe } from './medals.de';
import type { MedalGroup, Metal } from '../../game/album/medals';

type Entry = readonly [name: string, text: string, title: string];

/** Name, Bedingung und der Titel, den ein Orden verleiht. */
const list: Record<string, Entry> = {
  hunderter: ['Dreistellig', 'Wirf 100 Punkte oder mehr in einer X01-Aufnahme', 'Hunderterhand'],
  erste180: ['Einhundert\u00ADachtzig!', 'Wirf dreimal Triple 20 in einer X01-Aufnahme', 'Triple-Tier'],
  zehn180: ['Zehnmal Maximum', 'Wirf zehnmal die 180 in X01-Spielen', 'Maximum-Maschine'],
  hohesFinish: ['Hohes Finish', 'Checke 100 oder mehr aus', 'Schlussstrich'],
  meisterfinish: ['Meisterfinish', 'Checke 150 oder mehr aus', 'Finish-Legende'],
  bullenauge: ['Bullenauge', 'Triff 100-mal das Bull, innen oder außen', 'Bullenbändiger'],
  doppelring: ['Doppelt gemoppelt', 'Triff 50 Doppel, auf die du gezielt hast', 'Doppelgänger'],
  tausendDarts: ['Warmer Arm', 'Wirf 1.000 Darts in X01-Spielen', 'Warmgeworfen'],
  zehntausend: ['Zehntausend', 'Wirf 10.000 Darts', 'Dauerfeuer'],
  erstesLeg: ['Erstes Leg', 'Gewinne ein Leg gegen einen Gegner', 'Frischling'],
  revanche: ['Doppelt hält besser', 'Schlag denselben Gegner zweimal', 'Plagegeist'],
  stammgast: ['Stammgast', 'Schlag alle Gegner in der Kneipe', 'Stammgast'],
  fuenfzigLegs: ['Dauerbrenner', 'Gewinne 50 Legs', 'Dauerbrenner'],
  vereinsmeister: ['Vereinsmeister', 'Schlag Bruno und Dr. Frost', 'Vereinslegende'],
  stadtmeister: ['Stadtmeister', 'Gewinne die Stadtmeisterschaft', 'Stolz der Stadt'],
  titelverteidiger: ['Titel verteidigt', 'Gewinne die Stadtmeisterschaft dreimal', 'Unentthront'],
  ersteMuenze: ['Münze drin', 'Gewinne ein Spiel, das es nur am Automaten gibt', 'Münzkind'],
  vielspieler: ['Von allem etwas', 'Gewinne sechs verschiedene Automatenspiele', 'Flipperkönigin'],
  steckerZiehen: ['Stecker gezogen', 'Schlag den DART-O-MAT in der Arcade-Liga', 'Kurzschluss'],
  systemabsturz: ['Systemabsturz', 'Schlag den DART-O-MAT auf der dritten Stufe', 'Maschinenschreck'],
  dreiSterne: ['Drei Sterne', 'Hol in einer Übung drei Sterne', 'Lottes Liebling'],
  fleiss: ['Fleißkärtchen', 'Steigere deine Fertigkeiten um zusammen 12 Stufen', 'Frühsport'],
  alleSterne: ['Sternenhimmel', 'Hol in allen sechs Übungen drei Sterne', 'Sternenfang'],
  meisterschliff: ['Meisterschliff', 'Bring ein Dart-Set auf Stufe 10', 'Scharfer Schliff'],
  ausgelernt: ['Ausgelernt', 'Bring alle sechs Fertigkeiten auf das Maximum', 'Alte Schule'],
  zwoelfSets: ['Volles Etui', 'Sammle zwölf Dart-Sets', 'Pfeilnarr'],
  bekannt: ['Stadtbekannt', 'Triff zehn Figuren an der Scheibe', 'Bunter Hund'],
  deckelreihe: ['Eine volle Reihe', 'Sammle eine Reihe Bierdeckel', 'Deckelmagnet'],
  goldrand: ['Goldrand', 'Gewinne eine Revanche auf Stufe III', 'Goldhand'],
  alleDeckel: ['Bierdeckelturm', 'Sammle alle sechs Reihen Bierdeckel', 'Turmbau'],
  alleSets: ['Das ganze Buch', 'Sammle alle Dart-Sets', 'Lebendes Lexikon'],
  alleGold: ['Nur Gold', 'Hol bei allen 14 Karten den goldenen Rand', 'Goldstandard'],
  pechvogel: ['Pechvogel', '50 Darts sind abgeprallt', 'Drahtseilakt'],
  hochgepokert: ['Hochgepokert', 'Du hast dich 50-mal überworfen', 'Wagemut'],
  sparfuchs: ['Sparfuchs', 'Du hattest 2.000 Münzen auf einmal', 'Sparfuchs'],
  treu: ['Treue Seele', 'Du hast 5.000 Darts mit demselben Set geworfen', 'Treue Seele'],
  stehauf: ['Stehauf', 'Du hast nach fünf Niederlagen doch noch gewonnen', 'Stehaufmännchen'],
  scheibenmeister: ['Scheibenmeister', 'Bring alle zwanzig Zahlen und das Bull auf Gold', 'Scheibenmeister'],
  eiskalt: ['Eiskalt', 'Mach zehnmal ein Leg unter großem Druck aus', 'Eiskalt'],
  kronenmeister: ['Kronenmeister', 'Gewinne die Kronenmeisterschaft im Kronenpalast', 'Kronenträger'],
  platzhirsch: ['Platzhirsch', 'Steh an drei Geräten der Spielhalle ganz oben', 'Highscore-Schreck'],
  plueschzoo: ['Plüschzoo', 'Sammle alle zwölf Plüschtiere', 'Kuscheltier'],
  dosenpfand: ['Dosenpfand', 'Zieh alle acht Sorten am Getränkeautomaten', 'Dosenfuchs'],
  nachteule: ['Nachteule', 'Gewinne alle vier Spiele an der NACHTSCHICHT', 'Nachteule'],
  pfeilretter: ['Retter des Pfeils', 'Erzähl die Geschichte im Kneipenbuch zu Ende', 'Pfeilretter']
};

/** Mehr verrät ein geheimer Orden vorher nicht. */
const hints: Record<string, string> = {
  pechvogel: 'Draht ist härter, als man denkt.',
  hochgepokert: 'Weniger wäre manchmal mehr gewesen.',
  sparfuchs: 'Wer nie etwas ausgibt …',
  treu: 'Es kann nur einen geben.',
  stehauf: 'Hinfallen gehört dazu.'
};

const nameOf = (id: string): string => list[id]?.[0] ?? id;

export const medalEn: Text<typeof medalDe> = {
  title: 'Orden',
  list,
  hints,
  nameOf,
  titleOf: (id: string): string => list[id]?.[2] ?? '',
  metals: { bronze: 'Bronze', silber: 'Silber', gold: 'Gold', platin: 'Platin' } as Record<Metal, string>,
  groups: { wurf: 'Wurfkunst', karriere: 'Karriere', automat: 'Automat', training: 'Training', sammeln: 'Sammeln', geheim: 'Geheim' } as Record<MedalGroup, string>,
  unlocked: (id: string): string => `Orden: ${nameOf(id)}`,
  summary: (ids: readonly string[]): string => `Orden: ${ids.map(nameOf).join(', ')}`,
  since: (day: string) => `Verliehen am ${day.split('-').reverse().join('.')}`,
  count: (n: number, all: number) => `${n} von ${all}`,
  progress: (have: number, goal: number) => `${Math.min(have, goal).toLocaleString('en-GB')} von ${goal.toLocaleString('en-GB')}`,
  secret: 'Geheimer Orden',
  grants: 'Titel',
  none: 'Noch kein Orden. Der erste kommt schneller, als du denkst.',
  all: 'Alle Orden im Album',
  caseText: (n: number, all: number) => `${n === 1 ? 'Einer hängt' : `${n} hängen`} schon in der Vitrine. Platz ist für ${all}.`,
  /** Plätze am Spielerbogen: Orden an der Brust und Titel neben dem Namen. */
  slots: { pins: 'Orden', title: 'Titel' },
  pinsHint: (most: number) => `Such dir bis zu ${most} aus, sie hängen an deiner Brust`,
  pinned: (n: number, most: number) => `${n} von ${most} hängen an deiner Brust`,
  noTitle: ['Ohne Titel', 'Im Match steht nur dein Name'],
  titleText: (name: string) => `Kommt vom Orden „${name}“ und steht im Match bei deinem Namen`,
  pin: 'Anstecken',
  unpin: 'Abnehmen',
  pinNote: (n: number, most: number) => `${n} von ${most} angesteckt. Sie hängen an deiner Brust und stehen im Match neben deinem Namen.`,
  wear: (title: string) => `Als „${title}“ antreten`,
  unwear: 'Titel ablegen',
  award: { medal: 'Orden verliehen', many: (n: number) => `${n} Orden auf einmal`, mixed: (n: number) => `${n} neue Stücke fürs Album`, manyText: 'Alles schön aufgeräumt im Album.', grants: (title: string) => `Neuer Titel: „${title}“`, next: 'Weiter', done: 'Danke!', skip: 'Alle überspringen' }
};
