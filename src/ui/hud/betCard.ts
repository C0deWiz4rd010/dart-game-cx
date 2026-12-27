import { rivalById } from '../../game/ai/roster';
import type { Bet, BetPrize } from '../../game/extras/bet';
import type { SaveV2 } from '../../game/save/schema';
import { openDialog } from '../a11y/dialog';
import { h } from '../dom';
import { face } from '../screens/face';
import { prizeView } from '../screens/goods';
import { betDe as t } from '../texts/bet.de';
import type { Deed } from './quests';
import type { WagerView } from './wager';

/** Ein Gast kommt an die Linie und wettet. `true` heißt abgemacht. */
export const askBet = (save: SaveV2, bet: Bet): Promise<boolean> => {
  const { name } = rivalById(bet.from);
  const { art, name: prize } = prizeView(save, bet.prize);
  return openDialog({
    title: t.kicker,
    text: '',
    kind: 'bet',
    body: [
      h('div', { class: 'bet__who' }, face(bet.from, name), h('p', { class: 'bet__say' }, h('b', {}, name), t.dares[bet.from])),
      h('p', { class: 'bet__task' }, t.task(bet)),
      h('div', { class: 'bet__prize' }, art, h('span', {}, h('small', {}, t.prize), h('strong', {}, prize))),
      h('p', { class: 'bet__free' }, t.free)
    ],
    actions: [{ label: t.leave, value: false }, { label: t.take, value: true, kind: 'primary' }],
    cancelValue: false
  });
};

/** Die laufende Wette, wie sie am Rand der Scheibe sitzt. */
export const wagerView = (save: SaveV2, bet: Bet, isNear: boolean): WagerView => {
  const { art, name: prize } = prizeView(save, bet.prize);
  return { who: bet.from, name: rivalById(bet.from).name, goal: t.goal(bet), task: t.task(bet), prize: `${t.prize}: ${prize}`, art, isNear };
};

export const betDeed = (save: SaveV2, bet: Bet, prize: BetPrize): Deed => {
  const { art, name } = prizeView(save, prize);
  const from = t.from(rivalById(bet.from).name);
  return 'coins' in prize ? { who: bet.from, heading: t.won, title: t.task(bet), from, coins: prize.coins } : { who: bet.from, heading: t.won, title: name, from, coins: 0, art };
};
