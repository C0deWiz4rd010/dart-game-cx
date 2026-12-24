import { CHALLENGE_FORMAT, PRACTICE_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import type { MatchFormat } from '../../game/flow/modeEngine';
import { h, tile } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { createFrame, type FramedScreen } from './frame';

const ENTRIES: [keyof typeof de.modes, MatchFormat][] = [
  ['training', PRACTICE_FORMAT],
  ['challenge', CHALLENGE_FORMAT]
];

export const createModes = (router: Router, app: AppPort): FramedScreen =>
  createFrame(
    router,
    'modes',
    de.home.modes,
    () => [
      h(
        'div',
        { class: 'stack' },
        ...ENTRIES.map(([id, format]) => tile(de.modes[id].name, de.modes[id].text, () => app.play({ format, seats: [humanSeat(app.save.owner.name, 'owner')] })))
      )
    ],
    { onEnter: () => app.preview(null) }
  );
