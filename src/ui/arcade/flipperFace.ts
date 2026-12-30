import type { Flipper, FlipperNews } from '../../game/arcade/flipper';
import { FlipperView, SPOTS } from '../../game/three/arcade/FlipperView';
import { h } from '../dom';
import { LedCanvas } from '../hud/ledCanvas';
import { prefersReducedMotion } from '../../ui/a11y/motion';
import type { AppPort } from '../port';
import { cabinetText } from '../texts/cabinet';
import type { Face } from './face';
import { FlipperDots } from './flipperDots';

const BURSTS: Partial<Record<FlipperNews['id'], { spot: keyof typeof SPOTS; count: number; tint: string }>> = {
  komet: { spot: 'komet', count: 26, tint: '#ffc23a' }, orbit: { spot: 'orbit', count: 12, tint: '#35d6ff' }, ramp: { spot: 'ramp', count: 14, tint: '#ff4f9e' }, hole: { spot: 'hole', count: 8, tint: '#38dca0' },
  gates: { spot: 'gates', count: 14, tint: '#ffd23d' }, skill: { spot: 'gates', count: 18, tint: '#ffffff' }, jackpot: { spot: 'komet', count: 44, tint: '#ff4f9e' }, done: { spot: 'komet', count: 40, tint: '#38dca0' }
};

/** Flipper von vorn: oben die Leuchtanzeige, dahinter der Tisch in 3D. */
export const openFlipper = async (app: AppPort): Promise<Face | null> => {
  app.bar.tune();
  const view = await FlipperView.load();
  if (!view) return null;
  const dots = new FlipperDots();
  dots.calm = view.calm = prefersReducedMotion(app.save.settings.reducedMotion);
  const led = new LedCanvas(dots, 'cab__led');
  const { flippers } = cabinetText;
  const hints = h('div', { class: 'cab__flips', 'aria-hidden': 'true' }, h('span', {}, flippers.left), h('span', {}, flippers.right));
  return {
    sign: led.el,
    glass: [hints],
    begin: () => dots.clear(),
    fit: (glass) => {
      const box = glass.getBoundingClientRect();
      view.frame({ w: window.innerWidth, h: window.innerHeight, left: box.left + 4, top: box.top + 2, right: box.right - 4, bottom: box.bottom - 4 });
    },
    paint: (one, dtMs, ahead, isPlaying) => {
      const game = one as Flipper;
      for (const news of game.takeNews()) {
        if (!isPlaying) continue;
        dots.tell(news);
        const burst = BURSTS[news.id];
        if (burst) view.burst(SPOTS[burst.spot][0], SPOTS[burst.spot][1], burst.count, burst.tint);
      }
      if (isPlaying && game.pushed) view.nudge(game.pushed);
      hints.classList.toggle('is-pull', game.balls.some(({ on }) => on === 'bahn') && game.skillGate !== null);
      dots.update(dtMs, game, isPlaying);
      led.paint();
      view.update(game, dtMs, ahead);
      app.bar.paint(view);
    },
    dispose: () => view.dispose()
  };
};
