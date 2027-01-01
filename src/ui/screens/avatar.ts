import { shirtStars } from '../../game/rpg/lift';
import { rpgOf } from '../../game/rpg/player';
import { adorned } from '../../game/rpg/wear';
import { AVATAR_COUNTS, avatarOf, avatarSpec } from '../../game/characters/avatar';
import { GESTURE_IDS, winClip } from '../../game/characters/gestures';
import { OWN_POSTURES, type OwnPosture } from '../../game/characters/posture';
import { SKINS, rollLook } from '../../game/characters/looks';
import { LOGOS } from '../../game/characters/logos';
import { isUnlocked } from '../../game/career/career';
import { GUEST_IDS, type AvatarConfig, type ProfileId as Who } from '../../game/save/schema';
import { AvatarStage, type AvatarViewId } from '../../game/three/AvatarStage';
import { assetUrl } from '../../game/three/assets';
import { prefersReducedMotion } from '../a11y/motion';
import { button, centreChecked, chips, h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { avatarText as t } from '../texts/avatar';
import { careerText } from '../texts/career';
import { createFrame, type FramedScreen } from './frame';
import { lockBox } from './lock';
import { nameButton } from './ownName';

type Tab = keyof typeof t.tabs;
/** So lange geht die Figur, wenn man eine Haltung antippt. */
const STROLL_MS = 3200;
/** So lange steht ein gewürfelter Typ ganz im Bild. */
const ROLL_MS = 2800;
type ColourKey = keyof AvatarConfig['colors'];

const VIEW_OF: Record<Tab, AvatarViewId> = { head: 'head', hair: 'head', outfit: 'body', accessory: 'head', colors: 'body', logo: 'chest', gesture: 'party' };

/** Vorschläge. Jede andere Farbe geht über das eigene Farbfeld. */
const SWATCHES: Record<ColourKey, readonly string[]> = {
  skin: SKINS,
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
  /** Angesehener Jubel, vielleicht noch gesperrt. */
  let gesture: string | null = null;
  let strolling: ReturnType<typeof setTimeout> | undefined;
  /** Zeichnet die Auswahl des offenen Reiters neu. */
  let fill = (): void => undefined;

  const owned = (outfit: number): boolean => isUnlocked(app.save.wallet, `outfit:${outfit}`);
  const saved = (): AvatarConfig => avatarOf(who, app.save[who].avatar);
  const load = (): void => {
    draft = structuredClone(saved());
    gesture = app.save[who].gesture ?? null;
  };
  const show = (): void => {
    const { handedness, posture } = app.save[who];
    const spec = { ...avatarSpec(draft, handedness, who === 'owner' ? shirtStars(rpgOf(app.save)) : 0), posture };
    void stage?.show(who === 'owner' ? adorned(spec, app.save) : spec);
  };
  const store = (): void => {
    const outfit = owned(draft.outfit) ? draft.outfit : saved().outfit;
    app.change((save) => void (save[who].avatar = { ...structuredClone(draft), outfit }));
  };

  const screen: FramedScreen = createFrame(
    router,
    'avatar',
    t.title,
    (refresh) => {
      const box = h('div', { class: 'stack avatar' });
      const set = (change: Partial<AvatarConfig>): void => {
        draft = { ...draft, ...change };
        store();
        show();
      };
      /** Bildkarten: Jede zeigt das Teil an einer Figur. */
      const cards = (name: string, label: string, entries: readonly { id: string; text: string; image: string; note?: string }[], value: string, onPick: (id: string) => void): HTMLElement =>
        h(
          'fieldset',
          { class: 'looks' },
          h('legend', { class: 'sr-only' }, label),
          ...entries.map(({ id, text, image, note }) =>
            h(
              'label',
              { class: note === undefined ? 'looks__item' : 'looks__item looks__item--locked' },
              h('input', { type: 'radio', name, value: id, checked: id === value, onchange: () => onPick(id) }),
              h(
                'span',
                { class: 'looks__card' },
                h('img', { src: assetUrl(`portraits/${image.includes('-') ? 'teile/' : ''}${image}.webp`), alt: '', width: 192, height: 192 }),
                h('strong', {}, text),
                note !== undefined && h('small', {}, note)
              )
            )
          )
        );
      const numbered = (names: readonly string[], count: number, image: string) => names.slice(0, count).map((text, i) => ({ id: String(i), text, image: `${image}-${i}` }));

      const outfits = (): Node[] => {
        const entries = numbered(t.outfits, AVATAR_COUNTS.outfit, 'outfit').map((entry) => (owned(Number(entry.id)) ? entry : { ...entry, note: t.locked }));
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
        return [cards('outfit', t.tabs.outfit, entries, String(draft.outfit), pick), ...(lock ? [h('p', { class: 'note' }, t.tryOn), lock] : [])];
      };

      const gestures = (): Node[] => {
        const free = (id: string): boolean => isUnlocked(app.save.wallet, `geste:${id}`);
        const keep = (): void => app.change((save) => void (save[who].gesture = gesture));
        const again = (): void => {
          clearTimeout(strolling);
          stage?.play(winClip(gesture));
          fill();
          box.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
        };
        const entries = [
          { id: NONE, text: t.fist, image: 'kopf-0' },
          ...GESTURE_IDS.map((id) => ({ id, text: careerText.unlockName(`geste:${id}`) ?? id, image: id, ...(free(id) ? {} : { note: t.locked }) }))
        ];
        const lock = gesture && lockBox(router, app, `geste:${gesture}`, () => {
          keep();
          again();
        });
        const pick = (id: string): void => {
          gesture = id === NONE ? null : id;
          if (!gesture || free(gesture)) keep();
          again();
        };
        return [postures(), h('h3', {}, t.cheer), cards('jubel', t.cheer, entries, gesture ?? NONE, pick), ...(lock ? [h('p', { class: 'note' }, t.tryGesture), lock] : [])];
      };

      /** Ein paar Schritte auf der Stelle zeigen die Haltung am besten. */
      const postures = (): HTMLElement =>
        chips('haltung', t.posture, [[NONE, t.postures.ohne] as const, ...OWN_POSTURES.map((id) => [id as string, t.postures[id]] as const)], app.save[who].posture ?? NONE, (id) => {
          app.change((save) => {
            if (id === NONE) delete save[who].posture;
            else save[who].posture = id as OwnPosture;
          });
          show();
          stage?.play('walk');
          clearTimeout(strolling);
          strolling = setTimeout(() => stage?.play('idle'), STROLL_MS);
        });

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
          { class: 'looks looks--badges' },
          h('legend', { class: 'sr-only' }, t.tabs.logo),
          ...[null, ...LOGOS].map((logo) =>
            h(
              'label',
              { class: 'looks__item' },
              h('input', { type: 'radio', name: 'logo', value: logo?.id ?? NONE, checked: draft.logo === (logo?.id ?? null), onchange: () => set({ logo: logo?.id ?? null }) }),
              h('span', { class: 'looks__card' }, h('span', { class: 'badge' }, logo && logoIcon(logo.path, logo.cut)), h('strong', {}, (logo && t.logos[logo.id]) ?? t.none))
            )
          )
        );

      const parts: Record<Tab, () => Node[]> = {
        head: () => [cards('kopf', t.tabs.head, numbered(t.heads, AVATAR_COUNTS.head, 'kopf'), String(draft.head), (id) => set({ head: Number(id) }))],
        hair: () => [cards('frisur', t.tabs.hair, numbered(t.hairs, AVATAR_COUNTS.hair, 'haar'), String(draft.hair), (id) => set({ hair: Number(id) }))],
        outfit: outfits,
        accessory: () => [
          cards('extra', t.tabs.accessory, [{ id: NONE, text: t.none, image: `zubehoer-${NONE}` }, ...numbered(t.accessories, AVATAR_COUNTS.accessory, 'zubehoer')], draft.accessory === null ? NONE : String(draft.accessory), (id) =>
            set({ accessory: id === NONE ? null : Number(id) })
          )
        ],
        colors: () => (Object.keys(t.colors) as ColourKey[]).map(colour),
        logo: () => [logos()],
        gesture: gestures
      };
      const called = h('p', { class: 'called' });
      fill = () => {
        called.replaceChildren(h('strong', {}, app.save[who].name), nameButton(app, who, refresh));
        box.replaceChildren(...parts[tab]());
        centreChecked(box.querySelector<HTMLElement>('.looks'));
      };

      const tabs = h(
        'fieldset',
        { class: 'parts' },
        h('legend', { class: 'sr-only' }, t.parts),
        ...(Object.keys(t.tabs) as Tab[]).map((id) =>
          h(
            'label',
            {},
            h('input', {
              type: 'radio', name: 'teil', value: id, checked: id === tab,
              onchange: () => {
                tab = id;
                clearTimeout(strolling);
                stage?.focus(VIEW_OF[id]);
                stage?.play(id === 'gesture' ? winClip(gesture) : 'idle');
                fill();
              }
            }),
            h('span', {}, icon(id), t.tabs[id])
          )
        )
      );
      const rolled = h('p', { class: 'surprise__name', 'aria-live': 'polite' });
      /** Würfelt einen stimmigen Typ aus dem, was man auch tragen darf. */
      const surprise = button(t.surprise, () => {
        const { avatar, look } = rollLook(owned);
        set(avatar);
        // Den ganzen Typ zeigen, auch wenn gerade der Kopf im Bild ist.
        clearTimeout(strolling);
        stage?.focus('party');
        stage?.play(look.clip);
        strolling = setTimeout(() => stage?.focus(VIEW_OF[tab]), ROLL_MS);
        rolled.textContent = t.looks[look.id];
        fill();
      }, 'ghost');
      surprise.classList.add('surprise');
      surprise.prepend(icon('dice'));
      fill();
      return [called, tabs, box, h('div', { class: 'surprise__box' }, surprise, rolled)];
    },
    {
      headEnd: () => {
        const { save } = app;
        const people = chips('figur', t.who, (['owner', ...GUEST_IDS] as const).map((id) => [id, save[id].name] as const), who, (id) => {
          who = id;
          load();
          show();
          fill();
        });
        people.classList.add('tabs', 'tabs--end');
        // Auf dem Handy reicht für „Gast 2“ die Ziffer, vorgelesen wird der ganze Name.
        for (const label of people.querySelectorAll('span')) {
          const [, word, digit] = /^(.+ )(\d)$/.exec(label.textContent ?? '') ?? [];
          if (digit) label.replaceChildren(h('i', { class: 'word' }, word), digit);
        }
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
