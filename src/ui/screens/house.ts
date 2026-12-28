import { matchCoins, type CareerMatch } from '../../game/career/career';
import { HOUSE_IDS, HOUSE_SHARE, houseCoins, houseOf, houseShare, takesHouse, toggled, type HouseId } from '../../game/career/house';
import { h } from '../dom';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import { houseDe } from '../texts/house.de';

export const HOUSE_PICTURES: Record<HouseId, PictureId> = { hand: 'faeustling', odd: 'wuerfel', puls: 'doppelherz' };

/** Was die Regeln beim nächsten Sieg extra bringen. */
export const houseExtra = (app: AppPort, match: CareerMatch): number => (takesHouse(match) ? houseCoins(houseOf(app.save), matchCoins(app.save, match)) : 0);

/** Kalles Schiefertafel mit drei Regeln zum Ankreuzen. `null`, wo sie nicht gelten. */
export const housePart = (app: AppPort, match: () => CareerMatch, onChange: () => void): { el: HTMLElement; paint(): void } => {
  const list = h('div', { class: 'house__rules' });
  const badge = h('b', { class: 'house__share' });
  const sum = h('p', { class: 'house__sum', role: 'status' });
  const el = h('details', { class: 'house' },
    h('summary', {}, h('span', { class: 'house__title' }, h('strong', {}, houseDe.title), h('small', {}, houseDe.text)), badge),
    list, sum);
  const paint = (): void => {
    const rules = houseOf(app.save);
    const isOff = app.save.settings.pressure === false;
    el.hidden = !takesHouse(match());
    badge.textContent = rules.length > 0 ? houseDe.share(houseShare(rules)) : '';
    badge.hidden = rules.length === 0;
    sum.textContent = rules.length > 0 ? houseDe.more(houseExtra(app, match())) : '';
    list.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
      input.checked = rules.includes(input.value as HouseId);
      input.disabled = input.value === 'puls' && isOff;
    });
  };
  list.append(...HOUSE_IDS.map((id) => {
    const [name, text] = houseDe.rules[id];
    return h('label', { class: 'house__rule' },
      h('input', {
        type: 'checkbox', name: 'haus', value: id,
        onchange: () => {
          app.change((save) => void (save.house = toggled(houseOf(save), id)));
          paint();
          onChange();
        }
      }),
      h('span', { class: 'house__box', 'aria-hidden': 'true' }),
      picture(HOUSE_PICTURES[id]),
      h('span', { class: 'house__text' }, h('strong', {}, name), h('small', {}, id === 'puls' && app.save.settings.pressure === false ? houseDe.noPressure : text)),
      h('b', {}, houseDe.share(HOUSE_SHARE[id])));
  }));
  el.open = houseOf(app.save).length > 0 || window.matchMedia('(min-width: 1100px) and (min-height: 561px)').matches;
  paint();
  return { el, paint };
};
