import { hasMedal, MEDALS } from '../../game/album/medals';
import { localDay } from '../../game/systems/day';
import { canSwapGoal, swapGoal } from '../../game/career/dailyGoal';
import { rpgOf } from '../../game/rpg/player';
import { hasTalent } from '../../game/rpg/talents';
import { dailyCoins } from '../../game/career/career';
import { threeDartAverage } from '../../game/rules/average';
import type { LegLog } from '../../game/save/schema';
import { button, facts, h } from '../dom';
import { medalPicture } from '../medalPicture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { careerDe } from '../texts/career.de';
import { medalDe } from '../texts/medals.de';
import { albumStart } from './album';
import { errandList } from './errandCard';
import { ghostList } from './ghostList';
import { groupCard } from './groupPicture';
import { chronicleView } from './chronicle';
import { hitMap } from './hitMap';
import { createFrame, type FramedScreen } from './frame';
import { bestRows, dailyView, lifetimeRows, modeRows, trendOf, trendStarts, trendTop, type TrendPoint } from './statsView';

const t = careerDe.stats;
const SVG = 'http://www.w3.org/2000/svg';
const W = 320;
const H = 110;
const PAD = { left: 28, right: 8, top: 10, bottom: 8 };

const shape = (tag: string, attrs: Record<string, string | number>, text = ''): SVGElement => {
  const el = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  el.textContent = text;
  return el;
};

/** Verlauf des Schnitts. Gewonnene Legs sind gefüllt, verlorene hohl. */
const chart = (points: TrendPoint[], start: number): HTMLElement => {
  const top = trendTop(points);
  const x = (i: number): number => PAD.left + (i * (W - PAD.left - PAD.right)) / Math.max(points.length - 1, 1);
  const y = (value: number): number => H - PAD.bottom - (value / top) * (H - PAD.top - PAD.bottom);
  const svg = shape('svg', { viewBox: `0 0 ${W} ${H}`, class: 'trend__chart', role: 'img', 'aria-label': t.trendText(points.map(({ average }) => Math.round(average))) });
  for (const value of [0, top / 2, top]) {
    svg.append(shape('line', { x1: PAD.left, x2: W - PAD.right, y1: y(value), y2: y(value), class: 'trend__grid' }), shape('text', { x: PAD.left - 6, y: y(value) + 3.5, 'text-anchor': 'end', class: 'trend__label' }, String(value)));
  }
  svg.append(shape('polyline', { points: points.map(({ average }, i) => `${x(i).toFixed(1)},${y(average).toFixed(1)}`).join(' '), class: 'trend__line' }));
  points.forEach(({ average, won }, i) => {
    const dot = shape('circle', { cx: x(i).toFixed(1), cy: y(average).toFixed(1), r: 3.6, class: won ? 'trend__dot' : 'trend__dot trend__dot--lost' });
    dot.append(shape('title', {}, `${de.number(average)}, ${won ? t.won : t.lost}`));
    svg.append(dot);
  });
  return h('figure', { class: 'trend' }, svg, h('figcaption', { class: 'note' }, t.trend(points.length, start)));
};

/** Kurve je Startzahl. Zur Wahl stehen nur Formate mit mindestens zwei Legs. */
const trend = (log: readonly LegLog[]): HTMLElement | null => {
  const starts = trendStarts(log);
  if (starts.length === 0) return null;
  const box = h('div', {}, chart(trendOf(log, starts[0]), starts[0]));
  if (starts.length === 1) return box;
  return h(
    'div',
    { class: 'stack' },
    h(
      'fieldset',
      { class: 'tabs' },
      h('legend', { class: 'sr-only' }, t.trendOf),
      ...starts.map((start, i) => h('label', {}, h('input', { type: 'radio', name: 'trend', value: String(start), checked: i === 0, onchange: () => box.replaceChildren(chart(trendOf(log, start), start)) }), h('span', {}, String(start))))
    ),
    box
  );
};

/** Das Ziel des Tages mit Fortschritt. Auch auf der Startseite zu sehen. */
export const dailyCard = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const daily = dailyView(app.save);
  if (!daily) return null;
  const { text, progress, target, done } = daily;
  return h(
    'section',
    { class: done ? 'daily daily--done' : 'daily' },
    h('h2', {}, careerDe.daily.title),
    h('p', {}, done ? careerDe.daily.done : text),
    h('span', { class: 'daily__value' }, done ? `+${careerDe.coins(dailyCoins(rpgOf(app.save)))}` : careerDe.daily.progress(progress, target)),
    h('progress', { max: target, value: progress, 'aria-label': careerDe.daily.title }),
    hasTalent(rpgOf(app.save), 'nachschlag') && canSwapGoal(app.save.daily, localDay()) && button(careerDe.daily.swap, () => {
      app.change((save) => void (save.daily = save.daily && swapGoal(save.daily)));
      refresh();
    }, 'ghost')
  );
};

type Tab = keyof typeof t.tabs;

/** Alles, was man bisher geschafft hat. */
export const createStats = (router: Router, app: AppPort): FramedScreen => {
  let tab: Tab = 'overview';
  return createFrame(
    router,
    'stats',
    t.title,
    (refresh) => {
      const { save } = app;
      const { stats } = save;
      // Die jüngsten zuerst
      const medals = MEDALS.filter(({ id }) => hasMedal(save, id)).sort((a, b) => save.achievements[b.id].localeCompare(save.achievements[a.id]));
      const block = (title: string, entries: [string, string][]): (Node | null)[] => (entries.length > 0 ? [h('h2', {}, title), facts(entries)] : []);
      const numbers =
        stats.darts === 0
          ? [h('p', { class: 'note' }, t.empty), button(t.start, () => router.go('opponents'), 'primary')]
          : [
              h('p', { class: 'big' }, h('strong', {}, de.number(threeDartAverage([{ points: stats.points, dartsThrown: stats.darts }]))), h('span', {}, t.averageText)),
              trend(save.tuningLog),
              facts(lifetimeRows(save))
            ];
      const tabs = h(
        'fieldset',
        { class: 'tabs' },
        h('legend', { class: 'sr-only' }, t.title),
        ...(Object.keys(t.tabs) as Tab[]).map((id) =>
          h('label', {}, h('input', { type: 'radio', name: 'statistik', value: id, checked: id === tab, onchange: () => {
            tab = id;
            app.paintBoard();
            refresh();
            document.querySelector<HTMLInputElement>('input[name="statistik"]:checked')?.focus({ preventScroll: true });
          } }), h('span', {}, t.tabs[id]))
        )
      );
      if (tab === 'throws') return [h('div', { class: 'stack' }, tabs, ...groupCard(save.grouping), save.fields?.steel || save.fields?.soft ? hitMap(app) : h('p', { class: 'note' }, t.empty))];
      if (tab === 'chronicle') return [h('div', { class: 'stack' }, tabs, ...chronicleView(save))];
      return [
        h(
          'div',
          { class: 'stack' },
          tabs,
          dailyCard(app, refresh),
          errandList(app, refresh),
          ...numbers,
          ...block(t.bests, bestRows(save)),
          ghostList(app),
          ...block(t.modes, modeRows(save)),
          h('h2', {}, medalDe.title, h('small', {}, medalDe.count(medals.length, MEDALS.length))),
          medals.length > 0
            ? h('ul', { class: 'awards' }, ...medals.slice(0, 4).map(({ id }) => h('li', { class: 'awards__item' }, medalPicture(id), h('strong', {}, medalDe.nameOf(id)), h('small', {}, medalDe.since(save.achievements[id])))))
            : h('p', { class: 'note' }, medalDe.none),
          button(medalDe.all, () => {
            albumStart.tab = 'medals';
            router.go('album');
          })
        )
      ];
    },
    { onEnter: () => app.preview(null), onLeave: () => app.paintBoard() }
  );
};
