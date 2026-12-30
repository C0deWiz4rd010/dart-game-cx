import { digits } from '../../i18n/lang';
import type { SoundId } from '../../game/audio/synth';
import { IDLE, STEP_S, type Cue, type Game, type MachineId, type Pad } from '../../game/arcade/core';
import { arcadeOf, bookPlay, buyRoll, canPlay, freeLeft, insert, MARKS, ranking, ROLL, TICKETS_PER_DAY, type Booked } from '../../game/arcade/purse';
import { passed } from '../../game/arcade/records';
import { bookArcadeErrands, type Finished } from '../../game/extras/errands';
import { createRng } from '../../game/rules/rng';
import { localDay } from '../../game/systems/day';
import { button, h, toggleField } from '../dom';
import { picture } from '../picture';
import type { AppPort } from '../port';
import { cabinetText as t } from '../texts/cabinet';
import { careerText } from '../texts/career';
import { extrasText } from '../texts/extras';
import { recordsText } from '../texts/records';
import { rivalById } from '../../game/ai/roster';
import { Controls } from './controls';
import type { Face } from './face';
import { DEVICES } from './games';

/** Der Lautsprecher im Kasten spielt, was der E-Dart-Automat auch kann. */
const SOUNDS: Partial<Record<Cue, SoundId>> = {
  start: 'arcadeTurn', shot: 'key', boom: 'beepDouble', bigBoom: 'beepBull', hurt: 'beepMiss', pick: 'beepSingle', bonus: 'beepTriple', level: 'beepBull', turn: 'key', drop: 'key', line: 'beepTriple', punch: 'foam', block: 'key', warn: 'beepSingle', over: 'arcadeBust'
};
/** Mehr Schritte holt ein Bild nicht nach. Nach einer langen Pause liefe das Spiel sonst im Zeitraffer. */
const MOST_STEPS = 5;

type Mode = 'attract' | 'play' | 'pause' | 'over';

/** Öffnet ein Gerät über der Halle. Gibt zurück, wie man ihn wieder schließt. */
export const openCabinet = (app: AppPort, id: MachineId, host: HTMLElement, onLeave: () => void): (() => void) => {
  const spec = DEVICES[id];
  const text = t.games[id];
  if (!spec || !text) return () => undefined;
  const day = localDay();
  const purse = (): ReturnType<typeof arcadeOf> => arcadeOf(app.save, day);
  const panel = h('div', { class: 'cab__panel', role: 'dialog', 'aria-label': text.title });
  const art = h('div', { class: 'cab__art', 'aria-hidden': 'true' }, picture(spec.art), text.drag ? h('span', {}, text.drag) : null);
  const glass = h('div', { class: 'cab__glass' }, art, panel);
  const stop = button('II', () => pause());
  stop.className = 'cab__pause';
  stop.setAttribute('aria-label', t.pause);
  const sign = h('h2', {}, text.title);
  const el = h(
    'section',
    { class: `cab cab--${spec.touch}${spec.isSolid ? ' cab--solid' : ''}`, 'data-game': id },

    h('header', { class: 'cab__marquee' }, h('span', { 'aria-hidden': 'true' }), sign, stop),
    glass
  );
  // Gezogen werden darf überall, auch neben und unter dem Bild. Dort verdeckt der Daumen nichts.
  const controls = new Controls(text, el, spec.touch, (x, y) => face?.at?.(x, y) ?? null);
  el.append(controls.desk);
  const seed = (): number => (Math.random() * 2 ** 31) | 0;
  let game: Game = spec.make(createRng(seed()), true, purse());
  let mode: Mode = 'attract';
  let easy = purse().easy === true;
  let face: Face | null = null;
  let isClosed = false;
  let frame = 0;
  let last = 0;
  let rest = 0;

  const fit = (): void => face?.fit(glass);
  const sizes = new ResizeObserver(fit);
  sizes.observe(glass);

  /** Im Stand spielt der Automat von allein ein bisschen vor sich hin. */
  const demo = (): Pad => ({ ...IDLE, demo: true, x: ([-1, 0, 1, 0] as const)[Math.floor(game.time / 40) % 4], y: ([0, 1, 0, -1] as const)[Math.floor(game.time / 55) % 4], a: game.time % 16 < 8 });

  const turn = (next: Mode): void => {
    mode = next;
    el.dataset.mode = next;
    controls.active = next === 'play';
    controls.clear();
    stop.hidden = next !== 'play';
  };
  /** Links steht, was es zu lesen gibt, rechts die Knöpfe. Hochkant liegt beides untereinander. */
  const show = (story: (Node | null | false)[], actions: Node[]): void => {
    panel.replaceChildren(h('div', { class: 'cab__story' }, ...story), h('div', { class: 'cab__actions' }, ...actions));
    panel.hidden = false;
    panel.scrollTop = 0;
    panel.querySelector<HTMLElement>('.primary:not(:disabled)')?.focus({ preventScroll: true });
  };
  const leave = (label: string): HTMLButtonElement => button(label, onLeave);

  const scores = (): HTMLElement =>
    h('ol', { class: 'cab__ranks', 'aria-label': t.ranking }, ...ranking(id, app.save.owner.name, purse().best[id]).map(({ name, points, own }) => h('li', { class: own ? 'is-own' : undefined }, h('span', {}, name), h('b', {}, points > 0 ? digits(points) : '–'))));
  /** Einwurf mit allem, was man dafür wissen muss. */
  const slot = (label: string): HTMLElement => {
    const state = purse();
    const free = freeLeft(state);
    const go = button(label, () => play(), 'primary');
    go.disabled = !canPlay(state);
    const buy = canPlay(state) ? null : button(t.roll(ROLL.tokens, ROLL.coins), () => {
      if (app.save.wallet.coins < ROLL.coins) return app.tell(t.poor);
      app.change((save) => void buyRoll(save, day));
      app.sound('coin');
      // Dieselbe Karte noch einmal, jetzt mit Marken.
      const fresh = slot(label);
      box.replaceWith(fresh);
      fresh.querySelector('button')?.focus({ preventScroll: true });
    });
    buy?.classList.add('cab__roll');
    buy?.prepend(picture('marke'));
    const box = h('div', { class: 'cab__slot' }, go, buy, h('small', {}, free > 0 ? t.free(free) : state.tokens > 0 ? t.tokens(state.tokens) : t.none));
    return box;
  };
  const menu = (): Node | null => spec.menu?.(app, () => {
    game = spec.make(createRng(seed()), true, purse());
  }) ?? null;
  const attract = (): void => {
    turn('attract');
    const isTouch = matchMedia('(pointer: coarse)').matches;
    show([
      h('p', { class: 'cab__goal' }, text.goal),
      h('p', { class: 'cab__how' }, isTouch ? text.touch : text.keys),
      menu(),
      scores()
    ], [
      slot(t.start),
      toggleField(`${t.easy} (${t.easyNote})`, easy, (value) => {
        easy = value;
        app.change((save) => {
          const { easy: _, ...state } = arcadeOf(save, day);
          save.arcade = { ...state, ...(value && { easy: true as const }) };
        });
      }),
      leave(t.close)
    ]);
  };
  const play = (): void => {
    const paid = insert(purse());
    if (!paid) return attract();
    app.change((save) => void (save.arcade = paid));
    app.sound('coin');
    game = spec.make(createRng(seed()), easy, purse());
    controls.isDuo = game.forTwo;
    face?.begin?.();
    panel.hidden = true;
    turn('play');
    glass.focus({ preventScroll: true });
  };
  const pause = (): void => {
    if (mode !== 'play') return;
    turn('pause');
    show([h('h3', {}, t.pause), h('p', { class: 'cab__how' }, matchMedia('(pointer: coarse)').matches ? text.touch : text.keys)], [button(t.resume, () => {
      panel.hidden = true;
      turn('play');
    }, 'primary'), leave(t.leave)]);
  };
  const over = (): void => {
    turn('over');
    const booked: Booked = bookPlay(purse(), id, game.score, easy);
    const overtaken = booked.isBest ? passed(id, purse().best[id] ?? 0, game.score) : [];
    let errands: Finished[] = [];
    app.change((save) => {
      save.arcade = booked.state;
      if (!easy && !game.forTwo) errands = bookArcadeErrands(save, id, game.score);
    });
    const next = MARKS[id]?.find((mark) => mark > game.score);
    if (booked.isBest) app.sound('arcadeWin');
    const [title, line] = face?.verdict?.(game) ?? [booked.isBest ? t.best : t.over, t.points(game.score)];
    show([
      h('h3', {}, title),
      h('p', { class: 'cab__score' }, line),
      face?.haul?.(game) ?? null,
      overtaken.length > 0 && h('p', { class: 'cab__passed' }, h('b', {}, t.passed(overtaken.map((who) => rivalById(who).name))), h('span', {}, recordsText.passed(overtaken[0]))),
      ...errands.map((done) => h('p', { class: 'cab__passed cab__passed--errand' }, h('b', {}, extrasText.errands.done), h('span', {}, `${extrasText.errands.textOf(done.errand.id)} · +${careerText.coins(done.coins)}`))),
      booked.tickets > 0 ? h('p', { class: 'cab__tickets' }, t.tickets(booked.tickets)) : booked.state.won >= TICKETS_PER_DAY ? h('p', { class: 'cab__how' }, t.full) : null,
      next !== undefined && !game.forTwo && h('p', { class: 'cab__how' }, t.next(next - game.score)),
      menu() ?? scores()
    ], [
      slot(t.again),
      leave(t.close)
    ]);
  };

  const draw = (now: number): void => {
    frame = requestAnimationFrame(draw);
    const dtMs = Math.min(now - last, 100);
    rest = Math.min(rest + (now - last) / 1000, MOST_STEPS * STEP_S);
    last = now;
    if (mode === 'pause' || mode === 'over') {
      rest = 0;
      // Am 3D-Gerät geht der Jubel hinter der Karte weiter.
      if (mode === 'over' && spec.isSolid) face?.paint(game, dtMs, 0, true);
      return;
    }
    // Auch das Bild, in dem die Partie endet, gehört noch dazu.
    const isPlaying = mode === 'play';
    let isDone = false;
    for (; rest >= STEP_S; rest -= STEP_S) {
      game.step(mode === 'play' ? controls.read() : demo());
      if (!game.over) continue;
      if (mode === 'play') {
        isDone = true;
        break;
      }
      game = spec.make(createRng(seed()), true, purse());
    }
    const cues = game.takeCues();
    if (mode === 'play') for (const cue of cues) {
      const sound = spec.sounds?.[cue] ?? SOUNDS[cue];
      if (sound && cue !== 'over') app.sound(sound);
    }
    face?.paint(game, dtMs, rest, isPlaying);
    if (!isDone) return;
    if (!spec.menu) app.sound('arcadeBust');
    over();
  };
  const hide = (): void => {
    if (document.hidden) pause();
  };
  const escape = (event: KeyboardEvent): void => {
    if (mode !== 'play' || (event.code !== 'Escape' && event.code !== 'KeyP')) return;
    event.preventDefault();
    event.stopPropagation();
    pause();
  };
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('keydown', escape, { capture: true });
  glass.tabIndex = -1;
  host.append(el);
  host.classList.add('is-gaming');
  attract();
  void Promise.resolve(spec.open(app, text.title)).then((made) => {
    if (isClosed) return made?.dispose();
    if (!made) {
      app.tell(t.broken);
      return onLeave();
    }
    face = made;
    if (made.sign) sign.replaceChildren(made.sign);
    glass.prepend(...made.glass);
    fit();
  });
  last = performance.now();
  frame = requestAnimationFrame(draw);
  return () => {
    isClosed = true;
    face?.dispose();
    host.classList.remove('is-gaming');
    cancelAnimationFrame(frame);
    sizes.disconnect();
    controls.dispose();
    document.removeEventListener('visibilitychange', hide);
    window.removeEventListener('keydown', escape, { capture: true });
    el.remove();
  };
};
