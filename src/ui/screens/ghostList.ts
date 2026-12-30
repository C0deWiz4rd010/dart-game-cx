import { ghostsOf, type Ghost } from '../../game/extras/ghosts';
import { h } from '../dom';
import { formatName } from '../hud/matchView';
import type { AppPort } from '../port';
import { extrasText } from '../texts/extras';

const t = extrasText.ghost;

const resultOf = ({ format, throws, score }: Ghost): string => (format.mode === 'countup' ? t.points(score) : t.darts(throws.length));

/** Der zuletzt entstandene Geist, für den Spiegel in der Kneipe. */
export const latestGhost = (app: AppPort): { key: string; name: string } | null => {
  const [entry] = Object.entries(ghostsOf(app.save)).sort(([, a], [, b]) => b.day.localeCompare(a.day));
  return entry ? { key: entry[0], name: `${formatName(entry[0])}, ${resultOf(entry[1])}` } : null;
};

/** Alle Formate, in denen man gegen sich selbst antreten kann. */
export const ghostList = (app: AppPort): HTMLElement => {
  const ghosts = Object.entries(ghostsOf(app.save)).sort(([a], [b]) => a.localeCompare(b));
  return h(
    'section',
    { class: 'ghosts' },
    h('h2', {}, t.title),
    h('p', { class: 'note' }, ghosts.length > 0 ? t.text : t.none),
    ...ghosts.map(([key, ghost]) => h('button', { type: 'button', class: 'tile', onclick: () => app.playGhost(key), 'aria-label': `${t.go(formatName(key))}, ${resultOf(ghost)}` }, h('strong', {}, formatName(key)), h('small', {}, resultOf(ghost))))
  );
};
