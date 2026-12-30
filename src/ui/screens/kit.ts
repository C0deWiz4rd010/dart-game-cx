import { recordOf } from '../../game/album/rivals';
import { rivalById } from '../../game/ai/roster';
import { GLOW_COLOUR, WEAR_IDS, type GlowId, type WearKind } from '../../game/rpg/road';
import { hasMedal, honourOf, MAX_PINS, MEDALS, withPin, type Honour } from '../../game/album/medals';
import { isOwned, unlockOf, withWear, wornOf } from '../../game/rpg/wear';
import { assetUrl } from '../../game/three/assets';
import { betsOf } from '../../game/extras/bet';
import { betText } from '../texts/bet';
import { h } from '../dom';
import { icon } from '../icons';
import { medalPicture } from '../medalPicture';
import type { AppPort } from '../port';
import { medalText } from '../texts/medals';
import { roadText as t } from '../texts/road';
import { rpgText } from '../texts/rpg';

/** Was man als Belohnung trägt, dazu Orden und Titel aus dem Album. */
export type SlotKind = WearKind | 'pins' | 'title';

const SIDES: readonly (readonly SlotKind[])[] = [['pins', 'band', 'sign'], ['title', 'entrance', 'glow']];
const isHonour = (kind: SlotKind): kind is 'pins' | 'title' => kind === 'pins' || kind === 'title';
const NONE = 'ohne';

/** Rundes Bild zum Tragen oder Zeigen, `null` ist der leere Platz. */
const roundel = (kind: WearKind, id: string | null): HTMLElement => {
  const picture = (file: string): HTMLElement => h('img', { src: assetUrl(`${file}.webp`), alt: '', width: 128, height: 128, draggable: false });
  if (kind === 'glow') return h('span', { class: 'kit__round kit__round--glow', 'data-glow': id ?? undefined, style: id ? `--glow:${GLOW_COLOUR[id as GlowId]}` : undefined }, !id && icon('glow'));
  if (kind === 'band') return h('span', { class: 'kit__round kit__round--band' }, id ? picture(`baender/${id}`) : icon('band'));
  return h('span', { class: 'kit__round' }, picture(`zeichen/${kind}-${id ?? NONE}`));
};

const medalRound = (kind: 'pins' | 'title', ids: readonly string[]): HTMLElement => h('span', { class: `kit__round kit__round--${kind}`, 'data-n': String(ids.length) }, ...(ids.length > 0 ? ids.map(medalPicture) : [icon(kind === 'pins' ? 'medal' : 'title')]));

export interface KitStage {
  /** Zeigt die Figur mit diesem Band, auch wenn es einem noch nicht gehört. */
  dress(band?: string): void;
  present(kind: SlotKind, id: string | null): void;
}

/**
 * Plätze links und rechts neben der Figur, wie bei der Ausrüstung im Rollenspiel. Antippen öffnet unten eine Leiste zum Aussuchen, die Figur führt alles sofort vor.
 * Gesperrtes darf man anprobieren, es bleibt aber nicht dran.
 */
export const createKit = (app: AppPort, stage: KitStage, look: () => void, onWorn: () => void): { nodes: () => Node[]; close: () => void } => {
  let open: SlotKind | null = null;
  let tried: string | null = null;
  const root = h('div', { class: 'kit' });

  const names = (kind: WearKind): Record<string, readonly [string, string]> => t.names[kind] as Record<string, readonly [string, string]>;
  const wornId = (kind: WearKind): string | null => wornOf(app.save)[kind] ?? null;
  const how = (kind: WearKind, id: string): string => {
    const need = unlockOf(kind, id);
    return 'level' in need ? t.fromLevel(need.level) : 'fame' in need ? t.fromFame(need.fame) : 'bets' in need ? betText.band(betsOf(app.save).won, need.bets) : t.fromGift(rivalById(need.from).name, recordOf(app.save, need.from).won, need.wins);
  };
  const line = (kind: WearKind, id: string | null): (Node | string)[] =>
    id === null ? [h('strong', {}, t.none[kind]), ` ${t.noneText[kind]}`] : [h('strong', {}, names(kind)[id][0]), ` ${names(kind)[id][1]} `, h('small', { class: 'kit__mark' }, t.noticed(kind, id) ?? ''), ...(isOwned(app.save, kind, id) ? [] : [h('small', { class: 'kit__how' }, t.locked(how(kind, id)))])];

  const slot = (kind: SlotKind): HTMLElement => {
    if (isHonour(kind)) {
      const honour = honourOf(app.save);
      const ids = kind === 'pins' ? honour.pins : honour.title ? [honour.title] : [];
      const name = ids.length === 0 ? medalText.noTitle[0] : ids.map(kind === 'pins' ? medalText.nameOf : medalText.titleOf).join(', ');
      return h('button', { type: 'button', class: 'kit__slot', 'aria-expanded': String(open === kind), 'aria-label': `${medalText.slots[kind]}: ${kind === 'pins' && ids.length === 0 ? '0' : name}`, 'data-kind': kind, onclick: () => toggle(kind) }, medalRound(kind, ids), h('span', { 'aria-hidden': 'true' }, medalText.slots[kind]));
    }
    const id = open === kind && tried ? tried : wornId(kind);
    const name = id ? names(kind)[id][0] : t.none[kind];
    return h('button', { type: 'button', class: 'kit__slot', 'aria-expanded': String(open === kind), 'aria-label': `${t.kinds[kind]}: ${name}`, 'data-kind': kind, onclick: () => toggle(kind) }, roundel(kind, id), h('span', { 'aria-hidden': 'true' }, t.kinds[kind]));
  };

  /** Orden zum Anstecken, bis zu drei zugleich, oder ein Titel. */
  const honours = (kind: 'pins' | 'title'): { row: HTMLElement; text: HTMLElement } => {
    const mine = MEDALS.filter(({ id }) => hasMedal(app.save, id)).map(({ id }) => id);
    const say = (id: string | null): (Node | string)[] => {
      const { pins, title } = honourOf(app.save);
      if (mine.length === 0) return [medalText.none];
      if (kind === 'title') return title === null ? [h('strong', {}, medalText.noTitle[0]), ` ${medalText.noTitle[1]}`] : [h('strong', {}, medalText.titleOf(title)), ` ${medalText.titleText(medalText.nameOf(title))}`];
      return [h('strong', {}, id ? medalText.nameOf(id) : medalText.slots.pins), ` ${pins.length > 0 ? medalText.pinned(pins.length, MAX_PINS) : medalText.pinsHint(MAX_PINS)}`];
    };
    const text = h('p', { class: 'kit__text', 'aria-live': 'polite' }, ...say(null));
    const set = (honour: Honour, id: string | null): void => {
      app.change((save) => void (save.honour = honour));
      // Der vierte Orden verdrängt den ältesten.
      if (kind === 'pins') row.querySelectorAll('input').forEach((input) => void (input.checked = honour.pins.includes(input.value)));
      text.replaceChildren(...say(id));
      slots();
      stage.dress();
      stage.present(kind, id);
      if (mine) onWorn();
    };
    const choice = (id: string | null): HTMLElement => {
      const { pins, title } = honourOf(app.save);
      const input = kind === 'pins'
        ? h('input', { type: 'checkbox', value: id ?? NONE, checked: id !== null && pins.includes(id), 'aria-label': id ? medalText.nameOf(id) : medalText.slots.pins, onchange: () => id && set(withPin(honourOf(app.save), id), id) })
        : h('input', { type: 'radio', name: 'kit-title', value: id ?? NONE, checked: id === title, 'aria-label': id ? medalText.titleOf(id) : medalText.noTitle[0], onchange: () => set({ ...honourOf(app.save), title: id }, id) });
      return h('label', {}, input, medalRound(kind, id ? [id] : []));
    };
    const row = h('fieldset', { class: 'kit__row' }, h('legend', { class: 'sr-only' }, medalText.slots[kind]), ...(kind === 'title' && mine.length > 0 ? [null, ...mine] : mine).map(choice));
    return { row, text };
  };

  const wearables = (kind: WearKind): { row: HTMLElement; text: HTMLElement } => {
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
    return { row, text };
  };

  const tray = (kind: SlotKind): HTMLElement => {
    const { row, text } = isHonour(kind) ? honours(kind) : wearables(kind);
    const el = h('div', { class: 'kit__tray' }, row, text, h('button', { type: 'button', class: 'kit__close', 'aria-label': t.close, onclick: () => toggle(kind) }, icon('check')));
    el.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      toggle(kind);
    });
    return el;
  };

  /** Farbe und Licht hinter der Figur. Der Auftritt läuft einmal durch. */
  const paint = (kind: SlotKind | null, id: string | null): void => {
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
  const change = h('button', { type: 'button', class: 'kit__look', onclick: look }, icon('outfit'), rpgText.sheet.look);

  const draw = (): void => {
    slots();
    foot.replaceChildren(open ? tray(open) : change);
    root.classList.toggle('is-open', open !== null);
  };
  const toggle = (kind: SlotKind): void => {
    const wasTried = tried !== null;
    const closing = open === kind;
    tried = null;
    open = closing ? null : kind;
    draw();
    paint(null, null);
    if (wasTried) stage.dress(wornId('band') ?? undefined);
    if (closing) root.querySelector<HTMLElement>(`[data-kind="${kind}"]`)?.focus({ preventScroll: true });
    else {
      foot.querySelector<HTMLElement>('input:checked, input')?.focus({ preventScroll: true });
      stage.present(kind, isHonour(kind) ? null : wornId(kind));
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
