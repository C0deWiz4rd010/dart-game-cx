import { UNLOCKS } from '../../game/career/career';
import { goodOf } from '../../game/career/shop';
import { rivalById } from '../../game/ai/roster';
import type { Bet, BetPrize } from '../../game/extras/bet';
import type { SaveV2 } from '../../game/save/schema';
import { openDialog } from '../a11y/dialog';
import { h } from '../dom';
import { picture } from '../picture';
import { face } from '../screens/face';
import { imageOf, titleOf } from '../screens/goods';
import { betDe as t } from '../texts/bet.de';
import { careerDe } from '../texts/career.de';
import type { Deed, Quest } from './quests';

/** Bild und Name eines Preises. */
export const prizeView = (save: SaveV2, prize: BetPrize): { art: HTMLElement; name: string } => {
  const unlock = 'good' in prize ? UNLOCKS.find(({ id }) => id === prize.good) : undefined;
  if (!unlock) return { art: picture('muenze'), name: careerDe.coins('coins' in prize ? prize.coins : 0) };
  const good = goodOf(save, unlock);
  return { art: h('img', { class: 'picture', src: imageOf(good), alt: '', width: 112, height: 112 }), name: titleOf(good) };
};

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

/** Die laufende Wette steht oben auf dem Auftragszettel. */
export const betQuest = (save: SaveV2, bet: Bet): Quest => ({ id: 'wette', title: t.task(bet), from: `${t.from(rivalById(bet.from).name)} · ${prizeView(save, bet.prize).name}`, n: 0, target: 1 });

export const betDeed = (save: SaveV2, bet: Bet, prize: BetPrize): Deed => {
  const { art, name } = prizeView(save, prize);
  const from = t.from(rivalById(bet.from).name);
  return 'coins' in prize ? { who: bet.from, heading: t.won, title: t.task(bet), from, coins: prize.coins } : { who: bet.from, heading: t.won, title: name, from, coins: 0, art };
};
