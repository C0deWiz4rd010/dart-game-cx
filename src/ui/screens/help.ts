import { siteOpen } from '../../game/career/venues';
import { button, chips, h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { guideDe } from '../texts/guide.de';
import { tutorialDe } from '../texts/tutorial.de';
import { createFrame, type FramedScreen } from './frame';
import { boardGuide, currentGuide, guide, MODE_ORDER, modeName, nerveGuide, starGuide, swellGuide, tentGuide } from './guide';

/** Im Match steht oben, was man für dieses Spiel wissen muss. Alles andere bleibt zum Nachschlagen darunter. */
export const createHelp = (router: Router, app: AppPort): FramedScreen => {
  const t = de.tutorial;
  const { hands } = de.settings;
  return createFrame(router, 'help', de.nav.help, () => {
    const format = app.playing();
    const list = ({ title, steps }: { title: string; steps: readonly (readonly [string, string])[] }, open: boolean): HTMLElement =>
      h('details', { class: 'guide', open }, h('summary', {}, h('strong', {}, title)), h('div', { class: 'guide__body' }, h('dl', {}, ...steps.flatMap(([head, text]) => [h('dt', {}, head), h('dd', {}, text)]))));
    return [
      h(
        'div',
        { class: 'stack' },
        format && currentGuide(format),
        !format && button(tutorialDe.start, () => app.learn(), 'primary'),
        starGuide(app.save),
        nerveGuide(),
        siteOpen(app.save.career, 'hafen') && swellGuide(),
        siteOpen(app.save.career, 'zelt') && tentGuide(),
        boardGuide(),
        chips('hand', de.settings.handedness, [['right', hands.right], ['left', hands.left]] as const, app.save[app.turn].handedness, (hand) => {
          const who = app.turn;
          app.change((save) => void (save[who].handedness = hand));
        }),
        list(t, !format),
        list(guideDe.world, false),
        h('h2', {}, guideDe.all),
        ...MODE_ORDER.map((mode) => guide(mode, false, modeName(mode))),
        format && button(tutorialDe.start, () => app.learn())
      )
    ];
  });
};
