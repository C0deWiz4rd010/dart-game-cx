import { playerLevel, rpgOf, styleOf } from '../../game/rpg/player';
import { STYLE_IDS, STYLE_LEVEL } from '../../game/rpg/style';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { styleDe as t } from '../texts/style.de';

/** Auswahl des Spielstils bei Lotte. Darunter steht, wie der Kniff funktioniert. */
export const styleChoice = (app: AppPort): HTMLElement => {
  const rpg = rpgOf(app.save);
  if (playerLevel(rpg).level < STYLE_LEVEL) return h('section', { class: 'styles styles--locked' }, h('h2', {}, t.title), h('p', { class: 'note' }, t.locked(STYLE_LEVEL)));
  const calm = app.save.owner.assist === 'ruhig';
  return h(
    'section',
    { class: 'styles' },
    h('h2', {}, t.title),
    h('p', { class: 'note' }, t.ask),
    h(
      'fieldset',
      { class: 'options options--styles' },
      h('legend', { class: 'sr-only' }, t.title),
      ...STYLE_IDS.map((id) => {
        const { name, trick, text, charge } = t.list[id];
        const kracher = calm && id === 'kracher';
        return h(
          'label',
          { class: 'options__item' },
          h('input', { type: 'radio', name: 'style', value: id, checked: styleOf(rpg) === id, onchange: () => app.change((save) => void (save.rpg = { ...rpgOf(save), style: id })) }),
          h('span', {}, h('strong', {}, icon(id), `${name}: ${trick}`), h('small', {}, kracher ? t.calmKracher : text), h('small', {}, kracher ? t.calmCharge : charge))
        );
      })
    ),
    h('p', { class: 'note' }, t.hint)
  );
};
