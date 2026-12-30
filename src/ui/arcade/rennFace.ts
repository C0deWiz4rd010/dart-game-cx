import { assetUrl } from '../../i18n/assetUrl';
import { digits } from '../../i18n/lang';
import { FINISH } from '../../game/arcade/rennStrecke';
import type { Rennen } from '../../game/arcade/rennen';
import { arcadeOf } from '../../game/arcade/purse';
import { localDay } from '../../game/systems/day';
import { prefersReducedMotion } from '../a11y/motion';
import { h } from '../dom';
import type { AppPort } from '../port';
import { cabinetText } from '../texts/cabinet';
import { rennenText as t } from '../texts/rennen';
import type { Face } from './face';
import { Pen } from './pen';
import { RennBild } from './rennBild';
import { sharpScreen, type SharpScreen } from './sharpScreen';

const picture = (path: string): Promise<HTMLImageElement | null> => new Promise((done) => {
  const image = new Image();
  image.onload = () => done(image);
  image.onerror = () => done(null);
  image.src = assetUrl(`arcade/${path}`);
});

/** Das Rennen füllt jedes Glas: hochkant viel Himmel, quer viel Straße. */
const sizeFor = (width: number, height: number): readonly [number, number] => {
  const aspect = width / Math.max(height, 1);
  return aspect < 1.15 ? [240, Math.round(Math.min(Math.max(240 / aspect, 200), 420))] : [Math.round(Math.min(208 * aspect, 400)), 208];
};

export const openRennen = async (app: AppPort, title: string): Promise<Face | null> => {
  const sheet = await picture('rennen.webp');
  if (!sheet) return null;
  const canvas = h('canvas', { class: 'cab__screen', role: 'img', 'aria-label': title, tabindex: '-1' });
  const view = new RennBild(sheet);
  view.calm = prefersReducedMotion(app.save.settings.reducedMotion);
  let film: SharpScreen | null = null;
  let pen: Pen | null = null;
  let isBest = false;
  let last: Rennen | null = null;
  return {
    glass: [canvas],
    begin: () => {
      view.begin();
      isBest = false;
    },
    fit: (glass) => {
      const [w, high] = sizeFor(glass.clientWidth, glass.clientHeight);
      if (!pen || pen.w !== w || pen.h !== high) {
        film = sharpScreen(canvas, w, high);
        pen = film && new Pen(film.ink, w, high);
      }
      // Hinter der Ergebniskarte wird nicht mehr gemalt, das neue Maß braucht trotzdem ein Bild.
      if (last && pen) view.paint(pen, last, 0, last.ghostName, false);
      film?.fit(glass.clientWidth, glass.clientHeight);
    },
    verdict: (one) => {
      const game = one as Rennen;
      return [game.at >= FINISH ? t.arrived : isBest ? cabinetText.best : cabinetText.over, cabinetText.points(game.score)];
    },
    haul: (one) => {
      const { at } = one as Rennen;
      const way = at < FINISH && h('p', { class: 'cab__how' }, t.way(digits(at / 1000, 0, 1)));
      return isBest ? h('div', {}, way, h('p', { class: 'cab__goal' }, t.chase)) : way || null;
    },
    paint: (one, dtMs, _, isPlaying) => {
      const game = one as Rennen;
      last = game;
      if (!pen || !film) return;
      for (const news of game.takeNews()) {
        if (!isPlaying) continue;
        view.tell(news);
      }
      view.paint(pen, game, dtMs, game.ghostName, isPlaying);
      film.show();
      if (!isPlaying || !game.over || game.isEasy || game.score <= (arcadeOf(app.save, localDay()).best.rennen ?? 0)) return;
      // Der beste Weg fährt beim nächsten Mal als Geist mit.
      isBest = true;
      app.change((save) => void (save.arcade = { ...arcadeOf(save, localDay()), ghost: [...game.path] }));
    },
    dispose: () => undefined
  };
};
