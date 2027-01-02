import { rivalById } from '../../game/ai/roster';
import { PINS } from '../../game/bar/decor';
import type { SideBooking } from '../../game/career/career';
import { SIDE_IDS, SIDES, isSideDone, isSideOpen, sideAt, sideMatch, sideNow, type SideId } from '../../game/tale/sides';
import { button, h } from '../dom';
import { picture } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { errandOffer } from '../screens/errandCard';
import { face } from '../screens/face';
import { careerText } from '../texts/career';
import { sidesText as t } from '../texts/sides';
import { taleText } from '../texts/tale';
import { taleExtra as extra } from '../texts/taleExtra';
import { goSide, showSide } from './go';
import { gift, ruleList } from './stepCard';

/** Bild und Text des Andenkens. */
export const keepsake = (id: SideId): HTMLElement => {
  const [name, about] = t.keepsakes[id];
  return h('div', { class: 'keepsake' }, picture(PINS[id]), h('div', {}, h('small', {}, t.keepsake), h('strong', {}, name), h('p', {}, about)));
};

/** Was es am Ende gibt. */
export const sideDone = (id: SideId, { coins, gifts }: NonNullable<SideBooking['end']>): HTMLElement => {
  const board = gifts.find((entry) => entry.startsWith('deko:'));
  const cheer = gifts.find((entry) => entry.startsWith('geste:'));
  return h(
    'div',
    { class: 'tale__done tale__done--side' },
    h('strong', {}, t.end(t.list[id][0])),
    keepsake(id),
    h('span', {}, picture('muenze'), t.coins(coins)),
    cheer ? h('span', {}, picture('publikum'), t.cheer(careerText.unlockName(cheer) ?? '')) : null,
    board ? h('div', { class: 'tale__gifts' }, gift(board)) : h('span', {}, t.hangs)
  );
};

/** Wie es bei diesem Gast weitergeht: zuhören, helfen oder spielen. */
export const sideCard = (app: AppPort, router: Router, id: SideId, redraw: () => void, later?: { text: string; run: () => void }): HTMLElement => {
  const { name } = rivalById(id);
  const step = sideNow(app.save, id);
  const wait = later ? button(later.text, later.run, 'ghost') : null;
  if (!step) return h('div', { class: 'tale__next' }, wait);
  const match = sideMatch(app.save.career, id);
  const offer = step.kind === 'errand' ? errandOffer(app, id, redraw) : {};
  const isFirst = sideAt(app.save, id) === 0;
  const act = offer.action ? button(offer.action.label, offer.action.run, 'primary') : step.kind === 'errand' ? null : button(match ? taleText.play(match.opponent.name) : step.kind === 'clue' ? extra.clue.find : isFirst ? t.start(name) : t.goOn, () => void goSide(app, router, id), 'primary');
  return h(
    'div',
    { class: 'tale__next' },
    h('div', { class: 'tale__goal' }, face(match?.opponent.baseId ?? id, name), h('div', {}, h('small', {}, t.list[id][0]), h('strong', {}, step.kind === 'errand' ? t.favour(name) : (taleText.goals[step.id] ?? '')))),
    step.kind === 'errand' ? h('p', {}, offer.text ?? offer.action?.text ?? '') : null,
    step.kind === 'errand' ? h('p', {}, t.favourText(name)) : null,
    match ? ruleList(match) : null,
    step.kind === 'clue' ? h('p', {}, extra.clue.hints[step.id] ?? '') : null,
    h('div', { class: 'tale__do' }, act, wait)
  );
};

let opened: SideId | null = null;

/** Alle Stammgäste im Kneipenbuch. */
export const sideList = (app: AppPort, router: Router, redraw: () => void): HTMLElement => {
  const { career } = app.save;
  const one = (id: SideId): HTMLElement => {
    const { name } = rivalById(id);
    const [title, about] = t.list[id];
    if (!isSideOpen(career, id)) return h('li', { class: 'sides__one is-ahead' }, h('div', { class: 'sides__row' }, face(id, name), h('span', {}, h('strong', {}, name), h('small', {}, id === 'lotte' ? t.lockedLotte : t.locked(name)))));
    const isDone = isSideDone(career, id);
    const at = sideAt(app.save, id);
    const step = sideNow(app.save, id);
    const seen = SIDES[id].slice(0, at).filter(({ kind }) => kind === 'scene');
    const status = !step ? t.done : step.kind === 'errand' ? t.favour(name) : (taleText.goals[step.id] ?? '');
    const box = h(
      'details',
      { open: opened === id },
      h('summary', { class: 'sides__row' }, isDone ? h('span', { class: 'sides__pin' }, picture(PINS[id])) : face(id, name), h('span', {}, h('strong', {}, title), h('small', {}, `${name}: ${status}`))),
      isDone ? keepsake(id) : h('p', {}, about),
      isDone ? null : sideCard(app, router, id, redraw),
      seen.length > 0 ? h('div', { class: 'tale__replay' }, ...seen.map((scene) => h('button', { type: 'button', class: 'ghost', onclick: () => void showSide(app, router, id, scene.id) }, `${taleText.again}: ${taleText.goals[scene.id] ?? ''}`))) : null
    );
    box.addEventListener('toggle', () => {
      if (box.open) {
        opened = id;
        for (const other of list.querySelectorAll('details')) if (other !== box) other.open = false;
      } else if (opened === id) opened = null;
    });
    return h('li', { class: `sides__one${isDone ? ' is-done' : ''}` }, box);
  };
  const list = h('ul', { class: 'sides' }, ...SIDE_IDS.map(one));
  return h('section', {}, h('h3', {}, t.title), h('p', { class: 'note' }, t.about), list);
};
