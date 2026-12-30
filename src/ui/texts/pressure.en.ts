import type { Text } from '../../i18n/lang';
import type { pressureDe } from './pressure.de';
import type { Why } from '../../game/flow/pressure';

/** Texte zum Druck im Match. */
export const pressureEn: Text<typeof pressureDe> = {
  option: 'Nervosität in wichtigen Matches',
  breathe: 'Durchatmen',
  hold: 'halten',
  iced: 'Eiskalt! Nerven +1',
  tip: 'Dein Herz klopft, die Hand wird unruhig. Halt den Knopf gedrückt und atme durch.',
  rising: 'Dein Puls steigt',
  /** `other` fehlt, wenn mehr als zwei spielen. */
  why: {
    stage: () => 'Großes Publikum',
    semi: () => 'Halbfinale',
    final: () => 'Finale',
    ball: () => 'Matchdart',
    danger: (other) => (other ? `${other} steht kurz vor dem Sieg` : 'Gleich kann es vorbei sein'),
    big: (other) => (other ? `Starke Aufnahme von ${other}` : 'Starke Aufnahme'),
    max: (other) => (other ? `180 von ${other}` : '180'),
    finish: (other) => (other ? `Hohes Finish von ${other}` : 'Hohes Finish'),
    bust: () => 'Überworfen',
    missed: () => 'Doppel verpasst',
    jeer: () => 'Das Zelt pfeift'
  } satisfies Record<Why, (other: string | null) => string> as Record<Why, (other: string | null) => string>,
  nerves: {
    label: 'Nerven',
    of: (level: number, most: number) => `${level} von ${most}`,
    levels: ['Zittert schnell', 'Wird leicht nervös', 'Hält einiges aus', 'Nervenstark', 'Eiskalt'],
    special: { mia: 'Blüht unter Druck auf', bruno: 'Zittert vor dem Doppel', rex: 'Wütend wirft er besser' } as Record<string, string>
  },
  help: {
    title: 'Nerven behalten',
    text: 'Je mehr auf dem Spiel steht, desto nervöser wirst du: in der Stadthalle, im Finale, beim Matchdart oder nach einer 180 des Gegners. Dann schwankt die Hand stärker und das grüne Fenster wird etwas schmaler. Starke Aufnahmen beruhigen dich und treffen den Gegner.',
    breathe: 'Halte „Durchatmen“ neben der Scheibe gedrückt, am Rechner die Taste E. Das geht einmal je Aufnahme.',
    corner: 'Wer in der Geschichte in deiner Ecke steht, kann dich in Karrierematches einmal beruhigen: Tipp auf das Gesicht neben „Durchatmen“, am Rechner die Taste R.',
    tough: 'Am meisten hilft die Fertigkeit Nerven, dazu Ruhe und Erfahrung. Wer unter Druck ausmacht, stärkt seine Nerven von selbst.',
    fair: 'Beim Üben gibt es keinen Druck, mit den Wurfhilfen „Locker“ und „Ruhig“ nur halb so viel. In den Optionen kannst du ihn ganz abschalten.'
  }
} as const;
