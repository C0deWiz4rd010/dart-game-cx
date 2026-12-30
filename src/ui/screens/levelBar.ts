import type { LevelProgress } from '../../game/rpg/setLevel';
import { h } from '../dom';
import { rpgText } from '../texts/rpg';

/** Stufe mit Balken bis zur nächsten. */
export const levelBar = ({ level, xp, from, to }: LevelProgress): HTMLElement =>
  h(
    'div',
    { class: 'level' },
    h('strong', {}, rpgText.level(level)),
    h('progress', { max: to === null ? 1 : to - from, value: to === null ? 1 : xp - from, 'aria-label': rpgText.level(level) }),
    h('small', {}, to === null ? rpgText.top : rpgText.toNext(to - xp, level + 1))
  );
