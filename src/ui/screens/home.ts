import { RIVALS } from '../../game/ai/roster';
import { isCupId, matchById } from '../../game/career/career';
import type { MatchState } from '../../game/flow/matchFlow';
import { openDialog } from '../a11y/dialog';
import { button, h, tile } from '../dom';
import { matchTitle } from '../hud/matchView';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { avatarDe } from '../texts/avatar.de';
import { careerDe } from '../texts/career.de';
import { tutorialDe } from '../texts/tutorial.de';
import { createFrame, type FramedScreen } from './frame';
import { requestOf, type SetupChoice } from './setup';
import { dailyCard } from './stats';

export const createHome = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  const t = de.home;
  const rival = () => RIVALS.find(({ id }) => id === choice.opponent) ?? RIVALS[2];
  const discard = async ({ matchId }: MatchState): Promise<boolean> => {
    const { title, text, confirm, cancel } = careerDe.cup.discard;
    const sure = !isCupId(matchId) || (await openDialog({
      title,
      text,
      actions: [{ label: cancel, value: false }, { label: confirm, value: true, kind: 'danger' }],
      cancelValue: false
    }));
    if (sure) app.discard(matchId);
    return sure;
  };
  return createFrame(
    router,
    'home',
    t.title,
    (refresh) => {
      const open = app.openMatches();
      const { career, wallet } = app.save;
      const waiting = (state: MatchState, first: boolean): HTMLElement => {
        const match = matchById(career, state.matchId);
        const against = match && (match.kind === 'cup' ? careerDe.cup.against(match.opponent.name) : careerDe.against(match.opponent.name));
        return h(
          'div',
          { class: 'split' },
          tile(t.resume, against ? `${against} · ${matchTitle(state)}` : matchTitle(state), () => app.resume(state.matchId), { class: first ? 'tile tile--primary' : 'tile' }),
          button(t.discard, () => void discard(state).then((done) => done && refresh()), 'ghost')
        );
      };
      const quick = { ...choice, opponent: rival().id };
      // Wer schon spielt, braucht die Einladung nicht mehr.
      const fresh = app.save.tutorialVersion < 2 && app.save.stats.darts < 60 && open.length === 0;
      const names = { owner: app.save.owner.name, guest: app.save.guest.name };
      const go = (id: Parameters<Router['go']>[0]) => () => router.go(id);
      return [
        h(
          'div',
          { class: 'stack' },
          app.update && tile(t.update, t.updateText, app.update),
          ...open.map((state, i) => waiting(state, i === 0)),
          fresh && tile(tutorialDe.tile, tutorialDe.tileText, () => app.learn(), { class: 'tile tile--primary' }),
          tile(t.quick(rival().name), t.quickText(choice.start, de.hud.out[choice.out]), () => app.play(requestOf(quick, names)), { class: open.length > 0 || fresh ? 'tile' : 'tile tile--primary' }),
          tile(careerDe.title, careerDe.tile(career.tier, wallet.coins), go('career')),
          h(
            'div',
            { class: 'tiles' },
            tile(t.opponents, t.opponentsText, go('opponents')),
            tile(t.modes, t.modesText, go('modes')),
            tile(t.duo, t.duoText, () => {
              choice.opponent = 'guest';
              router.go('opponents');
            }),
            tile(t.workshop, t.workshopText, go('workshop')),
            tile(avatarDe.title, avatarDe.tile, go('avatar')),
            tile(careerDe.stats.title, careerDe.stats.tile, go('stats'))
          ),
          dailyCard(app),
          h('nav', { class: 'row', 'aria-label': t.more }, button(de.nav.settings, go('settings'), 'ghost'), button(de.nav.help, go('help'), 'ghost'))
        )
      ];
    },
    { root: true, onEnter: () => app.preview(rival().id) }
  );
};
