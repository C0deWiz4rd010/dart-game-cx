import type { Text } from '../../i18n/lang';
import type { tutorialDe } from './tutorial.de';
import type { Lesson } from '../../game/flow/tutorial';
import type { InputKind } from '../../game/throw/timing';

type ByInput = Record<InputKind, string>;
const same = (text: string): ByInput => ({ touch: text, mouse: text, key: text });

export const tutorialEn: Text<typeof tutorialDe> = {
  tile: 'So wirfst du',
  tileText: 'Fünf kurze Lektionen mit echten Würfen',
  start: 'Ausprobieren',
  skip: 'Überspringen',
  progress: (n: number, of: number) => `Lektion ${n} von ${of}`,
  titles: { aim: 'Zielen', throw: 'Werfen', timing: 'Das Timing', field: 'Triff die 20', finish: 'Das Doppel' } as Record<Lesson, string>,
  texts: {
    aim: {
      touch: 'Zieh mit dem Finger irgendwo über das Bild, bis das Fadenkreuz auf dem leuchtenden Feld steht.',
      mouse: 'Zeig mit der Maus auf das leuchtende Feld.',
      key: 'Bring das Fadenkreuz mit den Pfeiltasten auf das leuchtende Feld. Mit der Umschalttaste geht es feiner.'
    },
    throw: {
      touch: 'Leg den Finger auf und lass ihn ruhen. Du holst aus. Heb ihn ab, dann fliegt der Dart.',
      mouse: 'Halte die Maustaste gedrückt. Du holst aus. Lass los, dann fliegt der Dart.',
      key: 'Halte die Leertaste gedrückt. Du holst aus. Lass los, dann fliegt der Dart.'
    },
    timing: same('Wirf, wenn der Ring das Fadenkreuz berührt und aufleuchtet. Zu früh fliegt der Dart zu hoch, zu spät zu tief.'),
    field: same('Jetzt mit Ziel: Jedes Feld der 20 zählt, auch das schmale Triple und das Doppel.'),
    finish: same('Dir fehlen noch 32. Oft muss der letzte Dart in ein Doppel: der schmale Ring ganz außen, hier bei der 16. Du hast drei Darts.')
  } as Record<Lesson, ByInput>,
  /** Für „Tippen statt Halten“. */
  pressThrow: {
    touch: 'Tippe einmal, dann holst du aus. Tippe noch einmal, dann fliegt der Dart.',
    mouse: 'Klick einmal, dann holst du aus. Klick noch einmal, dann fliegt der Dart.',
    key: 'Drück die Leertaste, dann holst du aus. Drück sie noch einmal, dann fliegt der Dart.'
  } as ByInput,
  done: 'Du kannst es!',
  hit: 'Doppel getroffen. Genau so endet ein Spiel.',
  missed: 'Doppel sind schwer, das kommt mit der Übung.',
  first: 'Gegen Heinz spielen',
  home: 'Fertig'
};
