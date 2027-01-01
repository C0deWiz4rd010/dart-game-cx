import type { TargetId } from '../../game/bar/places';
import { SITES, type SiteId } from '../../game/bar/sites';
import { FIGURES, type FigureId } from '../../game/characters/figures';
import { callOf, type Call } from '../../game/career/calls';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { barText } from '../texts/bar';
import { seasonText } from '../texts/season';
import { feudText } from '../texts/feud';
import { extrasText } from '../texts/extras';
import { taleText } from '../texts/tale';
import { picture } from '../picture';

/** Was jemand dort will, wo man gerade ist. */
export const callAt = (app: AppPort, id: TargetId): Call | null => callOf(app.save, app.bar.site, id);

/** Alle, die an einem Ort etwas von einem wollen, auch wenn man gerade woanders ist. */
export const callsAt = (app: AppPort, site: SiteId): Map<TargetId, Call> =>
  new Map([...(Object.keys(FIGURES) as FigureId[]), ...SITES[site].places.map(({ id }) => id)].flatMap((id): [TargetId, Call][] => {
    const call = callOf(app.save, site, id);
    if (!call) return [];
    // Einen Auftrag vergibt nur, wer auch da ist.
    const isThere = !(id in FIGURES) || app.bar.folk(site).includes(id as FigureId);
    if (isThere || !call.errand) return [[id, call]];
    return call.match || call.league || call.tale || call.side ? [[id, { ...call, errand: null }]] : [];
  }));

/** Marken fürs Schild: ein roter Dart für ein Match, ein Bierdeckel für einen Auftrag, mit Ausrufezeichen oder Stand. */
export const marksOf = ({ match, league, errand, tale, side }: Call): Node[] => [
  ...(tale || side ? [h('span', { class: 'call call--tale' }, picture('buch'))] : []),
  ...(match || league ? [h('span', { class: 'call call--match' }, icon('dart'))] : []),
  ...(errand ? [h('span', { class: 'call call--errand' }, errand.n === null ? '!' : `${errand.n}/${errand.target}`)] : [])
];

/** Dasselbe in Worten. */
export const wishesOf = ({ match, league, errand, tale, side }: Call): string[] => [
  ...(side ? [`${taleText.kind}: ${taleText.goals[side] ?? ''}`] : []),
  ...(tale ? [`${taleText.kind}: ${taleText.goals[tale] ?? taleText.title}`] : []),
  ...(match ? [match.kind === 'cup' ? barText.calls.cup : match.kind === 'season' ? seasonText.title : match.kind === 'feud' ? feudText.title : barText.calls.career] : []),
  ...(league ? [barText.calls.league] : []),
  ...(errand ? [`${extrasText.errands.textOf(errand.id)}${errand.n === null ? '' : ` (${extrasText.errands.progress(errand.n, errand.target)})`}`] : [])
];
