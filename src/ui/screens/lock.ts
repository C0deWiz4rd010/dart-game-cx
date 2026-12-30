import { UNLOCKS, buy, isAvailable, isUnlocked, priceOf } from '../../game/career/career';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { careerText } from '../texts/career';

/** Was man tun muss, um etwas Gesperrtes zu bekommen, mit Kauf oder Weg zur Karriere. `null`, wenn es schon frei ist. */
export const lockBox = (router: Router, app: AppPort, id: string, done: () => void): HTMLElement | null => {
  const t = strings.dart;
  const { career, wallet } = app.save;
  const unlock = UNLOCKS.find((entry) => entry.id === id);
  if (!unlock || isUnlocked(wallet, id)) return null;
  const cost = priceOf(app.save, unlock);
  const price = careerText.coins(cost);
  const lines = isAvailable(career, unlock)
    ? [t.price(price, careerText.coins(wallet.coins)), wallet.coins < cost ? t.earn : null]
    : [`${careerText.shop.needs(unlock.needs)}.`, t.later(unlock.price > 0 ? price : null)];
  const purchase = button(careerText.shop.buy, () => {
    app.change((save) => void (save.wallet = buy(save, id) ?? save.wallet));
    done();
  }, 'primary');
  const earn = button(careerText.toCareer, () => router.go('career'));
  return h('div', { class: 'lock' }, h('strong', {}, t.locked), ...lines.map((line) => line && h('p', {}, line)), buy(app.save, id) ? purchase : earn);
};
