import { button, chips, h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { tutorialDe } from '../texts/tutorial.de';
import { createFrame, type FramedScreen } from './frame';

export const createHelp = (router: Router, app: AppPort): FramedScreen => {
  const t = de.tutorial;
  const { hands } = de.settings;
  return createFrame(router, 'help', t.title, () => [
    h(
      'div',
      { class: 'stack' },
      button(tutorialDe.start, () => app.learn(), 'primary'),
      chips('hand', de.settings.handedness, [['right', hands.right], ['left', hands.left]] as const, app.save[app.turn].handedness, (hand) => {
        const who = app.turn;
        app.change((save) => void (save[who].handedness = hand));
      }),
      ...t.steps.map(([head, text]) => h('div', { class: 'step' }, h('strong', {}, head), h('span', {}, text)))
    )
  ]);
};
