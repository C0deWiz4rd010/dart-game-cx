import { taskOf, weekOf, weeklyOf } from '../../game/extras/weekly';
import { localDay } from '../../game/systems/day';
import { h } from '../dom';
import type { AppPort } from '../port';
import { strings } from '../strings';
import { extrasText } from '../texts/extras';
import { billboard } from './billboard';

const t = extrasText.weekly;

/** Schild für den Automaten der Woche: welches Spiel, und ab wie vielen Punkten es Bronze, Silber und Gold gibt. */
export const weeklyTile = (app: AppPort): HTMLElement => {
  const { week, best, tier } = weeklyOf(app.save, weekOf(localDay()));
  const { id, goals } = taskOf(week);
  const { name } = strings.modes.list[id as keyof typeof strings.modes.list];
  return billboard({
    image: 'uhr', title: t.title, badge: t.week(week), tone: 'week',
    line: [h('span', {}, best > 0 ? t.tile(name, best) : name), h('span', { class: 'billboard__cups' }, ...goals.map((goal, i) => h('i', { class: i < tier ? 'is-on' : undefined }, String(goal))))],
    spoken: `${best > 0 ? t.tile(name, best) : name}. ${t.textOf(id)} ${t.goals(goals)}`,
    run: () => app.playWeekly()
  });
};
