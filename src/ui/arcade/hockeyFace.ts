import type { Hockey, HockeyFoe } from '../../game/arcade/hockey';
import { HOCKEY_RIVALS } from '../../game/arcade/hockeyRivals';
import { arcadeOf, bookHockey } from '../../game/arcade/purse';
import { FIGURES } from '../../game/characters/figures';
import { localDay } from '../../game/systems/day';
import { HockeyView } from '../../game/three/arcade/HockeyView';
import { prefersReducedMotion } from '../a11y/motion';
import { h } from '../dom';
import { LedCanvas } from '../hud/ledCanvas';
import { picture } from '../picture';
import type { AppPort } from '../port';
import { face as portrait } from '../screens/face';
import { hockeyText as t } from '../texts/hockey';
import type { Face } from './face';
import { HockeyDots } from './hockeyDots';

/** Hier duzt man sich. Nur bei Dr. Frost traut sich das niemand. */
const nameOf = (foe: HockeyFoe): string => (foe === 'duo' ? t.duo : foe === 'selma' ? FIGURES.selma.name : FIGURES[foe].name.replace(/^(Opa|Old) /, '').split(' ')[0]);
/** Auf die Anzeige passen neben dem Spielstand acht Zeichen. */
const short = (name: string): string => name.replace(/^Dr\.? /, '').slice(0, 8).trim().toLocaleUpperCase('de');

/** Wahl der Person auf der anderen Seite: blättern, mit Bild und einem Satz dazu. */
export const foeMenu = (app: AppPort, onChange: () => void): HTMLElement => {
  const state = arcadeOf(app.save, localDay()).hockey ?? { foe: 'heinz', beaten: 0 };
  const open: HockeyFoe[] = [...HOCKEY_RIVALS.slice(0, state.beaten + 1), 'duo'];
  const next = HOCKEY_RIVALS[state.beaten + 1];
  const move = (by: number, way: 'before' | 'after'): void => {
    const foe = open[(open.indexOf(state.foe) + by + open.length) % open.length];
    app.change((save) => void (save.arcade = { ...arcadeOf(save, localDay()), hockey: { ...state, foe } }));
    app.sound('key');
    const fresh = foeMenu(app, onChange);
    el.replaceWith(fresh);
    fresh.querySelector<HTMLElement>(`[data-way='${way}']`)?.focus({ preventScroll: true });
    onChange();
  };
  const arrow = (by: number, way: 'before' | 'after'): HTMLElement => h('button', { type: 'button', class: 'cab__turn', 'data-way': way, 'aria-label': t[way], onclick: () => move(by, way) }, by < 0 ? '◄' : '►');
  const { foe } = state;
  const el = h(
    'div', { class: 'cab__foe', role: 'group', 'aria-label': t.against },
    arrow(-1, 'before'),
    h('div', { class: 'cab__who' }, foe === 'duo' ? picture('duell') : portrait(foe, FIGURES[foe].name), h('p', {}, h('b', {}, nameOf(foe)), h('span', {}, t.foes[foe]))),
    arrow(1, 'after'),
    h('small', {}, next ? t.locked(nameOf(next), nameOf(HOCKEY_RIVALS[state.beaten])) : state.beaten >= HOCKEY_RIVALS.length ? t.all : '')
  );
  return el;
};

/** Lufthockey: oben der Spielstand, dahinter der Tisch in 3D und wer dagegenhält. */
export const openHockey = async (app: AppPort): Promise<Face | null> => {
  app.bar.tune();
  const view = await HockeyView.load();
  if (!view) return null;
  const dots = new HockeyDots();
  dots.calm = view.calm = prefersReducedMotion(app.save.settings.reducedMotion);
  const led = new LedCanvas(dots, 'cab__led');
  let fresh: HockeyFoe | null = null;
  return {
    sign: led.el,
    glass: [],
    at: (x, y) => view.at(x, y),
    begin: () => {
      dots.clear();
      fresh = null;
    },
    verdict: (one) => {
      const { foe, mine, theirs } = one as Hockey;
      const isWon = mine > theirs;
      if (foe === 'duo') return [t.duoWon(t.colours[isWon ? 0 : 1]), t.result(mine, theirs)];
      return [isWon ? t.verdict(nameOf(foe)) : t.lostTo(nameOf(foe)), t.result(mine, theirs)];
    },
    haul: () => (fresh ? h('p', { class: 'cab__goal' }, t.next(nameOf(fresh))) : null),
    fit: (glass) => {
      const box = glass.getBoundingClientRect();
      view.frame({ w: window.innerWidth, h: window.innerHeight, left: box.left + 2, top: box.top + 2, right: box.right - 2, bottom: box.bottom - 2 });
    },
    paint: (one, dtMs, ahead, isPlaying) => {
      const game = one as Hockey;
      const { foe } = game;
      dots.names = foe === 'duo' ? [short(t.colours[0]), short(t.colours[1])] : [short(app.save.owner.name), short(nameOf(foe))];
      void view.invite(foe === 'duo' ? null : foe, () => app.bar.figure(foe === 'duo' ? 'kalle' : foe));
      for (const news of game.takeNews()) {
        view.tell(news);
        if (!isPlaying) continue;
        dots.tell(news);
        if (news.id !== 'end' || news.by !== 'du') continue;
        const before = arcadeOf(app.save, localDay()).hockey?.beaten ?? 0;
        app.change((save) => void (save.arcade = bookHockey(arcadeOf(save, localDay()), foe)));
        const after = arcadeOf(app.save, localDay()).hockey?.beaten ?? 0;
        if (after > before) fresh = HOCKEY_RIVALS[after] ?? null;
      }
      dots.update(dtMs, game, isPlaying);
      led.paint();
      view.update(game, dtMs, ahead);
      app.bar.paint(view);
    },
    dispose: () => view.dispose()
  };
};
