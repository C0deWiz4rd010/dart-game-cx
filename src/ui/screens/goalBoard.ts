import { dailyCoins } from '../../game/career/career';
import { canSwapGoal, swapGoal } from '../../game/career/dailyGoal';
import { BIG_EVERY, GOAL_PAY, goalOf, isReached, stamps, type GoalEntry, type GoalState } from '../../game/extras/goals';
import { rpgOf } from '../../game/rpg/player';
import { hasTalent } from '../../game/rpg/talents';
import { daysBetween, localDay, mondayOf } from '../../game/systems/day';
import { bigTick, doodle, kalleStamp, tally } from '../chalk';
import { h } from '../dom';
import { stressed } from '../stress';
import { icon } from '../icons';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import { careerText } from '../texts/career';
import { goalsText as t } from '../texts/goals';
import { face } from './face';
import { dailyView } from './statsView';
import { namesText } from '../texts/names';

/** Bild im Stempelfeld. */
const PICTURES: Record<string, PictureId> = {
  'w-triples': 'dreier', 'w-doppel': 'ziel', 'w-bullen': 'scheibe', 'w-hunderter': 'blitz', 'w-finish': 'pfeile', 'w-bett': 'herz', 'w-siege': 'podest',
  'w-rivalen': 'duell', 'w-runde': 'uhr', 'w-modi': 'farben', 'w-beide': 'strikeomat', 'w-tage': 'halbe', 'w-tafel': 'tafel'
};

interface Row {
  id: string;
  title: string;
  text: string;
  n: number;
  target: number;
  coins: number;
}

/** Eine Zeile Kreide: Zeichnung, Name, was zu tun ist und die Strichliste. Geschafftes hat Kalle mit dem Schwamm erwischt. */
const line = ({ id, title, text, n, target, coins }: Row, action: HTMLElement | false = false, isMain = false): HTMLElement => {
  const isDone = n >= target;
  return h('li', { class: ['slate__row', isMain && 'slate__row--main', isDone && 'is-done'].filter(Boolean).join(' ') },
    h('span', { class: 'slate__art', 'aria-hidden': 'true' }, doodle(id), isDone && bigTick()),
    h('div', { class: 'slate__words' }, h('strong', {}, title), h('span', {}, ...stressed(text)),
      isDone ? h('small', { class: 'slate__count' }, h('span', { 'aria-hidden': 'true' }, t.wiped), h('span', { class: 'sr-only' }, t.done)) : h('small', { class: 'slate__count' }, target > 1 && tally(n, target), target > 1 ? t.progress(n, target) : t.open)),
    h('b', { class: 'slate__pay' }, picture('muenze'), h('span', { 'aria-hidden': 'true' }, String(coins)), h('span', { class: 'sr-only' }, careerText.coins(coins))), action);
};

/** Kalles Kreidetafel: das große Tagesziel und zwei kleine, darunter sein Senf dazu. */
const slate = (app: AppPort, goals: GoalState, refresh: () => void): HTMLElement | null => {
  const { save } = app;
  const daily = dailyView(save);
  if (!daily) return null;
  const swap = hasTalent(rpgOf(save), 'nachschlag') && canSwapGoal(save.daily, localDay()) && h('button', { type: 'button', class: 'slate__swap', 'aria-label': `${careerText.daily.title}: ${careerText.daily.swap}`, onclick: () => {
    app.change((next) => void (next.daily = next.daily && swapGoal(next.daily)));
    refresh();
    // Der Knopf ist weg. Der Fokus geht zum neuen Ziel, so wird es auch vorgelesen.
    const fresh = [...document.querySelectorAll<HTMLElement>('.slate__row--main strong')].find((el) => el.offsetParent !== null);
    fresh?.setAttribute('tabindex', '-1');
    fresh?.focus({ preventScroll: true });
  } }, icon('dice'));
  const all = 1 + goals.today.length;
  const done = (daily.done ? 1 : 0) + goals.today.filter(isReached).length;
  return h('section', { class: 'slate' },
    h('header', {}, h('h2', {}, h('small', {}, t.owner), t.board), h('span', { class: 'slate__day' }, t.weekday(goals.day), h('small', {}, t.boardNote(done, all)))),
    h('ul', {},
      line({ id: daily.id, title: t.nick(daily.id), text: daily.text, n: daily.done ? daily.target : daily.progress, target: daily.target, coins: dailyCoins(rpgOf(save)) }, swap, true),
      ...goals.today.map(({ id, n }) => line({ id, title: t.nick(id), text: t.task(id), n, target: goalOf(id)?.target ?? 1, coins: GOAL_PAY.day.coins }))),
    h('footer', { class: 'slate__say' }, face('kalle', namesText.kalle), h('q', {}, t.say(goals.day, done, all))));
};

const field = (entry: GoalEntry, i: number): HTMLElement => {
  const target = goalOf(entry.id)?.target ?? 1;
  const isDone = isReached(entry);
  const el = h('li', { class: isDone ? 'is-done' : undefined }, h('span', { class: 'stamps__ring', 'aria-hidden': 'true' }, picture(PICTURES[entry.id] ?? 'ziel'), isDone && kalleStamp(`stempel-${entry.id}`)), h('span', { class: 'stamps__text' }, t.names[entry.id]), h('small', {}, isDone ? t.done : t.progress(entry.n, target)));
  el.style.setProperty('--done', String(entry.n / target));
  // Kein Stempel sitzt gerade.
  el.style.setProperty('--tilt', `${[-14, 9, -6, 16, -11][i % 5]}deg`);
  return el;
};

/** Pappkarte mit fünf Feldern, im sechsten liegt das Geschenk. */
const stampCard = (goals: GoalState, day: string): HTMLElement => {
  const isFull = goals.card.every(isReached);
  const left = Math.max(0, 6 - daysBetween(day, mondayOf(day)));
  // Ist sie voll, zählt die laufende Karte schon mit.
  const isBig = (goals.full + (isFull ? 0 : 1)) % BIG_EVERY === 0;
  return h('section', { class: isFull ? 'stamps stamps--full' : 'stamps' },
    h('header', {}, picture('stempel'), h('div', {}, h('h2', {}, t.card), h('small', {}, isFull ? t.cardFull : t.cardNote(left))), h('b', {}, `${stamps(goals)}/${goals.card.length}`)),
    h('ul', {}, ...goals.card.map(field),
      h('li', { class: isBig ? 'stamps__gift stamps__gift--big' : 'stamps__gift' }, h('span', { class: 'stamps__ring', 'aria-hidden': 'true' }, picture('geschenk')), h('span', { class: 'stamps__text' }, t.prize(isBig)), h('small', {}, isFull ? t.gifted : t.toGift(goals.card.length - stamps(goals))))),
    goals.full > 0 && h('footer', {}, t.fullCards(goals.full)));
};

/** Schmaler Streifen Kreidetafel mit dem Stand von heute. Antippen zeigt die ganze Tafel. */
export const goalStrip = (app: AppPort, open: () => void): HTMLElement | null => {
  const { goals } = app.save;
  const daily = dailyView(app.save);
  if (!goals || !daily) return null;
  const all = 1 + goals.today.length;
  const done = (daily.done ? 1 : 0) + goals.today.filter(isReached).length;
  return h('button', { type: 'button', class: 'slatebar', onclick: open }, h('span', { class: 'slatebar__art', 'aria-hidden': 'true' }, doodle(daily.id)), h('strong', {}, t.strip), h('small', {}, t.boardNote(done, all)), h('span', { class: 'slatebar__card' }, picture('stempel'), `${stamps(goals)}/${goals.card.length}`), icon('right'));
};

/** Tagestafel und Stempelkarte. Vor dem ersten Match gibt es noch keine. */
export const goalBoard = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const { goals } = app.save;
  if (!goals) return null;
  return h('div', { class: 'goals' }, h('div', { class: 'goals__pair' }, slate(app, goals, refresh), stampCard(goals, goals.day)));
};
