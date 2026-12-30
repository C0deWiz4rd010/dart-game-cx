import type { Text } from '../../i18n/lang';
import type { rumoursDe } from './rumours.de';
import type { Talk } from '../../game/bar/Chatter';

type Lines = Talk['lines'];

/** Was man über das letzte Match tuschelt. `{r}` ist der Gegner, `{n}` die stärkste Aufnahme. */
const about: Record<'cup' | 'crown' | 'big' | 'won' | 'lost' | 'row', readonly Lines[]> = {
  crown: [
    [[0, 'Here comes the crown through the door.'], [1, 'Behave. Their Majesty’s thirsty.']],
    [[0, 'Crown champion. From our pub!'], [1, 'I’ll tell folk I saw it coming.'], [0, 'You didn’t.']]
  ],
  cup: [
    [[0, 'Our town’s got a new champion.'], [1, 'Stood right there, acting all normal.']],
    [[0, 'Did you see the final?'], [1, 'Through my fingers. Nerves were shot.']]
  ],
  big: [
    [[0, 'That {n} earlier! See it?'], [1, 'Heard it. Three thuds, then silence.']],
    [[0, '{n} with three darts.'], [1, 'Takes me a whole evening, that.']]
  ],
  won: [
    [[0, '{r} lost.'], [1, 'Shh. The reason’s stood over there.']],
    [[0, 'Who beat {r}, then?'], [1, 'Look over there. Casual, like.'], [0, 'That wasn’t casual.']],
    [[0, 'That throw’s getting proper good.'], [1, 'Not so loud, the price’ll go up.']]
  ],
  lost: [
    [[0, 'Didn’t quite manage it against {r}.'], [1, 'Them darts just need a bit of time.']],
    [[0, 'Close one, earlier.'], [1, 'Next time it’ll go in. Bet you?']],
    [[0, 'Shall I say summat cheering?'], [1, 'Just put a pint down. Always works.']]
  ],
  row: [
    [[0, '{v} wins now against {r}. Spooky.'], [1, 'I’m sticking to dominoes tonight.']]
  ]
};

/** Bei einem Titel stoßen alle an, die ein Glas haben. */
const cheers: Lines = [[0, 'To our champion!'], [1, 'Glasses up!']];

export const rumoursEn: Text<typeof rumoursDe> = { about, cheers };
