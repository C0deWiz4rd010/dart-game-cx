import type { LevelProgress } from '../../game/rpg/setLevel';
import { h } from '../dom';
import { rpgDe } from '../texts/rpg.de';

/** Stufe mit Balken bis zur nächsten. */
export const levelBar = ({ level, xp, from, to }: LevelProgress): HTMLElement =>
  h(
    'div',
    { class: 'level' },
    h('strong', {}, rpgDe.level(level)),
    h('progress', { max: to === null ? 1 : to - from, value: to === null ? 1 : xp - from, 'aria-label': rpgDe.level(level) }),
    h('small', {}, to === null ? rpgDe.top : rpgDe.toNext(to - xp, level + 1))
  );
