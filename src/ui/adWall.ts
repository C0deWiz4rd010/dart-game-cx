import { BRANDS, BRAND_IDS } from '../game/bar/sponsors';
import { isNativeApp } from '../game/systems/platform';
import { h } from './dom';
import { picture } from './picture';
import { sponsorsText } from './texts/sponsors';

/**
 * Werbeflächen nur für den Browser am großen Bildschirm, in den Maßen, die Werbenetze liefern. Während eines Wurfs gibt es keine.
 * Bis es echte Anzeigen gibt, hängen hier die erfundenen Marken. Echte kämen in `wall` statt `poster`, dann heißt das Schild „Anzeige“.
 */
export const AD_WALLS = {
  /** Neben Hilfe, Statistik und Album, über der Scheibe zur Zierde. */
  buehne: { w: 300, h: 250, minWidth: 1100, minHeight: 620 },
  /** Rechts neben der Ergebniskarte. */
  ergebnis: { w: 160, h: 600, minWidth: 1400, minHeight: 820 },
  /** Ganz unten auf der Startseite. */
  start: { w: 300, h: 250, minWidth: 1100, minHeight: 620 }
} as const;
export type AdWallId = keyof typeof AD_WALLS;

let turn = Math.floor(Math.random() * BRAND_IDS.length);

const poster = (): HTMLElement => {
  turn = (turn + 1) % BRAND_IDS.length;
  const brand = BRAND_IDS[turn];
  const { picture: art, ground, band, ink } = BRANDS[brand];
  const { name, trade, slogan, small } = sponsorsText.brands[brand];
  return h(
    'div',
    { class: 'adwall__poster', style: `--ground:${ground};--band:${band};--ink:${ink}` },
    h('p', { class: 'adwall__brand' }, h('strong', {}, name), h('span', {}, trade)),
    picture(art),
    h('p', { class: 'adwall__slogan' }, slogan[0], h('br'), slogan[1]),
    h('small', {}, small)
  );
};

/** `null` in der App und überall, wo der Platz fehlt. */
export const adWall = (id: AdWallId): HTMLElement | null => {
  const { w, h: high, minWidth, minHeight } = AD_WALLS[id];
  if (isNativeApp() || !window.matchMedia(`(min-width: ${minWidth}px) and (min-height: ${minHeight}px)`).matches) return null;
  return h('aside', { class: `adwall adwall--${id}`, 'aria-label': sponsorsText.ad, style: `--w:${w}px;--h:${high}px` }, h('span', { class: 'adwall__tag', 'aria-hidden': 'true' }, sponsorsText.ad), poster());
};
