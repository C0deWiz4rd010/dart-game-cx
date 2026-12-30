import type { Text } from '../../i18n/lang';
import type { namesDe } from './names.de';
/** Alle, gegen die man antreten kann. Ohne weitere Abhängigkeiten, denn auch die Spielregeln lesen hier. */
export const namesEn: Text<typeof namesDe> = {
  heinz: 'Harry',
  mia: 'Mia',
  kalle: 'Charlie',
  bruno: 'Barney',
  selma: 'Dr Frost',
  rex: 'Rex',
  paul: 'Paul',
  jule: 'Jules',
  uwe: 'Hugh',
  joerg: 'George',
  gerda: 'Gertie',
  ronny: 'Ronnie',
  willi: 'Old Wally',
  pia: 'Pip Sparks',
  enno: 'Enoch Tide',
  violetta: 'Violet Velvet',
  buchhalter: 'The Accountant',
  kron: 'Victor Crown',
  lotte: 'Lottie',
  dartomat: 'DART-O-MATIC',
  /** Ohne eigenen Namen, für die Plätze 1 bis 4. */
  seats: ['You', 'Guest', 'Guest 2', 'Guest 3']
} as const;
