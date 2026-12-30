import { isPlace, type PlaceId, type TargetId } from '../../game/bar/places';
import { spreadPins, type PlanPoint } from '../../game/bar/planPins';
import { PLANS, TOWN, TOWN_SPOTS, onPlan, onTown, type TownId } from '../../game/bar/roomPlan';
import { EVENING_PLACES } from '../../game/bar/evenings';
import { PRESS_PLACE } from '../../game/bar/pressWall';
import { SITES, type SiteId } from '../../game/bar/sites';
import type { Call } from '../../game/career/calls';
import { siteOpen } from '../../game/career/venues';
import { isNightOpen } from '../../game/career/night';
import { h } from '../dom';
import { picture, pictureUrl, type PictureId } from '../picture';
import type { AppPort } from '../port';
import { barText } from '../texts/bar';
import { planText } from '../texts/plan';
import { tentText } from '../texts/tent';
import { rivalById } from '../../game/ai/roster';
import { nameOf, portraitOf, titleOf } from './barCards';
import { callsAt, marksOf, wishesOf } from './callMarks';
import { face } from './face';

const PICTURES: Record<PlaceId, PictureId> = {
  scheibe: 'scheibe', pokale: 'pokal', orden: 'orden', tafel: 'tafel', koffer: 'pfeile', vitrine: 'laden', fenster: 'fenster', spiegel: 'spiegel', musikbox: 'musikbox', tuer: 'tuer',
  turnierplan: 'podest', pokal: 'pokal', publikum: 'publikum', ausgang: 'tuer', laufsteg: 'publikum', strikeomat: 'strikeomat', gewinne: 'ballon', training: 'ziel', bestenliste: 'leiter',
  plane: 'plane', flipper: 'komet', greifer: 'kralle', hockey: 'puck', rennen: 'lenkrad', ping: 'ping', getraenke: 'limo', wechsler: 'marke', weltraum: 'rakete', keksklau: 'keks', faust: 'handschuh', block: 'steine',
  steuerrad: 'steuerrad', nebelhorn: 'nebelhorn', fernrohr: 'fernrohr', klabauter: 'klabauter',
  sicherung: 'sicherung', torte: 'torte', quiztafel: 'quiz', fernseher: 'fernseher', presse: 'zeitung'
};
/** Wer im Festzelt immer für ein Match zu haben ist. */
const TENT_FOLK = ['willi', 'violetta'] as const;
/** Köpfe sitzen über dem Punkt am Boden. */
const HEAD_M = 1;
const SVG = 'http://www.w3.org/2000/svg';
const draw = (name: string, attributes: Record<string, string | number>): SVGElement => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
};

export interface PlanContext {
  app: AppPort;
  calls: ReadonlyMap<TargetId, Call>;
  /** Zu Fuß oder ohne Weg. */
  go(id: TargetId, now: boolean): void;
  travel(site: SiteId): void;
  /** Ins Festzelt geht man nur zum Werfen: das heutige Ligaspiel oder ein freies Match. */
  tent: { today: { label: string; play(): void } | null; friendly(id: (typeof TENT_FOLK)[number]): void };
}

/** „Wohin?“ als Lageplan: der Raum von oben mit Nadeln und Gesichtern, dazu der Stadtplan. */
export const planCard = ({ app, calls, go, travel, tent }: PlanContext): HTMLElement => {
  const { site } = app.bar;
  const spots = app.bar.whereabouts();
  const root = h('div', { class: 'plan' });
  const board = h('div', { class: 'plan__board' });
  const side = h('div', { class: 'plan__side', 'aria-live': 'polite' });
  let page: 'raum' | 'stadt' = 'raum';
  let sizes: ResizeObserver | null = null;

  const button = (label: string, look: 'primary' | 'ghost', run: () => void): HTMLElement => h('button', { type: 'button', class: look, onclick: run }, label);
  const fill = (...content: (Node | false | null)[]): void => side.replaceChildren(...content.filter((node): node is Node => node instanceof Node));

  const backdrop = (name: string, ratio: number, alt: string): void => {
    sizes?.disconnect();
    board.style.setProperty('--ratio', String(ratio));
    const image = h('img', { class: 'plan__image', src: pictureUrl(name), alt, draggable: false });
    image.addEventListener('error', () => image.remove());
    board.replaceChildren(image);
  };

  const drawRoom = (): void => {
    backdrop(`plan-${site}`, PLANS[site].ratio, planText.map(barText.sites[site]));
    let chosen: TargetId | null = null;
    const ids: TargetId[] = [...app.bar.places, ...spots.guests.map(({ id }) => id)];
    const pins = new Map<TargetId, HTMLElement>();
    const lines = draw('svg', { class: 'plan__lines', 'aria-hidden': 'true' });

    const waiting = [...calls].filter(([id]) => ids.includes(id)).slice(0, 4);
    const callers = (): Node[] => waiting.length === 0 ? [] : [
      h('h3', {}, planText.waiting),
      h('div', { class: 'plan__calls' }, ...waiting.map(([id, call]) => h('button', { type: 'button', class: 'plan__call', onclick: (event: MouseEvent) => choose(id, event) }, h('strong', {}, nameOf(app, id), ...marksOf(call)), h('small', {}, wishesOf(call)[0]))))
    ];
    const choose = (id: TargetId, event: MouseEvent): void => {
      // Ein zweiter Tipp auf dieselbe Nadel geht los.
      if (chosen === id && event.detail > 0) return go(id, false);
      chosen = id;
      pins.forEach((pin, key) => pin.setAttribute('aria-pressed', String(key === id)));
      const call = calls.get(id);
      const start = button(planText.go, 'primary', () => go(id, false));
      fill(
        h('h3', { class: 'plan__name' }, nameOf(app, id), ...(call ? marksOf(call) : [])),
        h('p', {}, id === 'plane' && isNightOpen(app.save) ? planText.night : isPlace(id) ? planText.places[id] : titleOf(app, id)),
        ...(call ? wishesOf(call).map((text) => h('p', { class: 'plan__wish' }, text)) : []),
        h('div', { class: 'plan__go' }, start, button(planText.jump, 'ghost', () => go(id, true))),
        waiting.length > 0 && h('div', { class: 'plan__more' }, ...callers())
      );
      layout();
      // Mit der Tastatur gewählt: gleich weiter zum Losgehen.
      if (event.detail === 0) start.focus({ preventScroll: true });
    };

    for (const id of ids) {
      const call = calls.get(id);
      const pin = h('button', { type: 'button', class: isPlace(id) ? 'plan__pin' : 'plan__pin plan__pin--guest', 'aria-pressed': 'false', 'aria-label': [nameOf(app, id), ...(call ? wishesOf(call) : [])].join(', '), onclick: (event: MouseEvent) => choose(id, event) },
        isPlace(id) ? picture(PICTURES[id]) : face(portraitOf(app, id), nameOf(app, id)),
        call !== undefined && h('span', { class: 'plan__mark', 'aria-hidden': 'true' }, ...marksOf(call).slice(0, 1)),
        h('span', { class: 'plan__label', 'aria-hidden': 'true' }, nameOf(app, id)));
      pins.set(id, pin);
    }
    const mirror = h('canvas', { width: 96, height: 96 });
    app.bar.portrait(mirror);
    const you = h('div', { class: 'plan__you', role: 'img', 'aria-label': planText.here }, h('i', {}), mirror);
    const list = (label: string, group: TargetId[]): HTMLElement => h('ul', { 'aria-label': label }, ...group.map((id) => h('li', {}, pins.get(id) as HTMLElement)));
    board.append(lines, list(barText.things, ids.filter(isPlace)), list(barText.guests, ids.filter((id) => !isPlace(id))), you);

    const placeOf = new Map<TargetId, { x: number; y: number; z: number }>([...SITES[site].places, ...Object.values(EVENING_PLACES), PRESS_PLACE].map(({ id, at }) => [id, at]));
    const layout = (): void => {
      const [w, high] = [board.clientWidth, board.clientHeight];
      if (w === 0 || high === 0) return;
      const disc = Math.min(Math.max(w / 13, 34), 54);
      board.style.setProperty('--pin', `${disc}px`);
      const pixel = (at: { x: number; y?: number; z: number }): PlanPoint => {
        const { u, v } = onPlan(site, at);
        return { x: u * w, y: v * high };
      };
      const feet = ids.map((id) => {
        const guest = spots.guests.find((entry) => entry.id === id);
        return pixel(guest ? { ...guest.at, y: HEAD_M } : (placeOf.get(id) ?? { x: 0, z: 0 }));
      });
      const self = pixel({ ...spots.self.at, y: HEAD_M });
      const spread = spreadPins([...feet, self], { w, h: high }, Math.max(disc + 5, 44), disc / 2 + 5);
      lines.setAttribute('viewBox', `0 0 ${w} ${high}`);
      lines.replaceChildren();
      ids.forEach((id, i) => {
        const [pin, at, foot] = [pins.get(id) as HTMLElement, spread[i], feet[i]];
        pin.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`;
        if (Math.hypot(at.x - foot.x, at.y - foot.y) < disc * 0.42) return;
        lines.append(draw('line', { class: 'plan__needle', x1: at.x, y1: at.y, x2: foot.x, y2: foot.y }), draw('circle', { class: 'plan__tip', cx: foot.x, cy: foot.y, r: 3.5 }));
      });
      const at = spread[ids.length];
      you.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`;
      const ahead = pixel({ x: spots.self.at.x + Math.sin(spots.self.heading), y: HEAD_M, z: spots.self.at.z + Math.cos(spots.self.heading) });
      you.style.setProperty('--turn', `${Math.atan2(ahead.x - self.x, self.y - ahead.y)}rad`);
      if (!chosen) return;
      const route = [spots.self.at, ...app.bar.routeTo(chosen)].map((spot) => pixel(spot));
      const d = route.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
      // Die Maske wächst den Weg entlang, darunter liegt die gestrichelte Kreide.
      const mask = draw('mask', { id: 'plan-weg', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: high });
      mask.append(draw('path', { class: 'plan__reveal', d, pathLength: 1 }));
      const chalk = draw('g', { mask: 'url(#plan-weg)' });
      const end = route[route.length - 1];
      chalk.append(draw('path', { class: 'plan__chalk', d }), draw('circle', { class: 'plan__goal', cx: end.x, cy: end.y, r: disc * 0.16 }));
      lines.append(mask, chalk);
    };
    sizes = new ResizeObserver(layout);
    sizes.observe(board);
    fill(...callers(), h('p', { class: 'plan__note' }, planText.pick));
  };

  const drawTown = (): void => {
    backdrop('plan-stadt', TOWN.ratio, planText.townMap);
    const isOpen = (id: TownId): boolean => siteOpen(app.save.career, id);
    const houses = new Map<TownId, HTMLElement>();
    const choose = (id: TownId, event: MouseEvent): void => {
      houses.forEach((house, key) => house.setAttribute('aria-pressed', String(key === id)));
      const [name, text] = planText.town[id];
      const here = id === site;
      const inTent = id === 'zelt' && isOpen(id);
      const plays = inTent ? [...(tent.today ? [button(tent.today.label, 'primary', tent.today.play)] : []), ...TENT_FOLK.map((who, i) => button(tentText.friendly(rivalById(who).name), i === 0 && !tent.today ? 'primary' : 'ghost', () => tent.friendly(who)))] : [];
      const start = inTent ? plays[0] : here ? button(planText.back, 'ghost', () => turn('raum')) : isOpen(id) ? button(planText.go, 'primary', () => travel(id as SiteId)) : null;
      const wishes = isOpen(id) && !here && !inTent ? [...callsAt(app, id as SiteId)] : [];
      fill(
        h('h3', { class: 'plan__name' }, name),
        h('p', {}, text),
        here && h('p', { class: 'plan__wish' }, planText.here),
        !isOpen(id) && h('p', { class: 'plan__wish' }, planText.locked[id as keyof typeof planText.locked]),
        ...wishes.slice(0, 2).map(([who, call]) => h('p', { class: 'plan__wish' }, `${nameOf(app, who)}: ${wishesOf(call)[0]}`)),
        inTent && h('p', { class: 'plan__wish' }, tentText.hint),
        start && h('div', { class: inTent ? 'plan__go plan__go--tent' : 'plan__go' }, ...(inTent ? plays : [start]))
      );
      if (event.detail === 0) start?.focus({ preventScroll: true });
    };
    const items = (Object.keys(TOWN_SPOTS) as TownId[]).map((id) => {
      const { u, v } = onTown(id);
      const open = isOpen(id);
      const waits = open && (id === 'zelt' ? tent.today !== null : id !== site && callsAt(app, id).size > 0);
      const house = h('button', { type: 'button', class: id === site ? 'plan__house is-here' : 'plan__house', 'aria-pressed': 'false', onclick: (event: MouseEvent) => choose(id, event) },
        id === site && h('small', {}, planText.here), planText.town[id][0], waits && h('span', { class: 'call call--errand' }, '!'));
      houses.set(id, house);
      return h('li', { style: `left:${(u * 100).toFixed(2)}%;top:${(v * 100).toFixed(2)}%` }, !open && h('span', { class: 'plan__fog', 'aria-hidden': 'true' }), house);
    });
    board.append(h('ul', { class: 'plan__town', 'aria-label': planText.townMap }, ...items));
    fill(h('p', { class: 'plan__note' }, planText.pickTown));
  };

  const turn = (to: 'raum' | 'stadt'): void => {
    page = to;
    tabs.querySelectorAll('input').forEach((input) => (input.checked = input.value === to));
    if (page === 'raum') drawRoom();
    else drawTown();
  };
  const tabs = h('fieldset', { class: 'tabs plan__tabs' }, h('legend', { class: 'sr-only' }, barText.where), ...(['raum', 'stadt'] as const).map((id) =>
    h('label', {}, h('input', { type: 'radio', name: 'plan', value: id, checked: id === page, onchange: () => turn(id) }), h('span', {}, planText.pages[id]))));
  root.append(board, h('div', { class: 'plan__text' }, tabs, side));
  drawRoom();
  return root;
};
