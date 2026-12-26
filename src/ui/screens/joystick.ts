import { h } from '../dom';

export interface Push {
  /** Je −1 bis 1. */
  ahead: number;
  side: number;
}

/** So weit lässt sich der Knopf schieben, in Bildpunkten. */
const TRAVEL_PX = 38;
/** Kleine Zitterer des Daumens zählen nicht. */
const DEAD = 0.18;

export interface Joystick {
  el: HTMLElement;
  /** Loslassen, etwa wenn eine Karte aufgeht. */
  release(): void;
}

/** Laufen mit dem Daumen. Er hat seinen eigenen Zeiger, der andere Daumen dreht dabei den Blick. */
export const createJoystick = (onPush: (push: Push) => void): Joystick => {
  const knob = h('span', { class: 'joystick__knob' });
  // Für Tastatur und Vorlesen gibt es die Liste „Wohin?“.
  const el = h('div', { class: 'joystick', 'aria-hidden': 'true' }, knob);
  let finger: number | null = null;

  const show = (x: number, y: number): void => void (knob.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
  const release = (): void => {
    if (finger === null) return;
    finger = null;
    el.classList.remove('is-on');
    show(0, 0);
    onPush({ ahead: 0, side: 0 });
  };
  const push = (event: PointerEvent): void => {
    const { left, top, width, height } = el.getBoundingClientRect();
    const [x, y] = [event.clientX - left - width / 2, event.clientY - top - height / 2];
    const far = Math.hypot(x, y);
    const k = far > TRAVEL_PX ? TRAVEL_PX / far : 1;
    show(x * k, y * k);
    const size = Math.min(far / TRAVEL_PX, 1);
    onPush(size < DEAD ? { ahead: 0, side: 0 } : { ahead: (-y / far) * size, side: (x / far) * size });
  };

  el.addEventListener('contextmenu', (event) => event.preventDefault());
  el.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    event.preventDefault();
    finger = event.pointerId;
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      // Der Zeiger ist schon wieder weg.
    }
    el.classList.add('is-on');
    push(event);
  });
  el.addEventListener('pointermove', (event) => {
    if (event.pointerId === finger) push(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    el.addEventListener(type, (event) => {
      if (event.pointerId === finger) release();
    });
  }
  return { el, release };
};
