import { BAR_PLACES, isPlace, type TargetId } from '../../game/bar/places';
import { layoutSigns, type Sign, type SignSize } from '../../game/bar/signs';
import { TapGesture } from '../../game/bar/TapGesture';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { barDe } from '../texts/bar.de';
import { cardOf, nameOf } from './barCards';
import type { FramedScreen } from './frame';
import type { SetupChoice } from './setup';

/** Mit `?bar` geht es ohne Startseite hinein. */
export const barWanted = (): boolean => new URLSearchParams(window.location.search).has('bar');

const KEYS: Record<string, 'up' | 'down' | 'left' | 'right' | 'turnLeft' | 'turnRight'> = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight'
};
/** Ein Zug über das halbe Bild dreht etwa um 65 Grad. */
const TURN_PER_WIDTH = 2.3;
const HINT_MS = 7000;
const FADE_MS = 160;
/** Höhe der Kopfleiste. Darunter beginnen die Schilder. */
const TOP_PX = 62;

/** Bildschirm der begehbaren Bar: oben die Leiste, unten die Karte zu dem, wovor man steht, der Rest gehört dem Raum. */
export const createBar = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  const gesture = new TapGesture();
  const held = new Set<string>();
  const stage = h('div', { class: 'bar__stage', tabindex: '0', role: 'application', 'aria-label': barDe.stage });
  const hint = h('p', { class: 'bar__hint', role: 'status' });
  // Schon beim Öffnen dunkel, sonst sähe man kurz den Match-Raum.
  const fade = h('div', { class: 'bar__fade is-on', 'aria-hidden': 'true' });
  const signs = h('div', { class: 'bar__signs', 'aria-hidden': 'true' });
  const panel = h('section', { class: 'card bar__card', role: 'dialog', 'aria-labelledby': 'bar-card', hidden: true });
  const use = h('button', { type: 'button', class: 'bar__use', hidden: true, onclick: () => near && openCard(near) });
  const round = (id: 'gear' | 'help', label: string, run: () => void): HTMLElement => h('button', { type: 'button', class: 'round', 'aria-label': label, title: label, onclick: run }, icon(id));
  const where = h('button', { type: 'button', class: 'bar__where', onclick: () => ready && openList() }, barDe.where);
  const el = h(
    'section',
    { class: 'screen screen--bar' },
    stage,
    signs,
    fade,
    h(
      'header',
      { class: 'bar__top' },
      h('button', { type: 'button', class: 'back', 'aria-label': de.a11y.back, onclick: () => router.back() }, icon('left')),
      h('h1', { class: 'sr-only' }, barDe.title),
      where,
      round('gear', de.nav.settings, () => router.go('settings')),
      round('help', de.nav.help, () => router.go('help'))
    ),
    hint,
    use,
    panel
  );
  let timer = 0;
  /** Vorher ist nichts zu sehen, also auch nichts anzutippen. */
  let ready = false;
  let near: TargetId | null = null;
  /** Was die Karte gerade zeigt. */
  let shown: TargetId | 'liste' | null = null;
  const boards = new Map<TargetId, { el: HTMLElement; size: SignSize }>();

  const hide = (): void => {
    if (!shown) return;
    const inside = panel.contains(document.activeElement);
    shown = null;
    panel.hidden = true;
    app.bar.cover(0, 0);
    if (inside) stage.focus({ preventScroll: true });
  };
  /** Die Zurück-Taste schließt die Karte, deshalb geht jedes Schließen über sie. */
  const close = (): void => {
    if (!shown) return;
    hide();
    router.back();
  };
  const show = (what: TargetId | 'liste', title: string, note: string, content: (Node | null)[]): void => {
    shown = what;
    quiet();
    panel.replaceChildren(
      h('button', { type: 'button', class: 'bar__close', 'aria-label': barDe.close, onclick: close }, '×'),
      h('h2', { id: 'bar-card' }, title, note !== '' && h('small', {}, note)),
      ...content.filter((node) => node !== null)
    );
    panel.hidden = false;
    panel.scrollTop = 0;
    if (stage.clientWidth > stage.clientHeight) app.bar.cover(panel.offsetWidth, 0);
    else app.bar.cover(0, panel.offsetHeight);
    router.cover(hide);
    panel.querySelector<HTMLElement>('.primary, .bar__goal')?.focus({ preventScroll: true });
  };
  const openCard = (id: TargetId): void => {
    const { title, note = '', says, text, extra = [], actions } = cardOf(id, { app, router, choice, again: () => openCard(id) });
    show(id, title, note, [
      says ? h('p', { class: 'bar__says' }, `„${says}“`) : null,
      text ? h('p', {}, text) : null,
      ...extra,
      h(
        'div',
        { class: actions.length > 2 ? 'bar__actions bar__actions--many' : 'bar__actions' },
        ...actions.map((action, i) => h('button', { type: 'button', class: i === 0 ? 'primary' : 'ghost', onclick: action.run }, h('strong', {}, action.label), action.text !== undefined && h('span', {}, action.text)))
      )
    ]);
  };
  const openList = (): void => {
    const goals = (title: string, ids: readonly TargetId[]): Node[] => [
      h('h3', {}, title),
      h('div', { class: 'bar__goals' }, ...ids.map((id) => h('button', { type: 'button', class: 'bar__goal', onclick: () => {
        close();
        app.bar.visit(id);
      } }, nameOf(id))))
    ];
    show('liste', barDe.where, barDe.whereText, [...goals(barDe.things, BAR_PLACES.map(({ id }) => id)), ...goals(barDe.guests, app.bar.present)]);
  };

  const boardOf = (id: TargetId): { el: HTMLElement; size: SignSize } => {
    let board = boards.get(id);
    if (!board) {
      const plate = h('span', { class: isPlace(id) ? 'bar__sign' : 'bar__sign bar__sign--guest' }, nameOf(id));
      signs.append(plate);
      board = { el: plate, size: { w: plate.offsetWidth, h: plate.offsetHeight } };
      boards.set(id, board);
    }
    return board;
  };
  const hang = (list: readonly Sign[]): void => {
    const view = { w: stage.clientWidth, h: stage.clientHeight, top: TOP_PX };
    const seen = new Map(layoutSigns(list, (id) => boardOf(id).size, view, near).map((sign) => [sign.id, sign]));
    for (const [id, { el: plate }] of boards) {
      const sign = seen.get(id);
      plate.classList.toggle('is-on', sign !== undefined);
      if (sign) plate.style.transform = `translate(${sign.left.toFixed(1)}px, ${sign.top.toFixed(1)}px)`;
    }
  };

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
    close();
    app.bar.tap(at);
    quiet();
  });
  stage.addEventListener('pointercancel', () => gesture.cancel());

  const onKey = (event: KeyboardEvent): void => {
    if (event.type === 'keydown' && event.code === 'Enter' && document.activeElement === stage && near && ready && !event.repeat) {
      event.preventDefault();
      return openCard(near);
    }
    if (!(event.code in KEYS)) return;
    // Loslassen zählt immer, auch mit gedrückter Strg-Taste. Sonst liefe die Figur von allein weiter.
    if (event.type === 'keyup') held.delete(event.code);
    else {
      if (!ready || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
      // Pfeiltasten gehören der Karte, solange sie den Fokus hat.
      if (panel.contains(document.activeElement) && event.code.startsWith('Arrow')) return;
      close();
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
  app.bar.onArrive = openCard;
  app.bar.onSigns = (list, now) => {
    if (now !== near) {
      near = now;
      use.textContent = now ? nameOf(now) : '';
    }
    use.hidden = !ready || near === null || shown !== null;
    hang(ready ? list : []);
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
      hide();
      fade.classList.add('is-on');
      quiet();
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', letGo);
    }
  };
};
