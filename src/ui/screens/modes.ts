import { RIVALS } from '../../game/ai/roster';
import { CHALLENGE_FORMAT, CLOCK_FORMAT, CRICKET_FORMAT, FINISH_FORMAT, PRACTICE_FORMAT } from '../../game/flow/matchSetup';
import type { MatchFormat } from '../../game/flow/modeEngine';
import { button, centreChecked, chips, h } from '../dom';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { createFrame, type FramedScreen } from './frame';
import { opponentPicker } from './opponents';
import { seatsOf, type SetupChoice } from './setup';

type Entry = keyof typeof de.modes.list;

const FORMATS: Record<Entry, MatchFormat> = {
  cricket: CRICKET_FORMAT, clock: CLOCK_FORMAT, finish: FINISH_FORMAT, challenge: CHALLENGE_FORMAT, practice: PRACTICE_FORMAT
};
const PICTURES: Record<Entry, PictureId> = { cricket: 'kreide', clock: 'uhr', finish: 'ziel', challenge: 'blitz', practice: 'scheibe' };
/** Cricket braucht jemanden, der Zahlen offen lässt. Die übrigen Modi sind für einen allein. */
const AGAINST: Partial<Record<Entry, { solo: boolean }>> = { cricket: { solo: false }, clock: { solo: true } };

export const createModes = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  let mode: Entry = 'cricket';
  const t = de.modes;
  /** Mit wem es losgeht, ohne die Auswahl für X01 zu verändern. */
  const opponent = (): string => {
    const against = AGAINST[mode];
    if (!against) return 'solo';
    return choice.opponent === 'solo' && !against.solo ? 'kalle' : choice.opponent;
  };
  const stage = (): void => app.preview(RIVALS.some(({ id }) => id === opponent()) ? opponent() : null);
  return createFrame(
    router,
    'modes',
    t.title,
    () => {
      const box = h('div', { class: 'stack' });
      const fill = (): void => {
        const against = AGAINST[mode];
        const rival = RIVALS.some(({ id }) => id === opponent());
        const pick = (id: string): void => {
          choice.opponent = id;
          fill();
          stage();
          box.querySelector<HTMLInputElement>('.rivals input:checked')?.focus({ preventScroll: true });
        };
        box.replaceChildren(
          ...(against ? [opponentPicker(opponent(), pick, against.solo)] : []),
          ...(rival ? [chips('strength', de.setup.strength, Object.entries(de.setup.strengths), String(choice.strength), (value) => void (choice.strength = Number(value)))] : [])
        );
        centreChecked(box.querySelector<HTMLElement>('.rivals'));
      };
      const cards = h(
        'fieldset',
        { class: 'modes' },
        h('legend', { class: 'sr-only' }, t.pick),
        ...(Object.keys(FORMATS) as Entry[]).map((id) =>
          h(
            'label',
            { class: 'modes__item' },
            h('input', {
              type: 'radio', name: 'mode', value: id, checked: id === mode,
              onchange: () => {
                mode = id;
                fill();
                stage();
              }
            }),
            h('span', { class: 'modes__card' }, picture(PICTURES[id]), h('strong', {}, t.list[id].name), h('span', {}, t.list[id].text))
          )
        )
      );
      fill();
      const names = { owner: app.save.owner.name, guest: app.save.guest.name };
      const play = button(t.play, () => app.play({ format: FORMATS[mode], seats: seatsOf({ opponent: opponent(), strength: choice.strength }, names) }), 'primary');
      play.classList.add('sticky');
      return [cards, box, play];
    },
    { onEnter: stage }
  );
};
