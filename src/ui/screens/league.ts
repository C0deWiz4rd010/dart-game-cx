import { leagueWinCoins } from '../../game/career/career';
import { LEAGUE, LEAGUE_FINAL, isOpenStep, leagueStrength, leagueWins, nextStep, type LeagueStep } from '../../game/career/league';
import { rivalById } from '../../game/ai/roster';
import { billboard, lights } from './billboard';
import { button, h } from '../dom';
import { coinChip } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { arcadeModesText } from '../texts/arcadeModes';
import { leagueText as t } from '../texts/league';
import { face } from './face';
import { createFrame, type FramedScreen } from './frame';

export const stepName = ({ id, rivalId }: LeagueStep): string => t.names[id] ?? rivalById(rivalId).name;

/** Die Arcade-Liga als Leiter: Besiegte, der Nächste und alle, die noch warten. */
export const createLeague = (router: Router, app: AppPort): FramedScreen => {
  let shown: LeagueStep = LEAGUE[0];
  /** Wer nach einem Sieg zurückkommt, sieht gleich den Nächsten. */
  let wonBefore = -1;
  const show = (): void => app.preview(shown.rivalId, undefined, 'soft');

  const row = (step: LeagueStep, pick: () => void): HTMLElement => {
    const { career } = app.save;
    const wins = leagueWins(career, step.id);
    const open = isOpenStep(career, step);
    return h(
      'label',
      { class: `league__item${open ? '' : ' is-locked'}` },
      h('input', { type: 'radio', name: 'league', value: step.id, checked: step.id === shown.id, onchange: () => { shown = step; pick(); } }),
      h(
        'span',
        { class: 'league__card' },
        face(step.rivalId, rivalById(step.rivalId).name),
        h('span', {}, h('strong', {}, stepName(step)), h('small', {}, arcadeModesText.list[step.mode].name)),
        h('span', { class: `league__state${wins > 0 ? ' is-won' : ''}` }, wins > 0 ? '✓' : open ? t.next : '', wins > 0 || !open ? h('span', { class: 'sr-only' }, wins > 0 ? t.won(wins) : t.locked) : null)
      )
    );
  };

  const details = (): Node[] => {
    const { career } = app.save;
    const { name, text } = arcadeModesText.list[shown.mode];
    const wins = leagueWins(career, shown.id);
    const lines = [
      t.says[shown.id],
      `${name}: ${text}`,
      `${t.strength(leagueStrength(shown))} · ${t.reward(leagueWinCoins(app.save, career, shown))}`,
      shown.id === LEAGUE_FINAL && wins === 0 ? t.prize : '',
      wins > 0 ? t.won(wins) : ''
    ];
    return [h('strong', {}, stepName(shown)), ...lines.filter(Boolean).map((line) => h('p', {}, line))];
  };

  return createFrame(
    router,
    'league',
    t.title,
    () => {
      const won = leagueWon(app.save);
      if (won !== wonBefore) shown = nextStep(app.save.career) ?? LEAGUE[LEAGUE.length - 1];
      wonBefore = won;
      const box = h('div', { class: 'league__about', 'aria-live': 'polite' });
      const start = button('', () => app.playLeague(shown.id), 'primary');
      start.classList.add('sticky');
      const fill = (): void => {
        const open = isOpenStep(app.save.career, shown);
        box.replaceChildren(...details());
        // Die Beschreibung klappt unter dem gewählten Gegner auf.
        list.querySelector('input:checked')?.closest('.league__item')?.after(box);
        start.disabled = !open;
        start.textContent = open ? t.play(stepName(shown)) : t.lockedText;
      };
      const pick = (): void => {
        fill();
        show();
      };
      const list = h('fieldset', { class: 'league' }, h('legend', { class: 'sr-only' }, t.title), ...LEAGUE.map((step) => row(step, pick)));
      fill();
      return [h('p', { class: 'note' }, nextStep(app.save.career) ? t.intro : t.done), list, start];
    },
    {
      headEnd: () => coinChip(app.save.wallet.coins),
      onEnter: () => {
        show();
        document.querySelector('.screen--league input:checked + .league__card')?.scrollIntoView({ block: 'center' });
      }
    }
  );
};

/** So viele Schritte sind geschafft. */
/** Schild zur Liga, ein Lämpchen je Gegner. */
export const leagueTile = (app: AppPort, run: () => void): HTMLElement => {
  const won = leagueWon(app.save);
  return billboard({ image: 'podest', title: t.title, badge: t.tile(won, LEAGUE.length), line: [lights(won, LEAGUE.length)], spoken: t.tile(won, LEAGUE.length), tone: 'league', run });
};

export const leagueWon = ({ career }: AppPort['save']): number => LEAGUE.filter(({ id }) => leagueWins(career, id) > 0).length;
