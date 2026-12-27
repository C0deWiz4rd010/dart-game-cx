import { recordOf } from '../../game/album/rivals';
import { rivalById } from '../../game/ai/roster';
import { GLOW_COLOUR, WEAR_IDS, type GlowId, type WearKind } from '../../game/rpg/road';
import { isOwned, unlockOf, withWear, wornOf } from '../../game/rpg/wear';
import { assetUrl } from '../../game/three/assets';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { roadDe as t } from '../texts/road.de';
import { rpgDe } from '../texts/rpg.de';

const SIDES: readonly (readonly WearKind[])[] = [['band', 'sign'], ['entrance', 'glow']];
const NONE = 'ohne';

/** Rundes Bild zum Tragen oder Zeigen, `null` ist der leere Platz. */
const roundel = (kind: WearKind, id: string | null): HTMLElement => {
  const picture = (file: string): HTMLElement => h('img', { src: assetUrl(`${file}.webp`), alt: '', width: 128, height: 128, draggable: false });
  if (kind === 'glow') return h('span', { class: 'kit__round kit__round--glow', 'data-glow': id ?? undefined, style: id ? `--glow:${GLOW_COLOUR[id as GlowId]}` : undefined }, !id && icon('glow'));
  if (kind === 'band') return h('span', { class: 'kit__round kit__round--band' }, id ? picture(`baender/${id}`) : icon('band'));
  return h('span', { class: 'kit__round' }, picture(`zeichen/${kind}-${id ?? NONE}`));
};

export interface KitStage {
  /** Zeigt die Figur mit diesem Band, auch wenn es einem noch nicht gehört. */
  dress(band?: string): void;
  present(kind: WearKind, id: string | null): void;
}

/**
 * Plätze links und rechts neben der Figur, wie bei der Ausrüstung im Rollenspiel. Antippen öffnet unten eine Leiste zum Aussuchen, die Figur führt alles sofort vor.
 * Gesperrtes darf man anprobieren, es bleibt aber nicht dran.
 */
export const createKit = (app: AppPort, stage: KitStage, look: () => void): { nodes: () => Node[]; close: () => void } => {
  let open: WearKind | null = null;
  let tried: string | null = null;
  const root = h('div', { class: 'kit' });

  const names = (kind: WearKind): Record<string, readonly [string, string]> => t.names[kind] as Record<string, readonly [string, string]>;
  const wornId = (kind: WearKind): string | null => wornOf(app.save)[kind] ?? null;
  const how = (kind: WearKind, id: string): string => {
    const need = unlockOf(kind, id);
    return 'level' in need ? t.fromLevel(need.level) : 'fame' in need ? t.fromFame(need.fame) : t.fromGift(rivalById(need.from).name, recordOf(app.save, need.from).won, need.wins);
  };
  const line = (kind: WearKind, id: string | null): (Node | string)[] =>
    id === null ? [h('strong', {}, t.none[kind]), ` ${t.noneText[kind]}`] : [h('strong', {}, names(kind)[id][0]), ` ${isOwned(app.save, kind, id) ? names(kind)[id][1] : t.locked(how(kind, id))}`];

  const slot = (kind: WearKind): HTMLElement => {
    const id = open === kind && tried ? tried : wornId(kind);
    const name = id ? names(kind)[id][0] : t.none[kind];
    return h('button', { type: 'button', class: 'kit__slot', 'aria-expanded': String(open === kind), 'aria-label': `${t.kinds[kind]}: ${name}`, 'data-kind': kind, onclick: () => toggle(kind) }, roundel(kind, id), h('span', { 'aria-hidden': 'true' }, t.kinds[kind]));
  };

  const tray = (kind: WearKind): HTMLElement => {
    const text = h('p', { class: 'kit__text', 'aria-live': 'polite' }, ...line(kind, wornId(kind)));
    const pick = (id: string | null): void => {
      const mine = id === null || isOwned(app.save, kind, id);
      tried = mine ? null : id;
      if (mine) app.change((save) => void Object.assign(save, withWear(save, kind, id)));
      text.replaceChildren(...line(kind, id));
      slots();
      paint(kind, id);
      if (kind === 'band') stage.dress(id ?? undefined);
      stage.present(kind, id);
    };
    const choice = (id: string | null): HTMLElement => {
      const locked = id !== null && !isOwned(app.save, kind, id);
      return h(
        'label',
        { class: locked ? 'is-locked' : undefined },
        h('input', { type: 'radio', name: `kit-${kind}`, value: id ?? NONE, checked: id === wornId(kind), 'aria-label': id === null ? t.none[kind] : `${names(kind)[id][0]}${locked ? `, ${how(kind, id)}` : ''}`, onchange: () => pick(id) }),
        roundel(kind, id)
      );
    };
    const row = h('fieldset', { class: 'kit__row' }, h('legend', { class: 'sr-only' }, t.kinds[kind]), ...[null, ...(WEAR_IDS[kind] as readonly string[])].map(choice));
    const el = h('div', { class: 'kit__tray' }, row, text, h('button', { type: 'button', class: 'kit__close', 'aria-label': t.close, onclick: () => toggle(kind) }, icon('check')));
    el.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      toggle(kind);
    });
    return el;
  };

  /** Farbe und Licht hinter der Figur. Der Auftritt läuft einmal durch. */
  const paint = (kind: WearKind | null, id: string | null): void => {
    const glow = kind === 'glow' ? id : wornId('glow');
    root.style.setProperty('--glow', glow ? GLOW_COLOUR[glow as GlowId] : 'transparent');
    fx.className = 'kit__fx';
    if (kind !== 'entrance' || !id) return;
    void fx.offsetWidth;
    fx.classList.add(`kit__fx--${id}`);
  };

  const fx = h('div', { class: 'kit__fx', 'aria-hidden': 'true' }, ...Array.from({ length: 18 }, (_, i) => h('i', { style: `--i:${i};--x:${(i * 37 + 9) % 100}` })));
  const sides = SIDES.map(() => h('div', { class: 'kit__side' }));
  const foot = h('div', { class: 'kit__foot' });
  const slots = (): void => sides.forEach((side, i) => side.replaceChildren(...SIDES[i].map(slot)));
  const change = h('button', { type: 'button', class: 'kit__look', onclick: look }, icon('outfit'), rpgDe.sheet.look);

  const draw = (): void => {
    slots();
    foot.replaceChildren(open ? tray(open) : change);
    root.classList.toggle('is-open', open !== null);
  };
  const toggle = (kind: WearKind): void => {
    const wasTried = tried !== null;
    const closing = open === kind;
    tried = null;
    open = closing ? null : kind;
    draw();
    paint(null, null);
    if (wasTried) stage.dress(wornId('band') ?? undefined);
    if (closing) root.querySelector<HTMLElement>(`[data-kind="${kind}"]`)?.focus({ preventScroll: true });
    else {
      foot.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true });
      stage.present(kind, wornId(kind));
      if (kind === 'entrance') paint(kind, wornId(kind));
    }
  };

  root.append(fx, ...sides, foot);
  return {
    nodes: () => {
      draw();
      paint(null, null);
      return [root];
    },
    close: () => {
      open = null;
      tried = null;
    }
  };
};
