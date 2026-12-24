import { button, h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { createFrame, type FramedScreen } from './frame';

export const createHelp = (router: Router, app: AppPort): FramedScreen => {
  const t = de.tutorial;
  return {
    ...createFrame(router, 'help', t.title, () => [
      h('div', { class: 'stack' }, ...t.steps.map(([head, text]) => h('div', { class: 'step' }, h('strong', {}, head), h('span', {}, text))), button(t.done, () => router.back(), 'primary'))
    ]),
    leave: () => {
      if (app.save.tutorialVersion < 2) app.change((save) => void (save.tutorialVersion = 2));
    }
  };
};
