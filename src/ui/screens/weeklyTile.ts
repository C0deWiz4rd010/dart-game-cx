import { taskOf, weekOf, weeklyOf } from '../../game/extras/weekly';
import { localDay } from '../../game/systems/day';
import { h } from '../dom';
import { picture } from '../picture';
import type { AppPort } from '../port';
import { de } from '../strings.de';
import { extrasDe } from '../texts/extras.de';

const t = extrasDe.weekly;

export interface WeeklyView {
  title: string;
  line: string;
  text: string;
  goals: string;
}

export const weeklyView = (app: AppPort): WeeklyView => {
  const { week, best, tier } = weeklyOf(app.save, weekOf(localDay()));
  const { id, goals } = taskOf(week);
  const { name } = de.modes.list[id as keyof typeof de.modes.list];
  return { title: `${t.title}, ${t.week(week)}`, line: t.tile(name, tier, best), text: t.textOf(id), goals: t.goals(goals) };
};

/** Kachel über den Spielmodi am Automaten. */
export const weeklyTile = (app: AppPort): HTMLElement => {
  const { title, line, text, goals } = weeklyView(app);
  return h('button', { type: 'button', class: 'tile league-tile league-tile--week', onclick: () => app.playWeekly() }, picture('uhr'), h('span', {}, h('strong', {}, title), h('small', {}, line), h('small', {}, `${text} ${goals}`)));
};
