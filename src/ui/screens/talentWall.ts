import { payRelearn, pubRound } from '../../game/career/career';
import { rpgOf } from '../../game/rpg/player';
import { BRANCHES, PAIRS, canLearn, flipSide, freePoints, hasTalent, learn, learnedOf, type TalentId, type TalentPair } from '../../game/rpg/talents';
import { localDay } from '../../game/systems/day';
import { button, h } from '../dom';
import { icon, type IconId } from '../icons';
import type { AppPort } from '../port';
import { careerText } from '../texts/career';
import { rpgText } from '../texts/rpg';

const ICONS: Record<TalentId, IconId> = {
  auftragsbuch: 'auftragsbuch', umtausch: 'umtausch', rabatt: 'rabatt', spendierhosen: 'spendierhosen', tagwerk: 'tagwerk', nachschlag: 'dice', anschreiben: 'anschreiben', lauf: 'lauf',
  heimspiel: 'home', auswaertsspiel: 'auswaertsspiel', konfetti: 'konfetti', zeitlupe: 'zeitlupe', rampensau: 'rampensau', turnierkasse: 'turnierkasse', trinkgeld: 'trinkgeld', revanche: 'revanche',
  langeLeitung: 'langeLeitung', nachgluehen: 'nachgluehen', zweiteChance: 'zweiteChance', bonusrunde: 'bonusrunde'
};

/** Zehn Bierdeckel an der Holzwand. Antippen dreht einen um, darunter nimmt man die Seite, die gerade oben liegt. */
export const createTalentWall = (app: AppPort): ((refresh: () => void) => HTMLElement) => {
  const t = rpgText.talents;
  /** Umgedrehte Deckel bleiben auch nach dem Neuzeichnen so liegen. */
  const up = new Map<TalentPair, TalentId>();

  const coaster = (pair: TalentPair, refresh: () => void): HTMLElement => {
    const learned = learnedOf(rpgOf(app.save), pair);
    const foot = h('div', { class: 'deckel__foot' });
    const face = (id: TalentId): HTMLElement => h('span', { class: `deckel__face${learned.includes(id) ? ' is-learned' : ''}` }, icon(ICONS[id]), h('strong', {}, t.list[id][0]), h('small', {}, t.list[id][1]));
    const disc = h('button', { type: 'button', class: 'deckel__disc', onclick: () => turn(flipSide(shown())) }, ...pair.sides.map(face));
    const el = h('li', { class: 'deckel', 'data-talent': pair.sides[0] }, disc, foot);
    const shown = (): TalentId => up.get(pair) ?? learned[0] ?? pair.sides[0];

    const act = (label: string, id: TalentId, run: () => void): HTMLButtonElement => {
      const take = button(label, () => {
        run();
        up.set(pair, id);
        refresh();
        document.querySelector<HTMLElement>(`[data-talent="${pair.sides[0]}"] .deckel__disc`)?.focus({ preventScroll: true });
      });
      take.setAttribute('aria-label', `${t.list[id][0]}: ${label}`);
      return take;
    };
    const footOf = (id: TalentId): Node => {
      const rpg = rpgOf(app.save);
      if (hasTalent(rpg, id)) return h('span', { class: 'deckel__done' }, t.learned);
      if (canLearn(rpg, id)) return act(t.learn, id, () => app.change((save) => void (save.rpg = learn(rpgOf(save), id))));
      if (learned.length === 0) return h('span', { class: 'deckel__none' }, t.locked);
      const { price } = pubRound(app.save, localDay());
      const relearn = act(t.relearn(price), id, () => app.change((save) => void Object.assign(save, payRelearn(save, id, localDay()))));
      relearn.disabled = app.save.wallet.coins < price;
      relearn.title = relearn.disabled ? careerText.shop.tooExpensive(price - app.save.wallet.coins) : t.relearnText;
      return relearn;
    };
    const turn = (id: TalentId): void => {
      up.set(pair, id);
      const isBack = id === pair.sides[1];
      el.classList.toggle('is-flipped', isBack);
      [...disc.children].forEach((side, i) => side.setAttribute('aria-hidden', String(isBack ? i === 0 : i === 1)));
      disc.setAttribute('aria-label', t.flip(t.list[id][0], t.list[id][1], t.list[flipSide(id)][0]));
      foot.replaceChildren(footOf(id));
    };
    turn(shown());
    return el;
  };

  return (refresh) => {
    const free = freePoints(rpgOf(app.save));
    return h(
      'div',
      { class: 'talents' },
      h('h3', {}, t.title),
      h('p', { class: 'note' }, t.points(free)),
      ...BRANCHES.map((branch) => h('section', { class: `talents__branch talents__branch--${branch}` }, h('h4', {}, t.branches[branch]), h('ul', { class: 'deckels' }, ...PAIRS.filter((pair) => pair.branch === branch).map((pair) => coaster(pair, refresh)))))
    );
  };
};
