import type { Ping } from '../../game/arcade/ping';
import { arcadeOf } from '../../game/arcade/purse';
import { localDay } from '../../game/systems/day';
import { prefersReducedMotion } from '../a11y/motion';
import { h } from '../dom';
import { picture } from '../picture';
import type { AppPort } from '../port';
import { cabinetText } from '../texts/cabinet';
import { pingText as t } from '../texts/ping';
import type { Face } from './face';
import { Pen } from './pen';
import { PingBild } from './pingBild';
import { sharpScreen, type SharpScreen } from './sharpScreen';

/** Allein gegen die Geister oder zu zweit an einem Gerät. */
export const pingMenu = (app: AppPort, onChange: () => void): HTMLElement => {
  const isPair = arcadeOf(app.save, localDay()).pair === true;
  const choice = (pair: boolean, label: string, art: 'strikeomat' | 'duell'): HTMLElement =>
    h('button', {
      type: 'button', class: 'cab__mode', 'aria-pressed': String(pair === isPair),
      onclick: () => {
        if (pair === isPair) return;
        app.change((save) => {
          const { pair: _, ...state } = arcadeOf(save, localDay());
          save.arcade = { ...state, ...(pair && { pair: true as const }) };
        });
        app.sound('key');
        const fresh = pingMenu(app, onChange);
        el.replaceWith(fresh);
        fresh.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
        onChange();
      }
    }, picture(art), h('span', {}, label));
  const el = h('div', { class: 'cab__modes', role: 'group', 'aria-label': t.mode }, choice(false, t.alone, 'strikeomat'), choice(true, t.duo, 'duell'), h('small', {}, isPair ? t.duoNote : t.aloneNote));
  return el;
};

const sizeFor = (width: number, height: number): readonly [number, number] => {
  const aspect = width / Math.max(height, 1);
  return aspect < 1 ? [216, Math.round(Math.min(Math.max(216 / aspect, 216), 470))] : [Math.round(Math.min(216 * aspect, 420)), 216];
};

export const openPing = (app: AppPort, title: string): Face => {
  const canvas = h('canvas', { class: 'cab__screen', role: 'img', 'aria-label': title, tabindex: '-1' });
  const view = new PingBild();
  view.calm = prefersReducedMotion(app.save.settings.reducedMotion);
  let film: SharpScreen | null = null;
  let pen: Pen | null = null;
  let last: Ping | null = null;
  const name = app.save.owner.name.slice(0, 9).toLocaleUpperCase('de');
  /** Mitte des Tisches auf dem Bild, wie `PingBild` sie setzt. */
  const middle = (): readonly [number, number] => {
    if (!pen) return [0, 0];
    return [pen.w / 2, pen.w > pen.h * 1.15 ? pen.h / 2 : pen.h - 109 - Math.max((pen.h - 250) * 0.3, 0)];
  };
  return {
    glass: [canvas],
    at: (x, y) => {
      if (!pen) return null;
      const box = canvas.getBoundingClientRect();
      const [mx, my] = middle();
      return { x: ((x - box.left) / box.width) * pen.w - mx, y: ((y - box.top) / box.height) * pen.h - my };
    },
    begin: () => view.begin(),
    fit: (glass) => {
      const [w, high] = sizeFor(glass.clientWidth, glass.clientHeight);
      if (!pen || pen.w !== w || pen.h !== high) {
        film = sharpScreen(canvas, w, high);
        pen = film && new Pen(film.ink, w, high);
      }
      if (last && pen) view.paint(pen, last, 0, name, false);
      film?.fit(glass.clientWidth, glass.clientHeight);
    },
    verdict: (one) => {
      const { forTwo, mine, theirs, score } = one as Ping;
      return forTwo ? [t.won(t.sides[mine > theirs ? 0 : 1]), t.result(mine, theirs)] : [score > 0 && score >= (arcadeOf(app.save, localDay()).best.ping ?? 0) ? cabinetText.best : cabinetText.over, cabinetText.points(score)];
    },
    haul: (one) => {
      const { forTwo, level, ghost } = one as Ping;
      return forTwo ? null : h('p', { class: 'cab__how' }, t.reached(level, t.ghosts[ghost].charAt(0) + t.ghosts[ghost].slice(1).toLocaleLowerCase('de')));
    },
    paint: (one, dtMs, _, isPlaying) => {
      const game = (last = one as Ping);
      if (!pen || !film) return;
      for (const news of game.takeNews()) if (isPlaying) view.tell(news, news.id === 'set' ? game.beaten : game.ghost);
      view.paint(pen, game, dtMs, name, isPlaying);
      film.show();
    },
    dispose: () => undefined
  };
};
