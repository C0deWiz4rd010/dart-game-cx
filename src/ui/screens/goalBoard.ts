import { dailyCoins } from '../../game/career/career';
import { canSwapGoal, swapGoal } from '../../game/career/dailyGoal';
import { BIG_EVERY, GOAL_PAY, goalOf, isReached, stamps, type GoalEntry, type GoalState } from '../../game/extras/goals';
import { rpgOf } from '../../game/rpg/player';
import { hasTalent } from '../../game/rpg/talents';
import { daysBetween, localDay, mondayOf } from '../../game/systems/day';
import { bigTick, doodle, kalleStamp, tally } from '../chalk';
import { h } from '../dom';
import { icon } from '../icons';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import { svg } from '../radar';
import { careerDe } from '../texts/career.de';
import { goalsDe as t } from '../texts/goals.de';
import { face } from './face';
import { dailyView } from './statsView';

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
    h('div', { class: 'slate__words' }, h('strong', {}, title), h('span', {}, text),
      isDone ? h('small', { class: 'slate__count' }, t.wiped) : h('small', { class: 'slate__count' }, target > 1 && tally(n, target), target > 1 ? t.progress(n, target) : t.open)),
    h('b', { class: 'slate__pay' }, picture('muenze'), h('span', { 'aria-hidden': 'true' }, String(coins)), h('span', { class: 'sr-only' }, careerDe.coins(coins))), action);
};

/** Kreide ist nie ganz glatt. Der Filter raut Linien und Schrift auf. */
const grit = (): SVGElement => {
  const root = svg('svg', { width: 0, height: 0, class: 'slate__grit', 'aria-hidden': 'true' });
  root.innerHTML = '<filter id="kreide" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="korn"/><feDisplacementMap in="SourceGraphic" in2="korn" scale="1.5" result="rau"/><feColorMatrix in="korn" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5.5 4.15" result="luecken"/><feComposite in="rau" in2="luecken" operator="in"/></filter>';
  return root;
};

/** Kalles Kreidetafel: das große Tagesziel und zwei kleine, darunter sein Senf dazu. */
const slate = (app: AppPort, goals: GoalState, refresh: () => void): HTMLElement | null => {
  const { save } = app;
  const daily = dailyView(save);
  if (!daily) return null;
  const swap = hasTalent(rpgOf(save), 'nachschlag') && canSwapGoal(save.daily, localDay()) && h('button', { type: 'button', class: 'slate__swap', 'aria-label': `${careerDe.daily.title}: ${careerDe.daily.swap}`, onclick: () => {
    app.change((next) => void (next.daily = next.daily && swapGoal(next.daily)));
    refresh();
  } }, icon('dice'));
  const all = 1 + goals.today.length;
  const done = (daily.done ? 1 : 0) + goals.today.filter(isReached).length;
  return h('section', { class: 'slate' }, grit(),
    h('header', {}, h('h2', {}, h('small', {}, t.owner), t.board), h('span', { class: 'slate__day' }, t.weekday(goals.day), h('small', {}, t.boardNote(done, all)))),
    h('ul', {},
      line({ id: daily.id, title: t.nick(daily.id), text: daily.text, n: daily.done ? daily.target : daily.progress, target: daily.target, coins: dailyCoins(rpgOf(save)) }, swap, true),
      ...goals.today.map(({ id, n }) => line({ id, title: t.nick(id), text: t.task(id), n, target: goalOf(id)?.target ?? 1, coins: GOAL_PAY.day.coins }))),
    h('footer', { class: 'slate__say' }, face('kalle', 'Kalle'), h('q', {}, t.say(goals.day, done, all))));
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

/** Tagestafel und Stempelkarte. Vor dem ersten Match gibt es noch keine. */
export const goalBoard = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const { goals } = app.save;
  if (!goals) return null;
  return h('div', { class: 'goals' }, slate(app, goals, refresh), stampCard(goals, goals.day));
};
