import type { SiteId } from '../../game/bar/sites';
import { UNLOCKS } from '../../game/career/career';
import { goodOf, type Good } from '../../game/career/shop';
import { dartSetById } from '../../game/darts/catalogue';
import { TEST_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import { trialGear } from '../../game/rpg/gear';
import type { Parts } from '../../game/rpg/parts';
import { STAT_IDS, type StatId } from '../../game/rpg/state';
import type { SaveV2 } from '../../game/save/schema';
import { assetUrl } from '../../game/three/assets';
import { button, h } from '../dom';
import { picture, pictureUrl } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { careerText } from '../texts/career';
import { rpgText } from '../texts/rpg';
import { shopText } from '../texts/shop';

// Was Laden und Werkbank gemeinsam haben.

const signed = (n: number): string => (n > 0 ? `+${n}` : `−${-n}`);

export const partImage = (id: string): string => assetUrl(`dart/teile/${id}.webp`);
export const printImage = (id: string): string => partImage(`druck-${id}`);
export const setImage = (id: string): string => assetUrl(`dart/${id}-bild.webp`);

export const imageOf = ({ id, shelf, key }: Good): string =>
  ({
    set: () => setImage(key),
    teil: () => partImage(key),
    flight: () => (id.startsWith('farbe:') ? pictureUrl('neonfarben') : id.startsWith('druck:') ? printImage(key) : partImage(key)),
    outfit: () => assetUrl(`portraits/teile/outfit-${key}.webp`),
    geste: () => assetUrl(`portraits/${key}.webp`),
    deko: () => pictureUrl(`deko-${key}`)
  })[shelf]();

export const titleOf = ({ id, shelf, key }: Good): string => (shelf === 'set' ? dartSetById(key).name : (careerText.unlockName(id) ?? key));

/** Bild und Name eines Preises. */
export const prizeView = (save: SaveV2, prize: { coins: number } | { good: string }): { art: HTMLElement; name: string } => {
  const unlock = 'good' in prize ? UNLOCKS.find(({ id }) => id === prize.good) : undefined;
  if (!unlock) return { art: picture('muenze'), name: careerText.coins('coins' in prize ? prize.coins : 0) };
  const good = goodOf(save, unlock);
  return { art: h('img', { class: 'picture', src: imageOf(good), alt: '', width: 112, height: 112 }), name: titleOf(good) };
};

/** Die Karrierestufe ebenso. */
export const softTier = (name: string): string => name.replace('meisterschaft', '\u00admeister\u00adschaft').replace('Championship', 'Champion\u00adship');

/** Lange Wörter brechen dort um, wo sie zusammengesetzt sind, statt ins Nachbarfach zu ragen. */
export const softly = (name: string): string => name.replace(/(?<=\p{L}{4})(hammer|weight|master|flügel|spitze|schaft|muster|streifen|kasten|automat|herz|becken|fresser|kristall|watte|folger|läufer)(?=\s|$)/gu, '\u00ad$1');

/** Wo es das gibt, was man noch nicht hat. */
export const wayTo = (router: Router, app: AppPort, { state, needs }: Good): HTMLElement => {
  const visit = (site: SiteId) => () => {
    router.go('bar');
    if (app.bar.site !== site) app.bar.travel(site);
  };
  if (state !== 'short') {
    if (needs === 'lose') return button(shopText.toHall, visit('spielhalle'));
    if (needs === 'gast') return button(shopText.toPub, visit('kneipe'));
    if (needs === 'tale') return button(shopText.toTale, () => router.go('tale'));
    if (needs === 'liga') return button(shopText.toLeague, () => router.go('league'));
  }
  return button(state === 'short' ? shopText.earn : careerText.toCareer, () => router.go('career'));
};

/** Alle vier Werte, daneben was sich gegenüber vorher ändert. */
export const statChips = (now: Record<StatId, number>, before: Record<StatId, number>): HTMLElement =>
  h(
    'ul',
    { class: 'shop__stats' },
    ...STAT_IDS.map((id) => {
      const change = now[id] - before[id];
      return h('li', {}, h('span', {}, rpgText.stats[id]), h('b', {}, String(now[id])), change !== 0 && h('small', { class: change > 0 ? 'up' : 'down' }, signed(change)));
    })
  );

/** Fünf Probewürfe mit genau diesen Darts, auch wenn sie noch nicht gekauft sind. */
export const tryThrow = (app: AppPort, setId: string, parts: Parts): void =>
  app.play({ format: TEST_FORMAT, seats: [{ ...humanSeat(app.save.owner.name, 'owner'), gear: trialGear(app.save, setId, parts), trial: parts }] });
