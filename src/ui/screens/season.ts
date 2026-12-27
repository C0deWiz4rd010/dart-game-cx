import { PLAYER } from '../../game/career/cup';
import { opponentAt } from '../../game/career/ladder';
import { DAYS, RISERS, SEASON_LEVEL, canStartSeason, dayResults, isOver, isSeasonOpen, nextDivision, placeOf, startSeason, tableOf, twistAt } from '../../game/career/season';
import { fameFor, fameOf, fameRank } from '../../game/rpg/fame';
import type { SaveV2, SeasonState } from '../../game/save/schema';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import { seasonDe as t } from '../texts/season.de';

export const entrantName = (id: string): string => (id === PLAYER ? t.you : opponentAt(id, 0).name);

/** Tabelle der laufenden oder letzten Saison. */
export const seasonTable = (season: SeasonState): HTMLElement =>
  h(
    'table',
    { class: 'liga' },
    h('caption', { class: 'sr-only' }, `${t.title}, ${t.divisions[season.division]}`),
    h('thead', {}, h('tr', {}, ...t.head.map((name, i) => h('th', { scope: 'col', 'aria-label': name }, t.short[i])))),
    h(
      'tbody',
      {},
      ...tableOf(season).map(({ id, played, diff, points }, i) =>
        h(
          'tr',
          { class: [id === PLAYER && 'liga__you', season.division < 2 && i < RISERS && 'liga__up'].filter(Boolean).join(' ') || undefined },
          h('td', {}, String(i + 1)),
          h('th', { scope: 'row' }, entrantName(id), season.division < 2 && i < RISERS && h('span', { class: 'sr-only' }, `, ${t.marks.up}`)),
          h('td', {}, String(played)),
          h('td', {}, t.diff(diff)),
          h('td', {}, String(points))
        )
      )
    )
  );

/** Was am letzten Spieltag herauskam, `null` vor dem ersten. */
export const lastResults = (season: SeasonState): HTMLElement | null => {
  const day = season.results.length - 1;
  if (day < 0) return null;
  return h(
    'details',
    { class: 'liga__day' },
    h('summary', {}, t.results(day)),
    h('ul', {}, ...dayResults(season, day).map(({ a, b, legs }) => h('li', {}, h('span', {}, entrantName(a)), h('b', {}, t.score(...legs)), h('span', {}, entrantName(b)))))
  );
};

/** Klasse, Besonderheit und wo man gerade steht. */
export const seasonLines = (season: SeasonState): string[] => {
  const [name, text] = t.twists[twistAt(season.no)];
  return [
    `${t.season(season.no)} · ${name}: ${text}`,
    isOver(season) ? t.standing(placeOf(season), season.division) : t.dayOf(season.results.length, DAYS)
  ];
};

/** Was nach dieser Saison kommt. */
export const comingLine = (season: SeasonState | undefined): string => t.coming(nextDivision(season), twistAt(season ? season.no + 1 : 0));

/** Abschnitt der Karriere. Solange die Liga zu ist, steht dort, wie man hineinkommt. */
export const seasonPart = (app: AppPort, started: () => void): HTMLElement => {
  const { save } = app;
  const { season } = save.career;
  const start = canStartSeason(save) && button(season ? t.again : t.start, () => {
    app.change((next) => void (next.career = startSeason(next.career)));
    started();
  }, 'primary');
  return h(
    'section',
    { class: 'cup season' },
    h('h2', {}, season ? `${t.title}: ${t.divisions[season.division]}` : t.title),
    ...(season ? seasonLines(season) : [isSeasonOpen(save) ? t.intro : t.locked(SEASON_LEVEL)]).map((line) => h('p', { class: 'note' }, line)),
    start && h('p', { class: 'note' }, comingLine(season)),
    start,
    season ? seasonTable(season) : null,
    season ? lastResults(season) : null
  );
};

/** Ruhm, Rang und was bis zum nächsten fehlt. `null`, solange es keinen gibt. */
export const fameCard = (save: SaveV2): HTMLElement | null => {
  const fame = fameOf(save);
  if (fame === 0) return null;
  const rank = fameRank(fame);
  const [from, to] = [fameFor(rank), fameFor(rank + 1)];
  const titles = t.pennants(save.career.season?.titles ?? []);
  return h(
    'div',
    { class: 'fame' },
    h('h3', {}, t.fame.title),
    h('p', {}, h('strong', {}, rank > 0 ? t.fame.name(rank) : t.fame.of(fame)), rank > 0 ? ` · ${t.fame.of(fame)}` : null),
    h('progress', { max: String(to - from), value: String(fame - from), 'aria-label': t.fame.next(to - fame, t.fame.name(rank + 1)) }),
    h('p', { class: 'note' }, t.fame.next(to - fame, t.fame.name(rank + 1))),
    titles && h('p', { class: 'note' }, titles),
    h('p', { class: 'note' }, t.fame.text)
  );
};
