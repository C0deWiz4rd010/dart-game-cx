import { h } from '../dom';
import type { Router, Screen } from '../router';
import { de } from '../strings.de';

export interface FramedScreen extends Screen {
  /** Bereich, den das Menü frei lässt. Dort zeigt die Szene ihr Motiv. */
  readonly view: HTMLElement;
}

/** Gemeinsamer Rahmen: Tafel mit Kopfzeile und daneben freie Sicht in die Kneipe. */
export const createFrame = (router: Router, name: string, title: string, build: (refresh: () => void) => (Node | null)[], options: { onEnter?: () => void; onLeave?: () => void; root?: boolean; headEnd?: () => Node } = {}): FramedScreen => {
  const body = h('div', { class: 'screen__body' });
  const view = h('div', { class: 'screen__view', 'aria-hidden': 'true' });
  const head = options.root
    ? h('header', { class: 'screen__head screen__head--root' }, h('h1', {}, title))
    : h('header', { class: 'screen__head' }, h('button', { type: 'button', class: 'back', 'aria-label': de.a11y.back, onclick: () => router.back() }, '‹'), h('h1', {}, title));
  const el = h('section', { class: `screen screen--${name}` }, view, h('div', { class: 'screen__panel' }, head, body));
  let end: Node | null = null;
  const refresh = (): void => {
    body.replaceChildren(...build(refresh).filter((node): node is Node => node !== null));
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
      body.scrollTop = 0;
      options.onEnter?.();
    },
    leave: options.onLeave
  };
};
