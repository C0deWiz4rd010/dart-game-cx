import { hasMedal, MEDALS } from '../../game/album/medals';
import { allFields } from '../../game/career/fieldStats';
import type { LegLog } from '../../game/save/schema';
import { button, facts, h } from '../dom';
import { medalPicture } from '../medalPicture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { careerText } from '../texts/career';
import { medalText } from '../texts/medals';
import { albumStart } from './album';
import { noteBoard } from './errandCard';
import { ghostList } from './ghostList';
import { groupCard } from './groupPicture';
import { chronicleView } from './chronicle';
import { hitMap } from './hitMap';
import { createFrame, type FramedScreen } from './frame';
import { bars, counters, gauges } from './gauges';
import { paperChart } from './paperChart';
import { bestRows, counterRows, gaugesOf, modeBars, ringBars, trendOf, trendStarts, trendTop, type TrendPoint } from './statsView';

const t = careerText.stats;

/** Verlauf des Schnitts. Verlorene Legs sind hohl. */
const chart = (points: TrendPoint[], start: number): HTMLElement =>
  paperChart(
    {
      points: points.map(({ average, won }, i) => ({ at: i, value: average, hollow: !won, text: t.leg(points.length - 1 - i, strings.number(average), won) })),
      top: trendTop(points),
      scale: String,
      label: t.trendText(points.map(({ average }) => Math.round(average))),
      slider: `${t.trendOf} ${start}`
    },
    h('figcaption', { class: 'note' }, t.trend(points.length, start))
  );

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

type Tab = keyof typeof t.tabs;
let tab: Tab = 'overview';
/** Welcher Reiter beim nächsten Öffnen vorn liegt. */
export const showStats = (next: Tab): void => void (tab = next);

/** Alles, was man bisher geschafft hat. */
export const createStats = (router: Router, app: AppPort): FramedScreen => {
  return createFrame(
    router,
    'stats',
    t.title,
    (refresh) => {
      const { save } = app;
      const { stats } = save;
      // Die jüngsten zuerst
      const medals = MEDALS.filter(({ id }) => hasMedal(save, id)).sort((a, b) => save.achievements[b.id].localeCompare(save.achievements[a.id]));
      const modes = modeBars(save);
      const block = (title: string, entries: [string, string][]): (Node | null)[] => (entries.length > 0 ? [h('h2', {}, title), facts(entries)] : []);
      const numbers =
        stats.darts === 0
          ? [h('p', { class: 'note' }, t.empty), button(t.start, () => router.go('opponents'), 'primary')]
          : [
              gauges(gaugesOf(save)),
              counters(counterRows(save)),
              trend(save.tuningLog)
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
      if (tab === 'throws') {
        const rings = ringBars(allFields(save.fields));
        return [h('div', { class: 'stack' }, tabs, ...(save.fields?.steel || save.fields?.soft ? [hitMap(app)] : [h('p', { class: 'note' }, t.empty)]), ...(rings.all > 0 ? [h('h2', {}, t.ringTitle), bars(rings.bars, t.ringText(rings.all))] : []), ...groupCard(save.grouping))];
      }
      if (tab === 'chronicle') return [h('div', { class: 'stack' }, tabs, ...chronicleView(app))];
      return [
        h(
          'div',
          { class: 'stack' },
          tabs,
          ...numbers,
          noteBoard(app, refresh),
          ...block(t.bests, bestRows(save)),
          ghostList(app),
          ...(modes.length > 0 ? [h('h2', {}, t.modes), bars(modes, modes.some(({ part }) => part) ? t.modesText : undefined)] : []),
          h('h2', {}, medalText.title, h('small', {}, medalText.count(medals.length, MEDALS.length))),
          medals.length > 0
            ? h('ul', { class: 'awards' }, ...medals.slice(0, 4).map(({ id }) => h('li', { class: 'awards__item' }, medalPicture(id), h('strong', {}, medalText.nameOf(id)), h('small', {}, medalText.since(save.achievements[id])))))
            : h('p', { class: 'note' }, medalText.none),
          button(medalText.all, () => {
            albumStart.tab = 'medals';
            router.go('album');
          })
        )
      ];
    },
    { onEnter: () => app.preview(null), onLeave: () => app.paintBoard() }
  );
};
