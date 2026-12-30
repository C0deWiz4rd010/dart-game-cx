import type { Text } from '../../i18n/lang';
import type { styleDe } from './style.de';
import type { StyleId } from '../../game/rpg/style';

/** Texte der vier Spielstile. */
export const styleEn: Text<typeof styleDe> = {
  title: 'Dein Spielstil',
  none: 'Noch keiner',
  locked: (level: number) => `Ab Stufe ${level} zeigt dir Lotte vier Spielstile. Jeder hat einen Kniff, den du selbst zündest.`,
  ask: 'Such dir aus, was zu dir passt. Wechseln kannst du jederzeit, nur nicht mitten im Match.',
  hint: 'Der Knopf neben der Scheibe füllt sich beim Spielen. Ist er voll, tipp ihn an oder drück Q, dann gilt der Kniff für den nächsten Dart. Du kannst ihn auch fürs Doppel sparen. Bei „Gleiche Bedingungen“ und in Übungen gibt es keinen.',
  open: (level: number) => `Stufe ${level}: Bei Lotte im Training kannst du dir jetzt einen Spielstil aussuchen!`,
  key: 'Taste Q',
  list: {
    ruhepol: { name: 'Ruhepol', trick: 'Ruhige Hand', text: 'Ein Dart, bei dem die Hand nur halb so stark schwankt.', charge: 'Lädt, wenn du die Hand ruhig hältst.' },
    showman: { name: 'Showman', trick: 'Ansage', text: 'Du sagst Triple, Doppel oder Bull an und wirfst genauer. Triffst du, ist der Kniff sofort wieder voll.', charge: 'Lädt mit jedem Triple, Doppel und Bull.' },
    kracher: { name: 'Kracher', trick: 'Vollgas', text: 'Ein schneller Pfeil mit doppelt so viel Zeit zum Loslassen. Dafür streut er etwas mehr.', charge: 'Lädt, wenn du im richtigen Moment loslässt.' },
    rechner: { name: 'Rechner', trick: 'Plan B', text: 'Ein deutlich genauerer Dart auf das Feld, das oben vorgeschlagen wird. Steht dort nichts, gilt er überall.', charge: 'Lädt, wenn du genau das Feld triffst, auf das du zielst.' }
  } as Record<StyleId, { name: string; trick: string; text: string; charge: string }>,
  /** Auf „Ruhig“ zählt kein Zeitfenster. */
  calmKracher: 'Ein schneller Pfeil, die Hand schwankt dabei nur halb so stark. Dafür streut er etwas mehr.',
  calmCharge: 'Lädt bei deiner Wurfhilfe mit jedem Dart.',
  button: {
    loading: (trick: string, percent: number) => `${trick}, ${percent} Prozent geladen`,
    ready: (trick: string) => `${trick} zünden`,
    armed: (trick: string) => `${trick} zurücknehmen`
  },
  /** Steht über der Scheibe, solange der Kniff scharf ist. */
  armed: (trick: string, field: string) => `${trick}: ${field}`,
  bold: 'Triple, Doppel oder Bull',
  only: (field: string) => `nur auf ${field}`,
  hit: (trick: string) => `${trick} sitzt!`
} as const;
