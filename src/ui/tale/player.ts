import { CHAPTERS } from '../../game/tale/chapters';
import { isAsk, type Ask, type Beat, type Say, type ShowId } from '../../game/tale/script';
import { bookScene, bookSide, type SceneBooking, type SideBooking } from '../../game/career/career';
import { sideNow } from '../../game/tale/sides';
import { flagsOf, isBackAfterBreak, taleNow } from '../../game/tale/tale';
import { localDay } from '../../game/systems/day';
import { rivalById } from '../../game/ai/roster';
import type { FigureId } from '../../game/characters/figures';
import { h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { picture } from '../picture';
import { taleText as t } from '../texts/tale';
import { taleExtra as extra } from '../texts/taleExtra';
import { endScene, type Showing } from './go';
import { sideCard, sideDone } from './sideCard';
import { chapterDone, stepCard } from './stepCard';
import { NAME_MOST } from '../screens/ownName';
import { strings } from '../strings';
import { namesText } from '../texts/names';

/** Buchstaben je Sekunde. */
const SPEED = 46;
/** So lange steht der Titel eines Kapitels. */
const PLATE_MS = 3200;
/** So lange zählt ein zweiter Tipp noch zum ersten. */
const ECHO_MS = 160;
/** Die Spitze der Blase bleibt so weit von den Ecken weg. */
const TAIL_PX = 30;

export interface ScenePlayer {
  readonly el: HTMLElement;
  /** Der Raum steht, es geht los. */
  start(): void;
  /** Weiter mit Leertaste, Eingabe oder Pfeil. */
  key(event: KeyboardEvent): boolean;
  close(): void;
}

const nameOf = (app: AppPort, who: FigureId | 'self'): string => (who === 'self' ? app.save.owner.name || t.you : rivalById(who).name);

/** Spielt eine Szene ab: ein Satz nach dem anderen, Antworten zur Wahl, danach die Karte mit dem nächsten Schritt. */
export const createPlayer = (app: AppPort, router: Router, { id, scene, side }: Showing, calm: boolean): ScenePlayer => {
  const { career } = app.save;
  const now = taleNow(career);
  /** Eine alte Szene sieht man sich nur noch einmal an. */
  const own = side ? sideNow(app.save, side) : null;
  const isLive = side ? own?.kind === 'scene' && own.id === id : now?.step.kind === 'scene' && now.step.id === id && !now.needs;
  const flags = new Set<string>();
  let corner: FigureId | undefined;
  /** Wer schon einen Namen hat oder nur noch einmal zuschaut, wird nicht mehr gefragt. */
  const isNamed = !isLive || app.save.owner.name !== namesText.seats[0];
  const queue: Beat[] = [...scene.beats(new Set([...flagsOf(career), ...(isNamed ? ['benannt'] : [])]))];

  const name = h('strong', { class: 'tale__name' });
  // Vorgelesen wird der ganze Satz auf einmal, zu sehen ist er Buchstabe für Buchstabe.
  const spoken = h('p', { class: 'sr-only', role: 'status' });
  const seen = h('span');
  const rest = h('span', { class: 'tale__rest' });
  const text = h('p', { class: 'tale__text', 'aria-hidden': 'true' }, seen, rest);
  const more = h('i', { class: 'tale__more', 'aria-hidden': 'true' });
  const tail = h('i', { class: 'tale__tail', 'aria-hidden': 'true' });
  const box = h('div', { class: 'tale__box' }, tail, name, text, more);
  const answers = h('div', { class: 'tale__answers', role: 'group', 'aria-label': t.choose, hidden: true });
  const skip = h('button', { type: 'button', class: 'tale__skip', onclick: () => hurry() }, t.skip);
  const foot = h('div', { class: 'tale__foot' }, box, answers);
  const show = h('div', { class: 'tale__show', 'aria-hidden': 'true', hidden: true });
  const plate = h('div', { class: 'tale__plate', role: 'status', hidden: true });
  const el = h('div', { class: 'tale', tabindex: '-1' }, h('i', { class: 'tale__bars', 'aria-hidden': 'true' }), spoken, show, foot, plate, skip);
  foot.hidden = true;

  let line: Say | null = null;
  let startedAt = 0;
  let shownChars = 0;
  let tappedAt = -Infinity;
  let frame = 0;
  let over = false;

  const cover = (): void => {
    app.bar.cover(0, foot.offsetHeight);
    el.style.setProperty('--foot', `${foot.offsetHeight}px`);
  };
  /** Legt einen Gegenstand groß ins Bild oder räumt ihn weg. */
  let shownThing: ShowId | undefined;
  const lay = (thing?: ShowId): void => {
    if (thing === shownThing) return;
    shownThing = thing;
    show.hidden = thing === undefined;
    show.replaceChildren(...(thing ? [picture(thing)] : []));
  };
  const sizes = new ResizeObserver(cover);

  const say = (raw: Say): void => {
    const next = { ...raw, text: raw.text.replace('{name}', app.save.owner.name) };
    line = next;
    const { who } = next;
    lay(next.show);
    foot.hidden = false;
    answers.hidden = true;
    box.hidden = false;
    box.dataset.who = who === null ? 'story' : who === 'self' ? 'self' : 'other';
    name.textContent = who === null ? '' : nameOf(app, who);
    spoken.textContent = who === null ? next.text : `${name.textContent}: ${next.text}`;
    startedAt = performance.now();
    shownChars = -1;
    // Ein neuer Sprecher bekommt eine neue Blase.
    box.classList.remove('is-new');
    void box.offsetWidth;
    box.classList.add('is-new');
    app.bar.cue(next, 800 + (next.text.length / SPEED) * 1000);
    cover();
  };

  /** Namensfeld über den Antworten. Was man tippt, steht gleich in der ersten Antwort. */
  const naming = (text: string): HTMLElement => {
    const input = h('input', { type: 'text', class: 'tale__input', maxLength: NAME_MOST, autocomplete: 'off', enterKeyHint: 'done', placeholder: strings.naming.label, 'aria-label': strings.naming.title, oninput: () => {
      const first = answers.querySelector('.tale__answer');
      if (first) first.textContent = text.replace('{name}', input.value.trim() || '…');
    }, onkeydown: (event: KeyboardEvent) => {
      if (event.key === 'Enter') answers.querySelector<HTMLElement>('.tale__answer')?.click();
    } });
    return input;
  };
  const takeName = (): boolean => {
    const input = answers.querySelector('input');
    const typed = input?.value.trim() ?? '';
    if (typed) app.change((save) => void (save.owner.name = typed));
    else input?.focus();
    return typed !== '';
  };

  const ask = ({ ask: options, name: isNaming }: Ask): void => {
    line = null;
    lay();
    box.hidden = true;
    answers.hidden = false;
    foot.hidden = false;
    skip.hidden = true;
    app.bar.cue({ who: null, text: '', shot: 'wide' }, 0);
    answers.replaceChildren(
      ...(isNaming ? [naming(options[0].text)] : []),
      ...options.map((option, i) => h('button', { type: 'button', class: 'tale__answer', onclick: () => {
        if (isNaming && i === 0 && !takeName()) return;
        if (option.flag) flags.add(option.flag);
        corner = option.corner ?? corner;
        queue.unshift({ who: 'self', text: option.text, shot: 'close' }, ...(option.then ?? []));
        skip.hidden = false;
        step();
        el.focus({ preventScroll: true });
      } }, isNaming ? option.text.replace('{name}', '…') : option.text))
    );
    answers.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
    cover();
  };

  const finish = (): void => {
    over = true;
    line = null;
    lay();
    skip.hidden = true;
    box.hidden = true;
    answers.hidden = true;
    app.bar.cue({ who: null, text: '', shot: 'wide', ...(scene.dark && { dark: false }) }, 0);
    let result = null as SceneBooking | null;
    let end = null as SideBooking['end'];
    if (isLive) {
      app.change((save) => {
        if (side) {
          const booked = bookSide(save, side, id);
          if (booked) Object.assign(save, booked.save);
          end = booked?.end ?? null;
          return;
        }
        result = bookScene(save, id, { flags: [...flags], corner }, localDay());
        if (result) Object.assign(save, result.save);
      });
    }
    const { done: chapter = null, unlocked = [] } = (result as SceneBooking | null) ?? {};
    const card = h('section', { class: 'tale__card card' });
    const later = { text: t.look[scene.site] ?? t.lookAny, run: () => endScene(app) };
    const draw = (): void => {
      const cards = side ? [end && sideDone(side, end), sideCard(app, router, side, draw, later)] : [chapter && chapterDone(chapter, CHAPTERS.indexOf(chapter), unlocked), stepCard(app, router, draw, later)];
      card.replaceChildren(...cards.filter((node) => node !== null));
      card.querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true });
    };
    foot.replaceChildren(card);
    foot.hidden = false;
    draw();
    if (chapter || end) app.sound('good');
    cover();
  };

  const step = (): void => {
    const next = queue.shift();
    if (!next) return finish();
    if (isAsk(next)) ask(next);
    else say(next);
  };

  /** Bis zur nächsten Antwort oder ans Ende. Licht aus und an gilt trotzdem. */
  const hurry = (): void => {
    window.clearTimeout(plateTimer);
    plate.hidden = true;
    while (queue.length > 0) {
      const next = queue[0];
      if (isAsk(next)) break;
      if (next.dark !== undefined) app.bar.cue({ who: null, text: '', dark: next.dark }, 0);
      queue.shift();
    }
    step();
    if (!over) el.focus({ preventScroll: true });
  };

  /** Tafel vor der ersten Szene eines Kapitels, und was bisher geschah, wenn man an einem anderen Tag wiederkommt. */
  let plateTimer = 0;
  const openPlate = (): boolean => {
    if (side) return false;
    const chapter = CHAPTERS.find(({ steps }) => steps.some((turn) => typeof turn !== 'function' && turn.id === id));
    const isFirst = chapter?.steps[0] !== undefined && typeof chapter.steps[0] !== 'function' && chapter.steps[0].id === id;
    const recap = isLive && isBackAfterBreak(career, localDay()) ? extra.recaps[id] : undefined;
    if (!chapter || (!isFirst && !recap)) return false;
    const no = CHAPTERS.indexOf(chapter);
    plate.replaceChildren(
      h('div', {}, h('small', {}, t.no(no)), h('strong', {}, t.chapters[chapter.id][0]), isFirst && !recap && h('p', {}, t.chapters[chapter.id][1]), recap !== undefined && h('p', { class: 'tale__recap' }, h('b', {}, extra.recap), recap))
    );
    plate.hidden = false;
    // Einen Titel liest man nebenbei. Der Rückblick wartet, bis man tippt.
    if (!recap) plateTimer = window.setTimeout(closePlate, PLATE_MS);
    return true;
  };
  const closePlate = (): void => {
    if (plate.hidden) return;
    window.clearTimeout(plateTimer);
    plate.hidden = true;
    step();
  };

  const tap = (): void => {
    if (!plate.hidden) return closePlate();
    if (over || !line) return;
    const at = performance.now();
    if (at - tappedAt < ECHO_MS) return;
    tappedAt = at;
    // Der erste Tipp zeigt den ganzen Satz, der nächste geht weiter.
    if (shownChars < line.text.length) {
      startedAt = -Infinity;
      return;
    }
    step();
  };
  el.addEventListener('click', ({ target }) => {
    if (!(target as HTMLElement).closest('button, .tale__card')) tap();
  });

  const draw = (): void => {
    frame = requestAnimationFrame(draw);
    if (!line) return;
    const chars = calm ? line.text.length : Math.min(line.text.length, Math.floor(((performance.now() - startedAt) / 1000) * SPEED));
    if (chars !== shownChars) {
      shownChars = chars;
      seen.textContent = line.text.slice(0, chars);
      // Der Rest steht unsichtbar schon da, sonst sprängen die Zeilen beim Schreiben.
      rest.textContent = line.text.slice(chars);
      box.classList.toggle('is-full', chars >= line.text.length);
    }
    const head = line.who === null ? null : app.bar.headAt(line.who);
    const { left, width } = box.getBoundingClientRect();
    tail.hidden = head === null;
    if (head) tail.style.left = `${Math.min(Math.max(head.x - left, TAIL_PX), width - TAIL_PX).toFixed(0)}px`;
  };

  return {
    el,
    start: () => {
      if (frame) return;
      sizes.observe(foot);
      if (!openPlate()) step();
      frame = requestAnimationFrame(draw);
      el.focus({ preventScroll: true });
    },
    key: (event) => {
      if (event.type !== 'keydown' || !['Enter', 'Space', 'ArrowRight', 'KeyE'].includes(event.code)) return false;
      if ((event.target as HTMLElement).closest?.('button') || document.querySelector('dialog[open]')) return false;
      event.preventDefault();
      if (!event.repeat) tap();
      return true;
    },
    close: () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(plateTimer);
      sizes.disconnect();
      app.bar.cover(0, 0);
      el.remove();
    }
  };
};
