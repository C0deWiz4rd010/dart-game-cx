import { AVATAR_COUNTS, avatarOf, avatarSpec } from '../../game/characters/avatar';
import { LOGOS } from '../../game/characters/logos';
import { isUnlocked } from '../../game/career/career';
import type { AvatarConfig } from '../../game/save/schema';
import { AvatarStage, type AvatarViewId } from '../../game/three/AvatarStage';
import { prefersReducedMotion } from '../a11y/motion';
import { centreChecked, chips, h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { avatarDe as t } from '../texts/avatar.de';
import { createFrame, type FramedScreen } from './frame';
import { lockBox } from './lock';

type Who = 'owner' | 'guest';
type Tab = keyof typeof t.tabs;
type ColourKey = keyof AvatarConfig['colors'];

const VIEW_OF: Record<Tab, AvatarViewId> = { head: 'head', hair: 'head', outfit: 'body', accessory: 'head', colors: 'body', logo: 'chest' };

/** Vorschläge. Jede andere Farbe geht über das eigene Farbfeld. */
const SWATCHES: Record<ColourKey, readonly string[]> = {
  skin: ['#f3d0b5', '#e3b08c', '#d9a07a', '#b97a55', '#8d5a3b', '#5e3b28'],
  hair: ['#2a211f', '#5a3a26', '#8b5a2f', '#c9a24a', '#b5502e', '#b9b4ab', '#4f6fb5', '#b0508a'],
  top: ['#2f7f79', '#a8413c', '#34568f', '#d08a2e', '#5d7a3a', '#6b4a8c', '#2b2d33', '#d9d2c2'],
  bottom: ['#33405c', '#3a3c42', '#5b4a3a', '#4c5a45', '#7a3f3a', '#b7a98c'],
  accent: ['#e0a03a', '#efe3c8', '#d9483b', '#4fb0a5', '#6aa0e0', '#26221f']
};

const NONE = 'ohne';
const SVG = 'http://www.w3.org/2000/svg';

/** Dasselbe Zeichen wie auf dem Shirt. */
const logoIcon = (path: string, cut = ''): SVGSVGElement => {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  for (const [d, name] of [[path, 'logo__shape'], [cut, 'logo__cut']]) {
    const shape = document.createElementNS(SVG, 'path');
    shape.setAttribute('d', d);
    shape.setAttribute('class', name);
    svg.append(shape);
  }
  return svg;
};

/** Eigene Figur zusammenstellen. Jede Änderung gilt sofort, nur gesperrte Outfits sind bloß anzusehen. */
export const createAvatar = (router: Router, app: AppPort): FramedScreen => {
  let stage: AvatarStage | null = null;
  let who: Who = 'owner';
  let tab: Tab = 'head';
  let draft: AvatarConfig = avatarOf('owner', null);
  /** Zeichnet die Auswahl des offenen Reiters neu. */
  let fill = (): void => undefined;

  const owned = (outfit: number): boolean => isUnlocked(app.save.wallet, `outfit:${outfit}`);
  const saved = (): AvatarConfig => avatarOf(who, app.save[who].avatar);
  const load = (): void => {
    draft = structuredClone(saved());
  };
  const show = (): void => void stage?.show(avatarSpec(draft, app.save[who].handedness));
  const store = (): void => {
    const outfit = owned(draft.outfit) ? draft.outfit : saved().outfit;
    app.change((save) => void (save[who].avatar = { ...structuredClone(draft), outfit }));
  };

  const screen: FramedScreen = createFrame(
    router,
    'avatar',
    t.title,
    () => {
      const box = h('div', { class: 'stack avatar' });
      const set = (change: Partial<AvatarConfig>): void => {
        draft = { ...draft, ...change };
        store();
        show();
      };
      const numbers = (names: readonly string[], count: number): [string, string][] => names.slice(0, count).map((name, i) => [String(i), name]);

      const outfits = (): Node[] => {
        const entries = numbers(t.outfits, AVATAR_COUNTS.outfit).map(([id, name]): [string, string, string?] => (owned(Number(id)) ? [id, name] : [id, name, t.locked]));
        const lock = lockBox(router, app, `outfit:${draft.outfit}`, () => {
          store();
          stage?.play('good');
          fill();
          box.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
        });
        const pick = (id: string): void => {
          set({ outfit: Number(id) });
          fill();
          box.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
        };
        return [chips('outfit', t.tabs.outfit, entries, String(draft.outfit), pick), ...(lock ? [h('p', { class: 'note' }, t.tryOn), lock] : [])];
      };

      const colour = (key: ColourKey): HTMLElement => {
        const name = t.colors[key];
        const paint = (value: string): void => set({ colors: { ...draft.colors, [key]: value } });
        const current = draft.colors[key].toLowerCase();
        const own = h('input', { type: 'color', value: current, 'aria-label': t.ownOf(name) });
        const isOwn = !SWATCHES[key].includes(current);
        const field = h('label', { class: isOwn ? 'swatch swatch--own swatch--on' : 'swatch swatch--own', title: t.own }, own, h('span', { style: `--c:${current}` }));
        own.addEventListener('input', () => {
          field.classList.add('swatch--on');
          (field.lastElementChild as HTMLElement).style.setProperty('--c', own.value);
          row.querySelectorAll<HTMLInputElement>('input[type=radio]').forEach((radio) => void (radio.checked = false));
          paint(own.value);
        });
        const row = h(
          'fieldset',
          { class: 'swatches' },
          h('legend', {}, name),
          ...SWATCHES[key].map((value, i) =>
            h(
              'label',
              { class: 'swatch' },
              h('input', {
                type: 'radio', name: `farbe-${key}`, value, checked: value === current, 'aria-label': t.colorOf(name, i + 1),
                onchange: () => {
                  field.classList.remove('swatch--on');
                  paint(value);
                }
              }),
              h('span', { style: `--c:${value}` })
            )
          ),
          field
        );
        return row;
      };

      const logos = (): HTMLElement =>
        h(
          'fieldset',
          { class: 'chips logos' },
          h('legend', {}, t.tabs.logo),
          ...[null, ...LOGOS].map((logo) =>
            h(
              'label',
              {},
              h('input', { type: 'radio', name: 'logo', value: logo?.id ?? NONE, checked: draft.logo === (logo?.id ?? null), onchange: () => set({ logo: logo?.id ?? null }) }),
              h('span', {}, logo ? logoIcon(logo.path, logo.cut) : null, logo?.name ?? t.none)
            )
          )
        );

      const parts: Record<Tab, () => Node[]> = {
        head: () => [chips('kopf', t.tabs.head, numbers(t.heads, AVATAR_COUNTS.head), String(draft.head), (id) => set({ head: Number(id) }))],
        hair: () => [chips('frisur', t.tabs.hair, numbers(t.hairs, AVATAR_COUNTS.hair), String(draft.hair), (id) => set({ hair: Number(id) }))],
        outfit: outfits,
        accessory: () => [
          chips('extra', t.tabs.accessory, [[NONE, t.none], ...numbers(t.accessories, AVATAR_COUNTS.accessory)], draft.accessory === null ? NONE : String(draft.accessory), (id) =>
            set({ accessory: id === NONE ? null : Number(id) })
          )
        ],
        colors: () => (Object.keys(t.colors) as ColourKey[]).map(colour),
        logo: () => [logos()]
      };
      fill = () => box.replaceChildren(...parts[tab]());

      const tabs = chips('teil', t.parts, Object.entries(t.tabs) as [Tab, string][], tab, (id) => {
        tab = id;
        stage?.focus(VIEW_OF[id]);
        centreChecked(tabs);
        fill();
      });
      tabs.classList.add('tabs');
      fill();
      return [tabs, box];
    },
    {
      headEnd: () => {
        const { owner, guest } = app.save;
        const people = chips('figur', t.who, [['owner', owner.name], ['guest', guest.name]], who, (id) => {
          who = id;
          load();
          show();
          fill();
        });
        people.classList.add('tabs', 'tabs--end');
        return people;
      },
      onEnter: () => {
        app.preview(null);
        stage ??= new AvatarStage(screen.view, prefersReducedMotion(app.save.settings.reducedMotion));
        stage.focus(VIEW_OF[tab], true);
        show();
      },
      onLeave: () => {
        stage?.dispose();
        stage = null;
      }
    }
  );

  const { enter } = screen;
  screen.enter = () => {
    load();
    enter?.();
  };
  return screen;
};
