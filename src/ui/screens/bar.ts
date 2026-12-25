import { TapGesture } from '../../game/bar/TapGesture';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { barDe } from '../texts/bar.de';
import type { FramedScreen } from './frame';

/** Solange die Bar nicht fertig ist, kommt man nur mit `?bar` hinein. */
export const barWanted = (): boolean => new URLSearchParams(window.location.search).has('bar');

const KEYS: Record<string, 'up' | 'down' | 'left' | 'right' | 'turnLeft' | 'turnRight'> = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight'
};
/** Ein Zug über das halbe Bild dreht etwa um 65 Grad. */
const TURN_PER_WIDTH = 2.3;
const HINT_MS = 7000;
const FADE_MS = 160;

/** Bildschirm der begehbaren Bar: oben Zurück, der Rest gehört dem Raum. */
export const createBar = (router: Router, app: AppPort): FramedScreen => {
  const gesture = new TapGesture();
  const held = new Set<string>();
  const stage = h('div', { class: 'bar__stage', tabindex: '0', role: 'application', 'aria-label': barDe.stage });
  const hint = h('p', { class: 'bar__hint', role: 'status' });
  // Schon beim Öffnen dunkel, sonst sähe man kurz den Match-Raum.
  const fade = h('div', { class: 'bar__fade is-on', 'aria-hidden': 'true' });
  const el = h(
    'section',
    { class: 'screen screen--bar' },
    stage,
    fade,
    h('header', { class: 'bar__top' }, h('button', { type: 'button', class: 'back', 'aria-label': de.a11y.back, onclick: () => router.back() }, icon('left')), h('h1', { class: 'sr-only' }, barDe.title)),
    hint
  );
  let timer = 0;
  /** Vorher ist nichts zu sehen, also auch nichts anzutippen. */
  let ready = false;

  const steer = (): void => {
    const on = (name: string): number => ([...held].some((code) => KEYS[code] === name) ? 1 : 0);
    app.bar.steer({ ahead: on('up') - on('down'), side: on('right') - on('left'), turn: on('turnRight') - on('turnLeft') });
  };
  const letGo = (): void => {
    gesture.cancel();
    if (held.size === 0) return;
    held.clear();
    steer();
  };
  const quiet = (): void => void hint.classList.remove('is-on');
  const pixel = (event: PointerEvent): { x: number; y: number } => {
    const { left, top } = stage.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };

  stage.addEventListener('contextmenu', (event) => event.preventDefault());
  // Ein Klick soll den Rahmen für die Tastatur nicht einschalten.
  stage.addEventListener('mousedown', (event) => event.preventDefault());
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !ready) return;
    try {
      stage.setPointerCapture(event.pointerId);
    } catch {
      // Der Zeiger ist schon wieder weg.
    }
    gesture.press(event.pointerId, pixel(event), event.timeStamp);
  });
  stage.addEventListener('pointermove', (event) => {
    const by = gesture.move(event.pointerId, pixel(event));
    if (!by) return;
    // Man schiebt den Raum, nicht den Kopf: Ziehen nach rechts holt, was links liegt.
    const k = TURN_PER_WIDTH / Math.min(stage.clientWidth, 620);
    app.bar.turn(by.x * k, by.y * k * 0.7);
  });
  stage.addEventListener('pointerup', (event) => {
    const at = gesture.lift(event.pointerId, pixel(event), event.timeStamp);
    if (!at) return;
    app.bar.tap(at);
    quiet();
  });
  stage.addEventListener('pointercancel', () => gesture.cancel());

  const onKey = (event: KeyboardEvent): void => {
    if (!(event.code in KEYS)) return;
    // Loslassen zählt immer, auch mit gedrückter Strg-Taste. Sonst liefe die Figur von allein weiter.
    if (event.type === 'keyup') held.delete(event.code);
    else {
      if (!ready || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
      held.add(event.code);
      quiet();
    }
    event.preventDefault();
    steer();
  };

  app.bar.onReady = () => {
    ready = true;
    fade.classList.remove('is-on');
    hint.classList.add('is-on');
    timer = window.setTimeout(quiet, HINT_MS);
  };
  app.bar.onJump = (run) => {
    fade.classList.add('is-on');
    window.setTimeout(() => {
      run();
      if (ready) fade.classList.remove('is-on');
    }, FADE_MS);
  };

  return {
    el,
    view: stage,
    enter: () => {
      hint.textContent = window.matchMedia('(pointer: coarse)').matches ? barDe.touch : barDe.mouse;
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      window.addEventListener('blur', letGo);
    },
    leave: () => {
      letGo();
      ready = false;
      fade.classList.add('is-on');
      quiet();
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', letGo);
    }
  };
};
