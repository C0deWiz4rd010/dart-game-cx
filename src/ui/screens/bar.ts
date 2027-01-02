import type { MachineId } from '../../game/arcade/core';
import type { DecorId } from '../../game/bar/decor';
import { turnOf } from '../../game/bar/camera';
import { isPlace, type CardId, type TargetId } from '../../game/bar/places';
import type { Call } from '../../game/career/calls';
import { FIGURES, type FigureId } from '../../game/characters/figures';
import { layoutSigns, type Sign, type SignSize } from '../../game/bar/signs';
import { TapGesture } from '../../game/bar/TapGesture';
import { isControl } from '../a11y/keys';
import { softly } from './goods';
import { isNightOpen } from '../../game/career/night';
import { button, h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { coinChip, picture } from '../picture';
import { stressed } from '../stress';
import { noteBoard } from './errandCard';
import { extrasText } from '../texts/extras';
import { taleExtra as extra } from '../texts/taleExtra';
import { barText } from '../texts/bar';
import { careerText } from '../texts/career';
import { callAt, marksOf } from './callMarks';
import { memoryText } from '../texts/memory';
import { cardOf, nameOf, shopItems, tentPlay, type BarAction, type BarCard } from './barCards';
import { planCard } from './planCard';
import { planText } from '../texts/plan';
import { backOnce, type StagedScreen } from './frame';
import { createJoystick, type Push } from './joystick';
import { hangCurtain, nowShowing } from '../tale/go';
import { createPlayer, type ScenePlayer } from '../tale/player';
import { prefersReducedMotion } from '../a11y/motion';
import type { SetupChoice } from './setup';
import { quoted } from '../../i18n/lang';

/** Mit `?bar` geht es ohne Startseite hinein. */
export const barWanted = (): boolean => new URLSearchParams(window.location.search).has('bar');

const KEYS: Record<string, 'up' | 'down' | 'left' | 'right' | 'turnLeft' | 'turnRight'> = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight'
};
/** Maustasten: links geht und dreht, Mitte und rechts drehen nur. */
const BUTTON = { left: 0, middle: 1, right: 2 };
const STICK_TURN = 0.45;
/** Eine Raste des Mausrads (100 Bildpunkte) ändert den Abstand um etwa 14 Prozent. Ein Touchpad schickt viele kleine Schritte. */
const ZOOM_PER_PX = 0.0013;
const ZOOM_MOST = 0.14;
/** Firefox zählt in Zeilen statt in Bildpunkten. */
const LINE_PX = 33;
/** So lange und so nah zählt ein zweiter Klick noch zum ersten. */
const DOUBLE_MS = 400;
const DOUBLE_PX = 24;
const HINT_MS = 7000;
const FADE_MS = 160;

/** Matches, Freundschaftsspiele und Aufträge bekommen Bild und Farbe, alles andere ist ein kleines Schild, mit Bild oder ohne. */
const actionButton = ({ label, text, kind, picture: image, gain, price, run }: BarAction, i: number): HTMLElement =>
  kind
    ? h('button', { type: 'button', class: `deal deal--${kind}`, onclick: run },
      image ? picture(image) : h('span', { class: 'call call--errand', 'aria-hidden': 'true' }, '!'),
      h('strong', {}, label),
      text !== undefined && h('span', { class: 'deal__text' }, ...(kind === 'errand' ? stressed(text) : [text])),
      gain !== undefined && h('span', { class: 'deal__gain' }, picture('muenze'), h('span', { 'aria-hidden': 'true' }, `+${gain}`), h('span', { class: 'sr-only' }, careerText.coins(gain))))
    : image && i > 0 ? h('button', { type: 'button', class: 'offer', onclick: run },
      h('span', { class: 'offer__image' }, picture(image), price !== undefined && h('span', { class: 'offer__price' }, picture('muenze'), h('span', { 'aria-hidden': 'true' }, String(price)), h('span', { class: 'sr-only' }, `${careerText.coins(price)}, `))),
      h('strong', {}, label),
      text !== undefined && h('span', { class: 'offer__text' }, text))
    : h('button', { type: 'button', class: i === 0 ? 'primary' : 'ghost', onclick: run }, h('strong', {}, label), text !== undefined && h('span', {}, text));

const MOST_LINES = 3;
/** Ein Spruch braucht höchstens drei Zeilen. Lange bekommen erst kleinere Schrift, dann die ganze Breite, und der Stand rückt darunter. */
export const fitTalk = (card: HTMLElement): void => {
  const row = card.querySelector<HTMLElement>('.meet__talk');
  const words = row?.querySelector<HTMLElement>('.meet__says > span');
  if (!row || !words) return;
  const isLong = (): boolean => words.offsetHeight > parseFloat(getComputedStyle(words).lineHeight) * (MOST_LINES + 0.5);
  row.classList.remove('meet__talk--small', 'meet__talk--wide');
  for (const step of ['meet__talk--small', 'meet__talk--wide']) if (isLong()) row.classList.add(step);
};

/** Was jemand sagt, daneben auf Schiefer, wie es zwischen euch steht, darunter, wie er spielt. */
const talk = ({ won, lost }: NonNullable<BarCard['person']>, says?: string, text = '', isTask = false): (HTMLElement | null)[] => {
  const score = won + lost > 0 && h('p', { class: 'meet__slate meet__score' },
    h('span', { class: 'sr-only' }, memoryText.tally(won, lost)),
    h('b', { 'aria-hidden': 'true' }, String(won), h('i', {}, memoryText.versus), String(lost)),
    h('small', { 'aria-hidden': 'true' }, memoryText.side(won, lost)));
  return [
    says || score ? h('div', { class: 'meet__talk' }, says ? h('p', { class: 'meet__says' }, h('span', {}, ...(isTask ? stressed(quoted(says)) : [quoted(says)]))) : null, score) : null,
    text === '' ? null : h('p', { class: 'meet__slate' }, ...(isTask ? stressed(text) : [text]))
  ];
};

/** Bildschirm der begehbaren Bar: oben die Leiste, unten die Karte zu dem, wovor man steht, der Rest gehört dem Raum. */
export const createBar = (router: Router, app: AppPort, choice: SetupChoice): StagedScreen => {
  const gesture = new TapGesture();
  const held = new Set<string>();
  const stage = h('div', { class: 'bar__stage', tabindex: '0', role: 'application' });
  const hint = h('p', { class: 'bar__hint', role: 'status' });
  // Schon beim Öffnen dunkel, sonst sähe man kurz den Match-Raum.
  const fade = h('div', { class: 'bar__fade is-on', 'aria-hidden': 'true' });
  const signs = h('div', { class: 'bar__signs', 'aria-hidden': 'true' });
  const panel = h('section', { class: 'card bar__card', role: 'dialog', 'aria-labelledby': 'bar-card', hidden: true, tabIndex: -1 });
  const use = h('button', { type: 'button', class: 'bar__use', hidden: true, onclick: () => useIt() });
  /** Dieselben Schilder an der Messingstange wie auf der Startseite. */
  const sign = (image: Node, label: string, run: () => void): HTMLElement => h('button', { type: 'button', class: 'hang', 'aria-label': label, title: label, onclick: run }, picture('haengeschild'), image);
  const where = h('button', { type: 'button', class: 'bar__where', onclick: () => ready && !walking && openList() }, h('span', {}, barText.where));
  const title = h('h1', { class: 'sr-only' });
  let push: Push = { ahead: 0, side: 0, run: false };
  const stick = createJoystick((next) => {
    push = next;
    if (next.ahead !== 0 || next.side !== 0) quiet();
    steer();
  });
  const top = h(
    'header',
    { class: 'bar__top' },
    sign(icon('left'), strings.a11y.back, () => backOnce(router)),
    title,
    where,
    sign(picture('zahnrad'), strings.nav.settings, () => router.go('settings')),
    sign(picture('frage'), strings.nav.help, () => router.go('help'))
  );
  /** Was hier für die Geschichte zu finden ist. Wer nichts findet, tippt darauf und wird hingeführt. */
  const clue = h('button', { type: 'button', class: 'bar__clue', hidden: true, onclick: () => ready && !walking && app.bar.seekClue() });
  let clueId = '';
  const el = h(
    'section',
    { class: 'screen screen--bar' },
    stage,
    signs,
    fade,
    top,
    clue,
    hint,
    stick.el,
    use,
    panel
  );
  let timer = 0;
  let leaving = 0;
  let hinted = false;
  /** Vorher ist nichts zu sehen, also auch nichts anzutippen. */
  let ready = false;
  /** Der Gegner geht gerade mit zur Scheibe. */
  let walking = false;
  let near: TargetId | null = null;
  /** Vor einem liegt ein Bierdeckel. Der geht vor, er ist ja gleich weg. */
  let mat = false;
  /** Man kommt an den Kater heran. */
  let cat = false;
  const useIt = (): void => {
    if (mat) app.bar.pick();
    else if (cat) app.bar.pet();
    else if (near) address(near);
  };
  /** Was die Karte gerade zeigt. */
  let shown: CardId | null = null;
  const view = { w: 0, h: 0, top: 0 };
  const boards = new Map<TargetId, { el: HTMLElement; size: SignSize; key: string }>();
  /** Wer hier gerade etwas von einem will. */
  const calls = new Map<TargetId, Call>();
  /** Nach jeder Karte und jedem Ortswechsel neu, dazwischen ändert sich daran nichts. */
  const listen = (): void => {
    calls.clear();
    for (const id of [...(Object.keys(FIGURES) as FigureId[]), ...app.bar.places]) {
      const call = callAt(app, id);
      if (call) calls.set(id, call);
    }
    app.bar.call(new Set(calls.keys()));
  };

  /** Liegt unten noch etwas, läuft die Karte dort weich aus. */
  const hintMore = (): void => void panel.classList.toggle('has-more', panel.scrollHeight - panel.clientHeight - panel.scrollTop > 12 && panel.querySelector('.meet__plate') !== null);
  panel.addEventListener('scroll', hintMore, { passive: true });
  /** Maße des Bildes und was die Karte davon verdeckt. Nach dem Drehen des Handys gilt beides neu. */
  const measure = (): void => {
    Object.assign(view, { w: stage.clientWidth, h: stage.clientHeight, top: top.offsetTop + top.offsetHeight + 6 });
    // Der Lageplan füllt fast das ganze Bild, da hilft kein Rücken.
    if (!shown || shown === 'liste') app.bar.cover(0, 0);
    else if (view.w > view.h) app.bar.cover(panel.offsetWidth, 0);
    else app.bar.cover(0, panel.offsetHeight);
    hintMore();
  };
  const sizes = new ResizeObserver(measure);
  let shownAt = -Infinity;
  /** Letzter Druck auf Knopf oder Karte. */
  let pressed = { x: 0, y: 0, t: -Infinity };
  el.addEventListener('pointerdown', ({ target, clientX, clientY }) => {
    if (target !== stage) pressed = { x: clientX, y: clientY, t: performance.now() };
  }, { capture: true });
  /** Der zweite Klick eines Doppelklicks: Wo eben noch ein Knopf war, ist jetzt schon der Raum. */
  const isEcho = ({ clientX, clientY }: PointerEvent): boolean =>
    performance.now() - pressed.t < DOUBLE_MS && Math.hypot(clientX - pressed.x, clientY - pressed.y) < DOUBLE_PX;
  // Der zweite Klick eines Doppelklicks soll nicht treffen, was erst mit dem ersten erschienen ist.
  panel.addEventListener('click', (event) => {
    if (event.detail > 1 && performance.now() - shownAt < DOUBLE_MS) event.stopPropagation();
  }, { capture: true });
  const hide = (): void => {
    if (!shown) return;
    const inside = quit !== null || panel.contains(document.activeElement);
    quit?.();
    quit = null;
    app.bar.rest(false);
    shown = null;
    panel.hidden = true;
    listen();
    measure();
    app.bar.attend(null);
    if (inside) stage.focus({ preventScroll: true });
  };
  /** Die Karte liegt im Verlauf des Browsers, damit die Zurück-Taste sie schließt. */
  const close = (): void => {
    if (!shown) return;
    hide();
    router.uncover();
  };
  const show = (what: CardId, title: string, note: string, content: (Node | null)[], role?: string): void => {
    // Sonst liefe die Figur hinter der Karte weiter.
    letGo();
    shown = what;
    panel.classList.toggle('bar__card--plan', what === 'liste');
    panel.classList.toggle('bar__card--strike', what === 'strikeomat');
    panel.classList.toggle('bar__card--nacht', what === 'plane' && isNightOpen(app.save));
    shownAt = performance.now();
    app.bar.attend(what);
    quiet();
    panel.replaceChildren(
      h('button', { type: 'button', class: 'bar__close', 'aria-label': barText.close, onclick: close }, icon('close')),
      role === undefined ? h('h2', { id: 'bar-card' }, softly(title), note !== '' && h('small', {}, note)) : h('header', { class: 'meet__plate' }, h('h2', { id: 'bar-card' }, softly(title)), role !== '' && h('small', {}, role)),
      ...content.filter((node) => node !== null)
    );
    panel.hidden = false;
    panel.scrollTop = 0;
    fitTalk(panel);
    measure();
    router.cover(hide);
    (panel.querySelector<HTMLElement>('.primary, .plan__pin, .bar__shop button') ?? panel).focus({ preventScroll: true });
  };
  /** Wie ein Tipp darauf, nur ohne Weg: Die Figur wendet sich hin, dann geht die Karte auf. */
  const address = (id: TargetId): void => {
    letGo();
    app.bar.address(id);
  };
  /** Schließt den Automaten, an dem man gerade spielt. */
  let quit: (() => void) | null = null;
  const openMachine = async (id: TargetId & MachineId): Promise<void> => {
    letGo();
    const { openCabinet } = await import('../arcade/cabinet');
    if (shown || walking || !ready) return;
    shown = id;
    app.bar.attend(id);
    app.bar.rest(true);
    quiet();
    quit = openCabinet(app, id, el, close);
    router.cover(hide);
  };
  const openCard = (id: TargetId): void => {
    const { title, note = '', person, says, text, isTask, extra = [], after = null, actions, isQuiz, machine } = cardOf(id, { app, router, choice, again: () => openCard(id), shop: openShop, goals: openGoals, travel: (site) => leaveFor(() => app.bar.travel(site)), startCup: () => leaveFor(() => app.bar.startCup()), wave: () => {
      close();
      app.bar.wave();
    }, parade: () => {
      close();
      app.bar.parade();
    }, unveil: () => {
      close();
      app.bar.unveil();
      // Sonst stünde auf dem Knopf noch der alte Name.
      near = null;
      listen();
    }, visit: (id) => {
      close();
      app.bar.visit(id);
    } });
    if (machine) return void openMachine(machine);
    show(id, title, note, [
      ...(person ? talk(person, says, text, isTask) : [says ? h('p', { class: 'bar__says' }, quoted(says)) : null, text ? h('p', {}, text) : null]),
      ...extra,
      actions.length > 0 ? h(
        'div',
        { class: isQuiz ? 'bar__actions' : actions.filter(({ kind }) => !kind).length > 2 || (actions.length > 2 && actions[0].kind) ? 'bar__actions bar__actions--many' : 'bar__actions' },
        ...actions.map((action, i) => actionButton(action, isQuiz ? 1 : i))
      ) : null,
      after
    ], person?.role);
  };
  /** Erst wird es dunkel, dann wechselt der Raum. `onReady` macht wieder hell. */
  const leaveFor = (go: () => void): void => {
    close();
    letGo();
    ready = false;
    fade.classList.add('is-on');
    leaving = window.setTimeout(() => {
      go();
      arrive();
    }, FADE_MS);
  };
  /** Spielt eine Szene der Geschichte, gehört der Raum ihr. */
  let player: ScenePlayer | null = null;
  const arriveScene = (): void => {
    player?.close();
    const showing = app.bar.scene && nowShowing();
    player = showing ? createPlayer(app, router, showing, prefersReducedMotion(app.save.settings.reducedMotion)) : null;
    el.classList.toggle('is-tale', player !== null);
    if (player) top.before(player.el);
  };
  /** Schilder und Überschrift gehören zum Ort. In der Halle heißen dieselben Figuren anders. */
  const arrive = (): void => {
    title.textContent = barText.sites[app.bar.site];
    stage.setAttribute('aria-label', `${barText.sites[app.bar.site]}. ${barText.stage}`);
    for (const { el: plate } of boards.values()) plate.remove();
    boards.clear();
    // Sonst behielte der Knopf den Namen des vorigen Gegners, wenn der nächste dieselbe Figur hat.
    near = null;
    mat = false;
    use.hidden = true;
    arriveScene();
    clueId = '';
    listen();
  };
  /** Nach dem Kauf steht man vor dem neuen Stück. */
  const openShop = (): void => {
    const visit = (run: () => void) => (): void => {
      close();
      run();
    };
    const buy = (id: DecorId): void => {
      visit(() => app.bar.furnish(id))();
      say(barText.shop.done(barText.shop.decor[id][0]));
    };
    show('laden', barText.shop.title, barText.shop.text, [coinChip(app.save.wallet.coins), shopItems(app, buy, (id) => visit(() => app.bar.look(id))())]);
  };
  /** Kalles Tafel ist groß, darum bekommt sie die ganze Karte. */
  const openGoals = (): void => show('kalle', extrasText.errands.board, '', [noteBoard(app, openGoals), button(strings.a11y.back, () => openCard('kalle'), 'ghost')]);
  const marksFor = (id: TargetId): Node[] => {
    const call = calls.get(id);
    return call ? marksOf(call) : [];
  };
  const openList = (): void => {
    listen();
    // Sonst ginge bei der Ankunft eine Karte auf, wo eben noch die Liste war.
    app.bar.halt();
    show('liste', barText.where, planText.text, [planCard({ app, calls, go: (id, now) => {
      close();
      if (now) app.bar.visit(id);
      else app.bar.approach(id);
    }, travel: (site) => leaveFor(() => app.bar.travel(site)), tent: tentPlay({ app, choice, close }) })]);
  };

  const boardOf = (id: TargetId): { el: HTMLElement; size: SignSize } => {
    const key = nameOf(app, id) + JSON.stringify(calls.get(id)?.errand ?? null) + String(Boolean(calls.get(id)?.match ?? calls.get(id)?.league) + (calls.get(id)?.tale ?? '') + (calls.get(id)?.side ?? ''));
    const old = boards.get(id);
    if (old?.key === key) return old;
    // Mit den Zeichen ändert sich auch die Größe.
    const plate = old?.el ?? h('span', { class: isPlace(id) ? 'bar__sign' : 'bar__sign bar__sign--guest' });
    plate.replaceChildren(nameOf(app, id), ...marksFor(id));
    if (!old) signs.append(plate);
    const board = { el: plate, size: { w: plate.offsetWidth, h: plate.offsetHeight }, key };
    boards.set(id, board);
    return board;
  };
  const bubble = h('span', { class: 'bar__sign bar__sign--says' });
  let spoken = { text: '', size: { w: 0, h: 0 } };
  signs.append(bubble);
  const sizeOf = ({ id, says }: Sign): SignSize => {
    if (says === undefined) return boardOf(id).size;
    if (says !== spoken.text) {
      bubble.textContent = says;
      spoken = { text: says, size: { w: bubble.offsetWidth, h: bubble.offsetHeight } };
    }
    return spoken.size;
  };
  /** Wo die Schilder gerade hängen, damit man sie auch antippen kann. */
  let hung: { id: TargetId; left: number; top: number; size: SignSize }[] = [];
  const signAt = ({ x, y }: { x: number; y: number }): TargetId | null =>
    hung.find(({ left, top: y0, size }) => x >= left - 6 && x <= left + size.w + 6 && y >= y0 - 6 && y <= y0 + size.h + 6)?.id ?? null;
  const hang = (list: readonly Sign[]): void => {
    const seen = new Map(layoutSigns(list, sizeOf, view, near).map((sign) => [sign.id, sign]));
    const speaker = list.find(({ says }) => says !== undefined)?.id;
    hung = [...seen.values()].map((sign) => ({ ...sign, size: sign.id === speaker ? spoken.size : boardOf(sign.id).size }));
    const plates: [HTMLElement, TargetId | undefined][] = [...boards].map(([id, { el: plate }]) => [plate, id === speaker ? undefined : id]);
    for (const [plate, id] of [...plates, [bubble, speaker] as const]) {
      const sign = id && seen.get(id);
      plate.classList.toggle('is-on', Boolean(sign));
      if (sign) plate.style.transform = `translate(${sign.left.toFixed(1)}px, ${sign.top.toFixed(1)}px)`;
    }
  };

  /** Die Umschalttaste ist gedrückt. */
  let running = false;
  const steer = (): void => {
    const on = (name: string): number => ([...held].some((code) => KEYS[code] === name) ? 1 : 0);
    // Mit nur einem Daumen dreht sich der Blick beim Seitwärtsgehen langsam mit.
    app.bar.steer({ ahead: on('up') - on('down') + push.ahead, side: on('right') - on('left') + push.side, turn: on('turnRight') - on('turnLeft') + push.side * STICK_TURN, run: running || push.run });
  };
  const letGo = (): void => {
    gesture.cancel();
    stage.classList.remove('is-dragging');
    stick.release();
    running = false;
    if (held.size === 0) return;
    held.clear();
    steer();
  };
  /** Eine Nachricht bleibt stehen, auch wenn man gerade vor etwas Neuem ankommt. */
  let saying = false;
  const say = (text: string): void => {
    window.clearTimeout(timer);
    hint.textContent = text;
    hint.classList.add('is-on');
    saying = true;
    timer = window.setTimeout(quiet, HINT_MS);
  };
  const quiet = (): void => {
    saying = false;
    hint.classList.remove('is-on');
  };
  const pixel = (event: PointerEvent): { x: number; y: number } => {
    const { left, top } = stage.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };

  let pressedWith = BUTTON.left;
  stage.addEventListener('contextmenu', (event) => event.preventDefault());
  // Ein Klick soll den Rahmen für die Tastatur nicht einschalten, die mittlere Taste nicht das Rollen des Browsers.
  stage.addEventListener('mousedown', (event) => event.preventDefault());
  stage.addEventListener('pointerdown', (event) => {
    if (!Object.values(BUTTON).includes(event.button) || !ready || isEcho(event)) return;
    pressedWith = event.button;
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
    stage.classList.add('is-dragging');
    const { yaw, pitch } = turnOf(by, stage.clientWidth, app.save.settings);
    app.bar.turn(yaw, pitch);
  });
  stage.addEventListener('pointerup', (event) => {
    const at = gesture.lift(event.pointerId, pixel(event), event.timeStamp);
    stage.classList.remove('is-dragging');
    if (at && pressedWith === BUTTON.middle) app.bar.center();
    if (!at || pressedWith !== BUTTON.left) return;
    close();
    const sign = walking ? null : signAt(at);
    if (sign) app.bar.approach(sign);
    else app.bar.tap(at);
    quiet();
  });
  stage.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (!ready || event.deltaY === 0) return;
    const by = event.deltaY * (event.deltaMode === 0 ? 1 : LINE_PX) * ZOOM_PER_PX;
    app.bar.zoom(Math.exp(Math.min(Math.max(by, -ZOOM_MOST), ZOOM_MOST)));
  }, { passive: false });
  stage.addEventListener('pointercancel', () => {
    gesture.cancel();
    stage.classList.remove('is-dragging');
  });

  const onKey = (event: KeyboardEvent): void => {
    if (player) return void (ready && player.key(event));
    // Am Automaten gehören alle Tasten dem Spiel.
    if (quit) return;
    // Wer Enter hält, soll eine Karte öffnen und nicht gleich ihren Knopf drücken.
    if (event.code === 'Enter' && event.repeat) return event.preventDefault();
    if (walking && !isControl(event.target) && event.type === 'keydown' && ['Enter', 'Space'].includes(event.code) && !event.repeat) {
      event.preventDefault();
      return app.bar.hurry();
    }
    if (event.key === 'Shift') {
      running = event.type === 'keydown';
      return steer();
    }
    const uses = event.code === 'KeyE' || (event.code === 'Enter' && !isControl(event.target));
    if (event.type === 'keydown' && uses && (near || mat || cat) && ready && !shown && !walking && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      return useIt();
    }
    if (event.code === 'KeyR' && event.type === 'keydown' && !event.repeat && ready && !event.ctrlKey && !event.altKey && !event.metaKey && !document.querySelector('dialog[open]')) return app.bar.center();
    if (!(event.code in KEYS)) return;
    // Loslassen zählt immer, auch mit gedrückter Strg-Taste. Sonst liefe die Figur von allein weiter.
    if (event.type === 'keyup') held.delete(event.code);
    else {
      if (!ready || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
      // Pfeiltasten gehören der Karte, solange sie den Fokus hat.
      if (panel.contains(document.activeElement) && event.code.startsWith('Arrow')) return;
      // Eine weiter gehaltene Taste darf die Karte nicht wieder schließen, die gerade aufging. Erst neu drücken zählt.
      if (event.repeat && !held.has(event.code)) return event.preventDefault();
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
    if (player) return player.start();
    // Die Bedienung einmal zu erklären genügt.
    if (hinted) return;
    hinted = true;
    hint.classList.add('is-on');
    timer = window.setTimeout(quiet, HINT_MS);
  };
  app.bar.onArrive = openCard;
  app.bar.onDuel = () => {
    hide();
    walking = true;
    hint.textContent = barText.skip;
    hint.classList.add('is-on');
    window.clearTimeout(timer);
    router.cover(() => {
      walking = false;
      quiet();
      app.bar.stay();
    });
  };
  app.bar.onSigns = (list, now) => {
    if (player) return;
    if (now !== near || app.bar.mat !== mat || app.bar.cat !== cat) {
      near = now;
      mat = app.bar.mat;
      cat = app.bar.cat;
      use.textContent = mat ? (app.bar.isAtClue ? extra.clue.pick : barText.pick) : cat ? barText.pet : now ? nameOf(app, now) : '';
      use.classList.toggle('bar__use--mat', mat);
      if (now && !saying) quiet();
    }
    use.hidden = !ready || (near === null && !mat && !cat) || shown !== null || walking;
    // Auch eine Ehrung hält an, die sich mitten im Gehen öffnet.
    const isAsking = document.querySelector('dialog[open]') !== null;
    if (isAsking) letGo();
    const wanted = ready && shown === null && !walking ? app.bar.clues[0] : undefined;
    clue.hidden = wanted === undefined;
    if (wanted && wanted.id !== clueId) {
      clueId = wanted.id;
      clue.replaceChildren(picture('lupe'), h('span', {}, extra.clue.hints[wanted.id] ?? extra.clue.title, h('small', {}, extra.clue.lead)));
    }
    const still = !ready || shown !== null || walking || isAsking;
    if (still) stick.release();
    stick.el.classList.toggle('is-off', still);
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
    initialFocus: () => stage,
    // Karten entstehen beim Öffnen, hier gibt es nichts zu erneuern.
    refresh: () => undefined,
    enter: () => {
      hangCurtain(leaveFor);
      arrive();
      sizes.observe(stage);
      sizes.observe(panel);
      measure();
      hint.textContent = window.matchMedia('(pointer: coarse)').matches ? barText.touch : barText.mouse;
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      window.addEventListener('blur', letGo);
    },
    leave: () => {
      hangCurtain(null);
      player?.close();
      player = null;
      letGo();
      ready = false;
      walking = false;
      hide();
      fade.classList.add('is-on');
      quiet();
      window.clearTimeout(timer);
      window.clearTimeout(leaving);
      sizes.disconnect();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', letGo);
    }
  };
};
