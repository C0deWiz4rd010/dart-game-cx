import { nerveLevel } from '../../game/ai/nerves';
import { h } from '../dom';
import { icon } from '../icons';
import { pressureText } from '../texts/pressure';

const MOST = 5;

/** Wie nervenstark jemand ist: fünf Herzen und ein Satz dazu. */
export const nerveBadge = (id: string): HTMLElement => {
  const t = pressureText.nerves;
  const level = nerveLevel(id);
  return h(
    'p',
    { class: 'nerves' },
    h('span', {}, t.label),
    h('span', { class: 'nerves__hearts', role: 'img', 'aria-label': t.of(level, MOST) }, ...Array.from({ length: MOST }, (_, i) => h('i', { class: i < level ? 'nerves__on' : undefined }, icon('puls')))),
    h('em', {}, t.special[id] ?? t.levels[level - 1])
  );
};
