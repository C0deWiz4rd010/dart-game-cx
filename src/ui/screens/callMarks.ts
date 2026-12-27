import type { TargetId } from '../../game/bar/places';
import { callOf, type Call } from '../../game/career/calls';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { barDe } from '../texts/bar.de';
import { seasonDe } from '../texts/season.de';
import { feudDe } from '../texts/feud.de';
import { extrasDe } from '../texts/extras.de';

/** Was jemand dort will, wo man gerade ist. */
export const callAt = (app: AppPort, id: TargetId): Call | null => callOf(app.save, app.bar.site, id);

/** Marken fürs Schild: ein roter Dart für ein Match, ein Bierdeckel für einen Auftrag, mit Ausrufezeichen oder Stand. */
export const marksOf = ({ match, league, errand }: Call): Node[] => [
  ...(match || league ? [h('span', { class: 'call call--match' }, icon('dart'))] : []),
  ...(errand ? [h('span', { class: 'call call--errand' }, errand.n === null ? '!' : `${errand.n}/${errand.target}`)] : [])
];

/** Dasselbe in Worten. */
export const wishesOf = ({ match, league, errand }: Call): string[] => [
  ...(match ? [match.kind === 'cup' ? barDe.calls.cup : match.kind === 'season' ? seasonDe.title : match.kind === 'feud' ? feudDe.title : barDe.calls.career] : []),
  ...(league ? [barDe.calls.league] : []),
  ...(errand ? [`${extrasDe.errands.textOf(errand.id)}${errand.n === null ? '' : ` (${extrasDe.errands.progress(errand.n, errand.target)})`}`] : [])
];
