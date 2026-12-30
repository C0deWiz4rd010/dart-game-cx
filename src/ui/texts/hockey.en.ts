import type { Text } from '../../i18n/lang';
import type { hockeyDe } from './hockey.de';
import type { HockeyFoe } from '../../game/arcade/hockey';

/** Alles, was am Lufthockeytisch zu lesen ist. */
export const hockeyEn: Text<typeof hockeyDe> = {
  attract: ['LUFTNUMMER', 'WER ZUERST 7 HAT', 'AUCH ZU ZWEIT!', 'BANDE ZÄHLT!'],
  foes: {
    heinz: 'Spielt gemütlich und nickt gern mal ein.',
    kalle: 'Steht vor seinem Tor wie vor seinem Tresen.',
    bruno: 'Haut drauf, dass der Tisch wackelt.',
    mia: 'Immer vorn, immer schnell.',
    rex: 'Wird wütend, wenn du führst. Und dann besser.',
    selma: 'Rechnet jede Bande aus.',
    lotte: 'Der Tisch gehört ihr. Der Titel auch.',
    duo: 'Zwei Leute, ein Gerät: Jede Person nimmt eine Hälfte.'
  } satisfies Record<HockeyFoe, string>,
  duo: 'Zu zweit',
  against: 'Gegen wen?',
  before: 'Vorige Person',
  after: 'Nächste Person',
  locked: (next: string, now: string) => `${next} spielt erst, wenn du ${now} schlägst.`,
  all: 'Du hast hier alle geschlagen.',
  colours: ['Grün', 'Rot'] as const,
  goal: 'TOR!',
  ownGoal: 'EIGENTOR!',
  lost: 'GEGENTOR',
  save: 'PARADE!',
  post: 'PFOSTEN!',
  double: 'DOPPELPUCK!',
  doubleSub: 'ZWEI AUF EINMAL',
  hold: '7 SEKUNDEN!',
  holdSub: 'PUCK WECHSELT',
  matchPoint: 'MATCHPUCK',
  won: 'GEWONNEN!',
  beaten: 'VERLOREN',
  duoWon: (colour: string) => `${colour} gewinnt!`,
  verdict: (name: string) => `${name} geschlagen!`,
  lostTo: (name: string) => `${name} gewinnt`,
  result: (mine: number, theirs: number) => `${mine} : ${theirs}`,
  next: (name: string) => `Jetzt will ${name} gegen dich spielen.`
};
