import type { TargetId } from '../../game/bar/places';
import { SITES, type SiteId } from '../../game/bar/sites';
import { FIGURES, type FigureId } from '../../game/characters/figures';
import { callOf, type Call } from '../../game/career/calls';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { barDe } from '../texts/bar.de';
import { seasonDe } from '../texts/season.de';
import { feudDe } from '../texts/feud.de';
import { extrasDe } from '../texts/extras.de';
import { taleDe } from '../texts/tale.de';
import { picture } from '../picture';

/** Was jemand dort will, wo man gerade ist. */
export const callAt = (app: AppPort, id: TargetId): Call | null => callOf(app.save, app.bar.site, id);

/** Alle, die an einem Ort etwas von einem wollen, auch wenn man gerade woanders ist. */
export const callsAt = (app: AppPort, site: SiteId): Map<TargetId, Call> =>
  new Map([...(Object.keys(FIGURES) as FigureId[]), ...SITES[site].places.map(({ id }) => id)].flatMap((id): [TargetId, Call][] => {
    const call = callOf(app.save, site, id);
    return call ? [[id, call]] : [];
  }));

/** Marken fürs Schild: ein roter Dart für ein Match, ein Bierdeckel für einen Auftrag, mit Ausrufezeichen oder Stand. */
export const marksOf = ({ match, league, errand, tale, side }: Call): Node[] => [
  ...(tale || side ? [h('span', { class: 'call call--tale' }, picture('buch'))] : []),
  ...(match || league ? [h('span', { class: 'call call--match' }, icon('dart'))] : []),
  ...(errand ? [h('span', { class: 'call call--errand' }, errand.n === null ? '!' : `${errand.n}/${errand.target}`)] : [])
];

/** Dasselbe in Worten. */
export const wishesOf = ({ match, league, errand, tale, side }: Call): string[] => [
  ...(side ? [`${taleDe.kind}: ${taleDe.goals[side] ?? ''}`] : []),
  ...(tale ? [`${taleDe.kind}: ${taleDe.goals[tale] ?? taleDe.title}`] : []),
  ...(match ? [match.kind === 'cup' ? barDe.calls.cup : match.kind === 'season' ? seasonDe.title : match.kind === 'feud' ? feudDe.title : barDe.calls.career] : []),
  ...(league ? [barDe.calls.league] : []),
  ...(errand ? [`${extrasDe.errands.textOf(errand.id)}${errand.n === null ? '' : ` (${extrasDe.errands.progress(errand.n, errand.target)})`}`] : [])
];
