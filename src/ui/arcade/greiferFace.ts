import type { Greifer } from '../../game/arcade/greifer';
import { PLUSH, type PlushId } from '../../game/arcade/plush';
import { arcadeOf, bookGrab } from '../../game/arcade/purse';
import { localDay } from '../../game/systems/day';
import { GreiferView } from '../../game/three/arcade/GreiferView';
import { prefersReducedMotion } from '../a11y/motion';
import { h } from '../dom';
import { LedCanvas } from '../hud/ledCanvas';
import type { AppPort } from '../port';
import { greiferDe as t } from '../texts/greifer.de';
import type { Face } from './face';
import { GreiferDots } from './greiferDots';

/** Bild eines Plüschtiers aus dem Bilderbogen `pluesch.webp`, vier mal drei Felder. */
export const plushPicture = (id: PlushId): HTMLElement => {
  const at = PLUSH_SHEET.indexOf(id);
  const el = h('span', { class: 'plush', role: 'img', 'aria-label': t.toys[id][0] });
  el.style.backgroundPosition = `${((at % 4) / 3) * 100}% ${(Math.floor(at / 4) / 2) * 100}%`;
  return el;
};
/** Reihenfolge wie `TOYS` in tools/blender/pluesch.py. */
const PLUSH_SHEET: readonly PlushId[] = ['krake', 'hai', 'pommes', 'kaktus', 'donut', 'geist', 'hund', 'drache', 'pilz', 'ente', 'zwanzig', 'fledermaus'];

/** Greifautomat: oben die Leuchtanzeige, dahinter der Kasten in 3D. */
export const openGreifer = async (app: AppPort): Promise<Face | null> => {
  app.bar.tune();
  const view = await GreiferView.load();
  if (!view) return null;
  const dots = new GreiferDots();
  dots.calm = view.calm = prefersReducedMotion(app.save.settings.reducedMotion);
  const led = new LedCanvas(dots, 'cab__led');
  return {
    sign: led.el,
    glass: [],
    begin: () => {
      dots.clear();
      view.begin();
    },
    haul: (one) => {
      const { won } = one as Greifer;
      return won.length > 0 ? h('div', { class: 'cab__haul' }, h('p', { class: 'cab__how' }, t.haul(won.length)), ...won.map((id) => h('figure', {}, plushPicture(id), h('figcaption', {}, t.toys[id][0])))) : null;
    },
    fit: (glass) => {
      const box = glass.getBoundingClientRect();
      view.frame({ w: window.innerWidth, h: window.innerHeight, left: box.left + 2, top: box.top + 2, right: box.right - 2, bottom: box.bottom - 2 });
    },
    paint: (one, dtMs, _, isPlaying) => {
      const game = one as Greifer;
      for (const news of game.takeNews()) {
        if (!isPlaying) continue;
        dots.tell(news);
        // Was man hat, hat man: Auch wer jetzt geht, behält sein Tier.
        if (news.id === 'won' || news.id === 'miss') app.change((save) => void (save.arcade = bookGrab(arcadeOf(save, localDay()), news.id === 'won' ? news.toy : null)));
      }
      dots.update(dtMs, game, isPlaying);
      led.paint();
      view.update(game, dtMs);
      app.bar.paint(view);
    },
    dispose: () => view.dispose()
  };
};

/** Wie viele der zwölf man schon hat. */
export const plushCount = (shelf: Partial<Record<PlushId, number>> = {}): number => PLUSH.filter(({ id }) => shelf[id]).length;
