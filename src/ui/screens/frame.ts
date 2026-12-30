import { adWall } from '../adWall';
import { h } from '../dom';
import { icon } from '../icons';
import { pictureUrl } from '../picture';
import type { Router, Screen } from '../router';
import { strings } from '../strings';

export interface FramedScreen extends Screen {
  /** Bereich, den das Menü frei lässt. Dort zeigt die Szene ihr Motiv. */
  readonly view: HTMLElement;
}

const DOUBLE_TAP_MS = 400;
let backAt = -Infinity;
/** Hier zeigt die Bühne nur Zierde. */
const IDLE_STAGE = new Set(['stats', 'help', 'album', 'credits']);

/** Der Knopf sitzt auf jedem Bildschirm an derselben Stelle. Ein Doppeltipp träfe sonst gleich den nächsten. */
export const backOnce = (router: Router): void => {
  const now = performance.now();
  if (now - backAt < DOUBLE_TAP_MS) return;
  backAt = now;
  router.back();
};

/** Gemeinsamer Rahmen: Tafel mit Kopfzeile und daneben freie Sicht in die Kneipe. */
export const createFrame = (router: Router, name: string, title: string, build: (refresh: () => void) => (Node | null)[], options: { onEnter?: () => void; onLeave?: () => void; root?: boolean; headEnd?: () => Node; stage?: (refresh: () => void) => Node[] } = {}): FramedScreen => {
  const body = h('div', { class: 'screen__body' });
  const view = h('div', { class: 'screen__view', 'aria-hidden': 'true' });
  // Die Startseite trägt ihr Schild über der Bühne statt einer Kopfzeile.
  const head = options.root
    ? h('header', { class: 'marquee' }, h('h1', {}, h('img', { src: pictureUrl('logo'), alt: title, width: 640, height: 660, draggable: false })))
    : h('header', { class: 'screen__head' }, h('button', { type: 'button', class: 'back', 'aria-label': strings.a11y.back, onclick: () => backOnce(router) }, icon('left')), h('h1', {}, title));
  const over = h('div', { class: 'screen__over' });
  const panel = h('div', { class: 'screen__panel' }, !options.root && head, body);
  const el = h('section', { class: `screen screen--${name}` }, view, options.root ? head : null, options.stage ? over : null, panel);
  let end: Node | null = null;
  let wall: HTMLElement | null = null;
  const refresh = (): void => {
    body.replaceChildren(...build(refresh).filter((node): node is Node => node !== null));
    if (options.stage) over.replaceChildren(...options.stage(refresh));
    // Rechts in der Kopfzeile, z. B. der Münzstand.
    end?.parentNode?.removeChild(end);
    end = options.headEnd?.() ?? null;
    if (end) head.append(end);
  };
  return {
    el,
    view,
    enter: () => {
      refresh();
      if (IDLE_STAGE.has(name)) {
        wall?.remove();
        wall = adWall('buehne');
        if (wall) el.append(wall);
      }
      body.scrollTop = 0;
      options.onEnter?.();
    },
    refresh: () => {
      const { scrollTop } = body;
      refresh();
      body.scrollTop = scrollTop;
    },
    leave: options.onLeave
  };
};
