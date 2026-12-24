import { RIVALS } from '../../game/ai/roster';
import { button, h, tile } from '../dom';
import { matchTitle } from '../hud/matchView';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { createFrame, type FramedScreen } from './frame';
import { requestOf, type SetupChoice } from './setup';

export const createHome = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  const t = de.home;
  const rival = () => RIVALS.find(({ id }) => id === choice.opponent) ?? RIVALS[2];
  return createFrame(
    router,
    'home',
    t.title,
    (refresh) => {
      const open = app.openMatch();
      const quick = { ...choice, opponent: rival().id };
      const names = { owner: app.save.owner.name, guest: app.save.guest.name };
      const go = (id: Parameters<Router['go']>[0]) => () => router.go(id);
      return [
        h(
          'div',
          { class: 'stack' },
          ...(open
            ? [
                h(
                  'div',
                  { class: 'split' },
                  tile(t.resume, matchTitle(open), () => app.resume(), { class: 'tile tile--primary' }),
                  button(t.discard, () => {
                    app.discard();
                    refresh();
                  }, 'ghost')
                )
              ]
            : []),
          tile(t.quick(rival().name), t.quickText(choice.start, de.hud.out[choice.out]), () => app.play(requestOf(quick, names)), { class: open ? 'tile' : 'tile tile--primary' }),
          h(
            'div',
            { class: 'tiles' },
            tile(t.opponents, t.opponentsText, go('opponents')),
            tile(t.modes, t.modesText, go('modes')),
            tile(t.duo, t.duoText, () => {
              choice.opponent = 'guest';
              router.go('opponents');
            }),
            tile(t.workshop, t.workshopText, go('workshop'))
          ),
          h('nav', { class: 'row', 'aria-label': t.more }, button(de.nav.settings, go('settings'), 'ghost'), button(de.nav.help, go('help'), 'ghost'))
        )
      ];
    },
    { root: true, onEnter: () => app.preview(rival().id) }
  );
};
