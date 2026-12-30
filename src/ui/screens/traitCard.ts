import { TRAIT_EFFECT } from '../../game/rpg/gear';
import type { TraitId } from '../../game/rpg/state';
import type { AssistId } from '../../game/throw/assist';
import { effectsOf, idleTrait } from '../../game/throw/dartEffects';
import type { DartStats } from '../../game/throw/dartStats';
import { h } from '../dom';
import { rpgText } from '../texts/rpg';
import { spreadPicture, swayPicture, windowPicture } from './statLens';

const t = rpgText.bench;

/** Sätze zur Wirkung, `step` 0 vor Set-Stufe 9 und 1 danach. Mit den Werten dieses Pfeils und der eingestellten Wurfhilfe. */
export const traitLines = (trait: TraitId, stats: DartStats, assist: AssistId, step: 0 | 1): string[] => {
  const { spreadMm, swayMm, windowMs } = effectsOf(stats, assist);
  const e = TRAIT_EFFECT;
  switch (trait) {
    case 'magnetisch':
      return [t.traitBounce(Math.round(100 * (1 - e.magnetisch.bounce[step])))];
    case 'fruehstarter':
      return [t.traitWindow(windowMs * e.fruehstarter.window[step], windowMs)];
    case 'bullenauge':
      return [t.traitSpread(spreadMm * e.bullenauge.residual[step], spreadMm), t.traitSway(swayMm * e.bullenauge.sway[step], swayMm)];
    case 'doppelnase':
      return [t.traitSpread(spreadMm * e.doppelnase.residual[step], spreadMm), t.traitAgain(swayMm * e.doppelnase.sway[step], swayMm)];
    case 'dauerlaeufer':
      return [t.traitSway(swayMm * e.dauerlaeufer.sway[step], swayMm), t.traitTired(e.dauerlaeufer.tiredMs[step] / 1000)];
    case 'gluecksbringer':
      return [t.traitCoins(e.gluecksbringer.coins[step])];
    default:
      return [t.traitSway(swayMm * e[trait].sway[step], swayMm)];
  }
};

const pictures = (trait: TraitId, stats: DartStats, assist: AssistId, step: 0 | 1): SVGElement[] => {
  const effects = effectsOf(stats, assist);
  const effect = TRAIT_EFFECT[trait] as Partial<Record<'sway' | 'residual' | 'window', readonly [number, number]>>;
  return [
    ...(effect.residual ? [spreadPicture(effects.spreadMm * effect.residual[step], effects.spreadMm)] : []),
    ...(effect.window ? [windowPicture({ ...effects, windowMs: effects.windowMs * effect.window[step] }, effects)] : []),
    ...(effect.sway ? [swayPicture(effects.swayMm * effect.sway[step], effects.swayMm)] : [])
  ];
};

/** Was die gewählte Eigenart in Zahlen und Bildern bewirkt, und was Set-Stufe 9 daraus macht. */
export const traitCard = (trait: TraitId, stats: DartStats, assist: AssistId, better: boolean): HTMLElement => {
  const step = better ? 1 : 0;
  const idle = idleTrait(trait, assist);
  return h(
    'div',
    { class: idle ? 'knack-card knack-card--idle' : 'knack-card' },
    h('div', { class: 'knack-card__pictures', 'aria-hidden': 'true' }, ...pictures(trait, stats, assist, step)),
    h('div', {}, h('strong', {}, t.traitWhen[trait]), ...(idle ? [h('p', {}, t.traitIdle[trait] ?? '')] : traitLines(trait, stats, assist, step).map((line) => h('p', {}, line))), h('small', {}, better ? t.traitBetter : t.traitLater(traitLines(trait, stats, assist, 1).join(', '))))
  );
};
