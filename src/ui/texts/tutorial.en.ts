import type { Text } from '../../i18n/lang';
import type { tutorialDe } from './tutorial.de';
import type { Lesson } from '../../game/flow/tutorial';
import type { InputKind } from '../../game/throw/timing';

type ByInput = Record<InputKind, string>;
const same = (text: string): ByInput => ({ touch: text, mouse: text, key: text });

export const tutorialEn: Text<typeof tutorialDe> = {
  tile: 'How to throw',
  tileText: 'Five short lessons with real throws',
  start: 'Have a go',
  skip: 'Skip',
  progress: (n: number, of: number) => `Lesson ${n} of ${of}`,
  titles: { aim: 'Aiming', throw: 'Throwing', timing: 'Timing', field: 'Hit the 20', finish: 'The double' } as Record<Lesson, string>,
  texts: {
    aim: {
      touch: 'Drag your finger anywhere on the picture until the crosshair sits on the glowing target.',
      mouse: 'Point your mouse at the glowing target.',
      key: 'Use the arrow keys to get the crosshair onto the glowing target. Hold Shift for finer moves.'
    },
    throw: {
      touch: 'Put your finger down and let it rest. You draw back. Lift it off and the dart flies.',
      mouse: 'Hold the mouse button down. You draw back. Let go and the dart flies.',
      key: 'Hold down the space bar. You draw back. Let go and the dart flies.'
    },
    timing: same('Throw when the ring touches the crosshair and lights up. Too early and the dart flies high, too late and it drops low.'),
    field: same('Now with a target: anywhere in the 20 counts, the skinny treble and double too.'),
    finish: same('You need 32. Often the last dart has to be a double: the thin ring right on the outside, here by the 16. You’ve got three darts.')
  } as Record<Lesson, ByInput>,
  /** Für „Tippen statt Halten“. */
  pressThrow: {
    touch: 'Tap once and you draw back. Tap again and the dart flies.',
    mouse: 'Click once and you draw back. Click again and the dart flies.',
    key: 'Press the space bar and you draw back. Press it again and the dart flies.'
  } as ByInput,
  done: 'You’ve got it!',
  hit: 'Double hit. That’s exactly how a game ends.',
  missed: 'Doubles are tricky, they come with practice.',
  first: 'Play Harry',
  home: 'Done'
};
